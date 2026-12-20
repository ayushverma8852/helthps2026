<#
.SYNOPSIS
  Portable one-time (or credential-update) secure setup for HealthNavigator AI backend.
  Auto-detects Java 21, Maven, MySQL (8.0/8.4, ports 3306/3307/custom), and Tesseract OCR.
  If multiple MySQL instances are detected on a fresh machine, asks which one to use.
  Encrypts DB_PASSWORD, JWT_SECRET, and optional GROQ_API_KEY via Windows DPAPI
  scoped strictly to the current Windows user and locks down DACL permissions.
  Preserves existing valid credentials without overwriting them.
#>
param(
    [switch]$UpdateCredentials,
    [switch]$ConfigureGroqKey,
    [switch]$ConfigureJwt,
    [string]$DbUrl,
    [string]$DbUsername,
    [string]$MysqlService,
    [int]$BackendPort = 0,
    [string]$GroqModel,
    [string]$TesseractCmd
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_backend-common.ps1")

Write-Host "=== HealthNavigator AI Backend Portable Secure Setup ===" -ForegroundColor Cyan

$hadExistingConfig = Test-Path -LiteralPath $Script:ConfigFile
$cfg = Get-BackendConfig

# 1. Verify Java 21 & Maven
$javaInfo = Resolve-JavaInfo -PreferredJavaHome $cfg.javaHome
$cfg.javaHome = $javaInfo.JavaHome
$env:JAVA_HOME = $javaInfo.JavaHome
$mavenCmd = Resolve-MavenCommand -PreferredMavenCmd $cfg.mavenCmd
$cfg.mavenCmd = $mavenCmd

Write-Host "Java Home    : $($cfg.javaHome) (Java $($javaInfo.MajorVersion))" -ForegroundColor Green
Write-Host "Maven Cmd    : $($cfg.mavenCmd)" -ForegroundColor Green

# 2. Apply explicit overrides or discover MySQL instance on fresh setups
if ($DbUrl)            { $cfg.dbUrl = $DbUrl }
if ($DbUsername)       { $cfg.dbUsername = $DbUsername }
if ($MysqlService)     { $cfg.mysqlService = $MysqlService }
if ($BackendPort -gt 0){ $cfg.backendPort = $BackendPort }
if ($GroqModel)        { $cfg.groqModel = $GroqModel }
elseif ($env:GROQ_MODEL){ $cfg.groqModel = $env:GROQ_MODEL }
if ($TesseractCmd)     { $cfg.tesseractCmd = $TesseractCmd }

if (-not $hadExistingConfig -and -not $DbUrl) {
    $instances = Find-MysqlInstances
    if ($instances.Count -eq 1) {
        $chosen = $instances[0]
        $chosenPort = if ($chosen.Port) { [int]$chosen.Port } else { 3306 }
        if ($chosen.ServiceName) { $cfg.mysqlService = $chosen.ServiceName }
        $cfg.mysqlPort = $chosenPort
        $cfg.dbUrl = "jdbc:mysql://127.0.0.1:${chosenPort}/healthnavigator_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
        Write-Host "MySQL detect : Auto-selected '$($chosen.DisplayName)' on port $chosenPort" -ForegroundColor Green
    } elseif ($instances.Count -gt 1) {
        Write-Host "`nMultiple MySQL instances detected on this computer:" -ForegroundColor Yellow
        for ($i = 0; $i -lt $instances.Count; $i++) {
            $inst = $instances[$i]
            $pLabel = if ($inst.Port) { "port $($inst.Port)" } else { "port unknown" }
            $sLabel = if ($inst.ServiceName) { "$($inst.ServiceName) [$($inst.Status)]" } else { $inst.DisplayName }
            Write-Host ("  [{0}] {1} ({2})" -f ($i + 1), $sLabel, $pLabel)
        }
        $selRaw = Read-Host -Prompt "Select MySQL instance number to use (1-$($instances.Count))"
        $selIdx = 0
        if (-not [int]::TryParse($selRaw, [ref]$selIdx) -or $selIdx -lt 1 -or $selIdx -gt $instances.Count) {
            throw "Invalid selection. Re-run setup-backend.ps1 and choose a valid instance number."
        }
        $chosen = $instances[$selIdx - 1]
        $chosenPort = $chosen.Port
        if (-not $chosenPort) {
            $portInput = Read-Host -Prompt "Enter TCP port for '$($chosen.ServiceName)' (e.g., 3306 or 3307)"
            if (-not [int]::TryParse($portInput, [ref]$chosenPort) -or $chosenPort -lt 1 -or $chosenPort -gt 65535) {
                throw "Invalid MySQL port."
            }
        }
        if ($chosen.ServiceName) { $cfg.mysqlService = $chosen.ServiceName }
        $cfg.mysqlPort = [int]$chosenPort
        $cfg.dbUrl = "jdbc:mysql://127.0.0.1:${chosenPort}/healthnavigator_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
    } else {
        Write-Warning "No running MySQL service/port auto-detected on 3306/3307/3308."
        $portInput = Read-Host -Prompt "Enter MySQL TCP port (default 3306)"
        $chosenPort = 3306
        if (-not [string]::IsNullOrWhiteSpace($portInput)) {
            if (-not [int]::TryParse($portInput, [ref]$chosenPort)) { throw "Invalid MySQL port." }
        }
        $cfg.mysqlPort = $chosenPort
        $cfg.dbUrl = "jdbc:mysql://127.0.0.1:${chosenPort}/healthnavigator_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
    }

    if (-not $DbUsername) {
        $userInput = Read-Host -Prompt "Enter MySQL username (default '$($cfg.dbUsername)')"
        if (-not [string]::IsNullOrWhiteSpace($userInput)) { $cfg.dbUsername = $userInput.Trim() }
    }
}

$parsed = Parse-JdbcMySqlUrl -Url $cfg.dbUrl
$cfg.mysqlPort = $parsed.Port

# 3. Auto-detect Tesseract OCR (non-secret path)
$detectedTesseract = Resolve-TesseractCmd -PreferredTesseractCmd $cfg.tesseractCmd
if ($detectedTesseract) {
    $cfg.tesseractCmd = $detectedTesseract
    Write-Host "Tesseract    : $detectedTesseract" -ForegroundColor Green
} else {
    Write-Warning "Tesseract OCR not found. Embedded-text PDFs will work via PDFBox; install Tesseract for image/scanned PDF OCR."
}

Write-Host "DB URL       : $($cfg.dbUrl)" -ForegroundColor Cyan
Write-Host "DB Username  : $($cfg.dbUsername)" -ForegroundColor Cyan
Write-Host "Groq Model   : $($cfg.groqModel)" -ForegroundColor Cyan
Write-Host "Backend Port : $($cfg.backendPort)" -ForegroundColor Cyan

Warn-SpringDatasourceOverrides

# 4. Check MySQL service and TCP port
$svc = Get-Service -Name $cfg.mysqlService -ErrorAction SilentlyContinue
if (-not $svc) {
    Write-Warning "Windows service '$($cfg.mysqlService)' was not found; checking TCP port $($cfg.mysqlPort) directly."
} elseif ($svc.Status -ne "Running") {
    throw "Service '$($cfg.mysqlService)' is $($svc.Status). Start it first (services.msc or elevated 'Start-Service $($cfg.mysqlService)')."
} else {
    Write-Host "MySQL svc    : $($cfg.mysqlService) (Running)" -ForegroundColor Green
}

$dbPortStatus = Get-PortStatus -Port $cfg.mysqlPort
if (-not $dbPortStatus.Listening) {
    foreach ($d in $dbPortStatus.Diagnostics) { Write-Warning $d }
    throw "No process is listening or reachable on MySQL TCP port $($cfg.mysqlPort)."
}
Write-Host "MySQL port   : $($cfg.mysqlPort) (Listening via $($dbPortStatus.Method))" -ForegroundColor Green

# 5. Acquire DB password securely without resetting existing working credentials
$plainPwd = $null
$secureToSave = $null
$usedSource = $null
$check = $null

if (-not $UpdateCredentials -and $env:DB_PASSWORD) {
    Write-Host "Testing existing session DB_PASSWORD..." -ForegroundColor Cyan
    $check = Test-MysqlAuth -DbUrl $cfg.dbUrl -DbUsername $cfg.dbUsername -PlainPassword $env:DB_PASSWORD
    if ($check.Success -or $check.Skipped) {
        $plainPwd = $env:DB_PASSWORD
        $secureToSave = ConvertTo-SecureString -String $plainPwd -AsPlainText -Force
        $usedSource = "existing PowerShell session DB_PASSWORD"
    } else {
        Write-Warning "Existing session DB_PASSWORD failed MySQL login. Checking DPAPI store or prompting."
    }
}

if (-not $plainPwd -and -not $UpdateCredentials -and (Test-Path -LiteralPath $Script:DbCredFile)) {
    $dpapiState = Test-DpapiFileReadable -Path $Script:DbCredFile
    if (-not $dpapiState.Readable) {
        Write-Warning "Existing db-password.dpapi appears machine-bound to another Windows user/computer and cannot be decrypted. Fresh password input is required."
    } else {
        Write-Host "Testing existing DPAPI-encrypted DB credential..." -ForegroundColor Cyan
        $existingSecure = Unprotect-SecretFromFile -Path $Script:DbCredFile
        $candidate = Convert-SecureStringToPlainText -SecureValue $existingSecure
        $check = Test-MysqlAuth -DbUrl $cfg.dbUrl -DbUsername $cfg.dbUsername -PlainPassword $candidate
        if ($check.Success -or $check.Skipped) {
            $plainPwd = $candidate
            $secureToSave = $existingSecure
            $usedSource = "existing DPAPI credential store"
        } else {
            Write-Warning "Stored DPAPI credential failed MySQL login. Prompting for updated password."
        }
        $candidate = $null
    }
}

if (-not $plainPwd) {
    $prompted = Read-Host -Prompt "Enter MySQL password for '$($cfg.dbUsername)' on $($parsed.Host):$($parsed.Port)" -AsSecureString
    $candidate = Convert-SecureStringToPlainText -SecureValue $prompted
    if ([string]::IsNullOrWhiteSpace($candidate)) {
        throw "Password cannot be empty."
    }
    $check = Test-MysqlAuth -DbUrl $cfg.dbUrl -DbUsername $cfg.dbUsername -PlainPassword $candidate
    if (-not $check.Skipped -and -not $check.Success) {
        Write-Host "MySQL authentication FAILED. Credentials were NOT saved." -ForegroundColor Red
        $check.Lines | ForEach-Object { Write-Host $_ -ForegroundColor Red }
        exit 1
    }
    $plainPwd = $candidate
    $secureToSave = $prompted
    $usedSource = "interactive secure prompt"
    $candidate = $null
}

if ($check -and $check.Skipped) {
    Write-Warning $check.Message
} else {
    Write-Host "MySQL auth   : SUCCESS (via $usedSource)" -ForegroundColor Green
    if ($check) {
        $check.Lines | ForEach-Object { Write-Host "  $_" -ForegroundColor DarkGreen }
        if (-not $check.DatabaseVisible) {
            Write-Warning "Database '$($parsed.Database)' is not yet visible to '$($cfg.dbUsername)'. Ensure it exists or grant CREATE/ALL on '$($parsed.Database)'."
        }
    }
}

# 6. Persist DB credential & non-secret config
Protect-SecretToFile -SecureValue $secureToSave -Path $Script:DbCredFile
Save-BackendConfig -Config $cfg
$plainPwd = $null
Write-Host "Saved DB cred: $Script:DbCredFile (DPAPI, current user only)" -ForegroundColor Green
Write-Host "Saved config : $Script:ConfigFile" -ForegroundColor Green

# 7. Ensure a persistent strong JWT_SECRET exists (generate once; never overwrite valid secret unless -ConfigureJwt)
$jwtState = Test-DpapiFileReadable -Path $Script:JwtCredFile
if ($ConfigureJwt -or -not $jwtState.Readable) {
    if ($jwtState.Exists -and -not $jwtState.Readable) {
        Write-Warning "Existing jwt-secret.dpapi was created on another Windows user/PC; generating a fresh strong JWT_SECRET."
    }
    $newJwt = New-StrongJwtSecret
    $jwtSecure = ConvertTo-SecureString -String $newJwt -AsPlainText -Force
    Protect-SecretToFile -SecureValue $jwtSecure -Path $Script:JwtCredFile
    $newJwt = $null
    Write-Host "JWT secret   : Generated & encrypted to $Script:JwtCredFile (384-bit random, DPAPI)" -ForegroundColor Green
} else {
    Write-Host "JWT secret   : Existing DPAPI secret preserved" -ForegroundColor Green
}

# 8. Optional: store GROQ_API_KEY via DPAPI (never overwrite valid key unless -ConfigureGroqKey)
$groqState = Test-DpapiFileReadable -Path $Script:GroqCredFile
if ($ConfigureGroqKey -or ($groqState.Exists -and -not $groqState.Readable)) {
    if ($groqState.Exists -and -not $groqState.Readable) {
        Write-Warning "Existing groq-api-key.dpapi is unreadable on this PC (machine-bound DPAPI). Enter a valid key or leave blank to skip."
    }
    $groqSecure = Read-Host -Prompt "Enter GROQ_API_KEY (leave blank to skip)" -AsSecureString
    $groqPlain = Convert-SecureStringToPlainText -SecureValue $groqSecure
    if (-not [string]::IsNullOrWhiteSpace($groqPlain)) {
        Protect-SecretToFile -SecureValue $groqSecure -Path $Script:GroqCredFile
        Write-Host "GROQ_API_KEY : Encrypted & saved to $Script:GroqCredFile (DPAPI, current user only)" -ForegroundColor Green
    } else {
        Write-Host "GROQ_API_KEY : Skipped" -ForegroundColor Yellow
    }
    $groqPlain = $null
} elseif ($groqState.Readable) {
    Write-Host "GROQ_API_KEY : Existing DPAPI credential preserved" -ForegroundColor Green
} elseif ($env:GROQ_API_KEY) {
    Write-Host "GROQ_API_KEY : Present in current environment" -ForegroundColor Green
} else {
    Write-Host "GROQ_API_KEY : Not configured yet (re-run with -ConfigureGroqKey to enable live AI)" -ForegroundColor Yellow
}

Write-Host "`nBackend setup complete! Start anytime with: .\start-backend.ps1 (or root .\start-project.ps1)" -ForegroundColor Cyan
