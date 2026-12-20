<#
.SYNOPSIS
  Starts the HealthNavigator AI Spring Boot backend as a detached background
  Java process that survives normal PowerShell terminal closure.
  Forwards DB_URL, DB_USERNAME, DB_PASSWORD, SERVER_PORT, JWT_SECRET,
  GROQ_API_KEY, GROQ_MODEL, and TESSERACT_CMD via child environment only.
  Never exposes secrets on command lines, logs, or source code.
#>
param(
    [switch]$Rebuild,
    [switch]$ForcePrompt,
    [int]$TimeoutSeconds = 90
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_backend-common.ps1")

Write-Host "=== Starting HealthNavigator AI Backend ===" -ForegroundColor Cyan

$cfg = Get-BackendConfig
$parsed = Parse-JdbcMySqlUrl -Url $cfg.dbUrl
$backendPort = [int]$cfg.backendPort

# 1. Resolve Java 21, Maven & optional Tesseract
$javaInfo = Resolve-JavaInfo -PreferredJavaHome $cfg.javaHome
$env:JAVA_HOME = $javaInfo.JavaHome
$mavenCmd = Resolve-MavenCommand -PreferredMavenCmd $cfg.mavenCmd
$resolvedTesseract = Resolve-TesseractCmd -PreferredTesseractCmd $cfg.tesseractCmd
Warn-SpringDatasourceOverrides

# 2. Check if already running (avoid duplicate launches)
$existingProcs = Get-HealthNavigatorProcesses
$existingHealth = Test-HealthEndpoint -Port $backendPort
if ($existingProcs.Count -gt 0) {
    $pids = ($existingProcs | ForEach-Object { $_.ProcessId }) -join ", "
    if ($existingHealth.Reachable -and $existingHealth.Status -eq "UP") {
        Write-Host "Backend is ALREADY RUNNING (PID: $pids) and healthy at $($existingHealth.Uri)." -ForegroundColor Green
        exit 0
    } else {
        Write-Warning "HealthNavigator backend process detected (PID: $pids), but health endpoint is $($existingHealth.Status). Run .\restart-backend.ps1 or .\stop-backend.ps1 first."
        exit 1
    }
} elseif ($existingHealth.Reachable -and $existingHealth.Status -eq "UP") {
    Write-Warning "An active healthy service is already responding UP at $($existingHealth.Uri), although its Java PID could not be matched. Refusing to start a duplicate."
    exit 0
}

# 3. Refuse to clobber unrelated process occupying backend port
$backendPortStatus = Get-PortStatus -Port $backendPort
if ($backendPortStatus.Listening) {
    if ($backendPortStatus.Listeners.Count -gt 0) {
        $desc = ($backendPortStatus.Listeners | ForEach-Object { "$($_.Name) (PID $($_.Pid))" }) -join ", "
        Write-Host "ERROR: Port $backendPort is already occupied by another process: $desc" -ForegroundColor Red
    } else {
        Write-Host "ERROR: Port $backendPort is already accepting TCP connections (listener PID unavailable)." -ForegroundColor Red
    }
    Write-Host "Stop that application or configure a different backend port. No process was terminated." -ForegroundColor Red
    exit 1
}

# 4. Verify MySQL service and TCP port
$svc = Get-Service -Name $cfg.mysqlService -ErrorAction SilentlyContinue
if ($svc -and $svc.Status -ne "Running") {
    throw "Service '$($cfg.mysqlService)' is $($svc.Status). Start it before launching the backend."
}
$dbPortStatus = Get-PortStatus -Port $parsed.Port
if (-not $dbPortStatus.Listening) {
    foreach ($d in $dbPortStatus.Diagnostics) { Write-Warning $d }
    throw "No process is listening or reachable on MySQL TCP port $($parsed.Port)."
}
Write-Host "MySQL check  : $($cfg.mysqlService) / port $($parsed.Port) OK (via $($dbPortStatus.Method))" -ForegroundColor Green

# 5. Save parent env vars to restore cleanly in finally
$savedEnv = @{
    DB_URL        = $env:DB_URL
    DB_USERNAME   = $env:DB_USERNAME
    DB_PASSWORD   = $env:DB_PASSWORD
    GROQ_API_KEY  = $env:GROQ_API_KEY
    GROQ_MODEL    = $env:GROQ_MODEL
    JWT_SECRET    = $env:JWT_SECRET
    TESSERACT_CMD = $env:TESSERACT_CMD
    SERVER_PORT   = $env:SERVER_PORT
}
$loadedPlainPwd = $null

try {
    # Load DB_PASSWORD: -ForcePrompt > DPAPI store > session env > secure prompt
    if (-not $ForcePrompt -and (Test-Path -LiteralPath $Script:DbCredFile)) {
        $dbState = Test-DpapiFileReadable -Path $Script:DbCredFile
        if ($dbState.Readable) {
            $secureDb = Unprotect-SecretFromFile -Path $Script:DbCredFile
            $loadedPlainPwd = Convert-SecureStringToPlainText -SecureValue $secureDb
        } else {
            Write-Warning "Stored db-password.dpapi cannot be decrypted on this Windows user/PC (machine-bound DPAPI). Run .\setup-backend.ps1 -UpdateCredentials or enter password below."
        }
    }

    if (-not $ForcePrompt -and -not $loadedPlainPwd -and $env:DB_PASSWORD) {
        $loadedPlainPwd = $env:DB_PASSWORD
    }

    if (-not $loadedPlainPwd) {
        $prompted = Read-Host -Prompt "Enter MySQL password for '$($cfg.dbUsername)' on $($parsed.Host):$($parsed.Port)" -AsSecureString
        $loadedPlainPwd = Convert-SecureStringToPlainText -SecureValue $prompted
        if ([string]::IsNullOrWhiteSpace($loadedPlainPwd)) {
            throw "DB_PASSWORD cannot be empty."
        }
    }

    # 6. Validate MySQL authentication independently before launching Java
    $authCheck = Test-MysqlAuth -DbUrl $cfg.dbUrl -DbUsername $cfg.dbUsername -PlainPassword $loadedPlainPwd
    if ($authCheck.Skipped) {
        Write-Warning $authCheck.Message
    } elseif (-not $authCheck.Success) {
        Write-Host "ERROR: MySQL authentication failed for '$($cfg.dbUsername)' on $($parsed.Host):$($parsed.Port)." -ForegroundColor Red
        $authCheck.Lines | ForEach-Object { Write-Host $_ -ForegroundColor Red }
        Write-Host "Run .\setup-backend.ps1 -UpdateCredentials to update your stored DPAPI password." -ForegroundColor Yellow
        exit 1
    } else {
        Write-Host "MySQL auth   : OK ($($cfg.dbUsername)@$($parsed.Host):$($parsed.Port))" -ForegroundColor Green
        if (-not $authCheck.DatabaseVisible) {
            Write-Warning "Database '$($parsed.Database)' was not visible to '$($cfg.dbUsername)'."
        }
    }

    # 7. Build executable Spring Boot JAR when missing, stale, or -Rebuild requested
    if ($Rebuild -or (Test-JarNeedsBuild)) {
        Write-Host "Building executable JAR with Maven (clean package -DskipTests)..." -ForegroundColor Cyan
        Push-Location -LiteralPath $Script:BackendDir
        try {
            & $mavenCmd clean package -DskipTests
            if ($LASTEXITCODE -ne 0) {
                throw "Maven build failed with exit code $LASTEXITCODE."
            }
        } finally {
            Pop-Location
        }
    } else {
        Write-Host "JAR status   : Up to date ($Script:JarFile)" -ForegroundColor Green
    }

    if (-not (Test-Path -LiteralPath $Script:JarFile)) {
        throw "Expected executable JAR was not found at $Script:JarFile"
    }

    # 8. Prepare runtime & log directories and rotate previous logs
    Ensure-Directory -Path $Script:RuntimeDir
    Ensure-Directory -Path $Script:LogsDir
    if (Test-Path -LiteralPath $Script:StdoutLog) {
        Move-Item -LiteralPath $Script:StdoutLog -Destination "$Script:StdoutLog.prev" -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path -LiteralPath $Script:StderrLog) {
        Move-Item -LiteralPath $Script:StderrLog -Destination "$Script:StderrLog.prev" -Force -ErrorAction SilentlyContinue
    }

    # 9. Set child process environment (NEVER passed on command line or printed!)
    $env:DB_URL = $cfg.dbUrl
    $env:DB_USERNAME = $cfg.dbUsername
    $env:DB_PASSWORD = $loadedPlainPwd
    $env:SERVER_PORT = "$backendPort"

    $effectiveModel = if ($env:GROQ_MODEL) { $env:GROQ_MODEL } elseif ($cfg.groqModel) { $cfg.groqModel } else { $Script:DefaultGroqModel }
    $env:GROQ_MODEL = $effectiveModel

    if ($resolvedTesseract) {
        $env:TESSERACT_CMD = $resolvedTesseract
    }

    if (-not $env:JWT_SECRET -and (Test-Path -LiteralPath $Script:JwtCredFile)) {
        $jwtState = Test-DpapiFileReadable -Path $Script:JwtCredFile
        if ($jwtState.Readable) {
            $secureJwt = Unprotect-SecretFromFile -Path $Script:JwtCredFile
            $env:JWT_SECRET = Convert-SecureStringToPlainText -SecureValue $secureJwt
        } else {
            Write-Warning "Stored jwt-secret.dpapi is unreadable on this PC; backend will use dev fallback until setup-backend.ps1 is re-run."
        }
    }

    if (-not $env:GROQ_API_KEY -and (Test-Path -LiteralPath $Script:GroqCredFile)) {
        $groqState = Test-DpapiFileReadable -Path $Script:GroqCredFile
        if ($groqState.Readable) {
            $secureGroq = Unprotect-SecretFromFile -Path $Script:GroqCredFile
            $env:GROQ_API_KEY = Convert-SecureStringToPlainText -SecureValue $secureGroq
        } else {
            Write-Warning "Optional DPAPI GROQ_API_KEY is unreadable on this PC; continuing without live AI."
        }
    }

    Write-Host ("AI / OCR env : GROQ_MODEL={0} | GROQ_API_KEY={1} | TESSERACT={2} | JWT_SECRET={3}" -f `
        $env:GROQ_MODEL,
        ($(if ($env:GROQ_API_KEY) { "SET" } else { "MISSING" })),
        ($(if ($resolvedTesseract) { "FOUND" } else { "NOT_FOUND" })),
        ($(if ($env:JWT_SECRET) { "SET" } else { "DEV_FALLBACK" }))) -ForegroundColor Cyan

    # Explicit quotes handle spaces in directory names under PowerShell 5.1
    $javaArgString = '-jar "' + $Script:JarFile + '"'

    Write-Host "Launching detached Java process on port $backendPort..." -ForegroundColor Cyan
    $proc = Start-Process `
        -FilePath $javaInfo.JavaExe `
        -ArgumentList $javaArgString `
        -WorkingDirectory $Script:BackendDir `
        -WindowStyle Hidden `
        -RedirectStandardOutput $Script:StdoutLog `
        -RedirectStandardError $Script:StderrLog `
        -PassThru

    $procStartUtc = $null
    try {
        $procStartUtc = $proc.StartTime.ToUniversalTime().ToString("o")
    } catch {
        $procStartUtc = (Get-Date).ToUniversalTime().ToString("o")
    }
    [System.IO.File]::WriteAllText($Script:PidFile, "$($proc.Id)", [System.Text.Encoding]::ASCII)
    $meta = [ordered]@{
        pid                 = $proc.Id
        jarPath             = $Script:JarFile
        port                = $backendPort
        startedAt           = (Get-Date).ToString("o")
        processStartTimeUtc = $procStartUtc
        stdoutLog           = $Script:StdoutLog
        stderrLog           = $Script:StderrLog
    } | ConvertTo-Json -Depth 3
    [System.IO.File]::WriteAllText($Script:MetaFile, $meta, [System.Text.Encoding]::UTF8)

    $loadedPlainPwd = $null
} finally {
    foreach ($k in $savedEnv.Keys) {
        $orig = $savedEnv[$k]
        if ($null -ne $orig) {
            Set-Item -Path "Env:$k" -Value $orig
        } else {
            Remove-Item -Path "Env:$k" -ErrorAction SilentlyContinue
        }
    }
}

# 10. Poll Actuator health endpoint until UP or timeout/early crash
Write-Host "Waiting for http://127.0.0.1:$backendPort/actuator/health (timeout: ${TimeoutSeconds}s)..." -ForegroundColor Cyan
$deadline = (Get-Date).AddSeconds($TimeoutSeconds)

while ((Get-Date) -lt $deadline) {
    $proc.Refresh()
    if ($proc.HasExited) {
        Clear-RuntimeFiles
        Write-Host "FAILED: Backend Java process (PID $($proc.Id)) exited early with code $($proc.ExitCode)." -ForegroundColor Red
        Show-LogTail -Lines 45
        exit 1
    }

    $health = Test-HealthEndpoint -Port $backendPort
    if ($health.Reachable -and $health.Status -eq "UP") {
        Write-Host "`nRUNNING: HealthNavigator AI backend is UP!" -ForegroundColor Green
        Write-Host "  PID       : $($proc.Id)" -ForegroundColor Green
        Write-Host "  Health    : $($health.Uri) -> $($health.Status)" -ForegroundColor Green
        Write-Host "  StdoutLog : $Script:StdoutLog"
        Write-Host "  StderrLog : $Script:StderrLog"
        Write-Host "  Stop cmd  : .\stop-backend.ps1"
        exit 0
    }
    Start-Sleep -Seconds 2
}

Write-Host "`nFAILED: Backend (PID $($proc.Id)) did not report status UP within ${TimeoutSeconds}s." -ForegroundColor Red
Show-LogTail -Lines 45
exit 1
