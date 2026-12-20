<#
.SYNOPSIS
  Portable one-time setup script for HealthNavigator AI (Windows PowerShell 5.1).
  Checks prerequisites (OS, Java 21, Maven, Node.js, npm, MySQL, Tesseract, Git),
  configures secure DPAPI credentials (DB, JWT, optional Groq key), installs frontend
  dependencies with npm ci, runs backend tests, builds backend JAR and frontend dist,
  and prints a clear readiness report.
  Preserves existing working credentials and configurations.
#>
param(
    [switch]$UpdateCredentials,
    [switch]$ConfigureGroqKey,
    [switch]$ConfigureJwt,
    [switch]$SkipTests,
    [switch]$SkipBackendBuild,
    [switch]$SkipFrontendBuild,
    [string]$DbUrl,
    [string]$DbUsername,
    [string]$MysqlService,
    [int]$BackendPort = 0,
    [string]$GroqModel,
    [string]$TesseractCmd
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"

. (Join-Path $BackendDir "_backend-common.ps1")

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  HealthNavigator AI — Portable First-Time Project Setup" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Project Root : $ProjectRoot"
Write-Host "OS           : $([System.Environment]::OSVersion.VersionString)`n"

# 1. Prerequisite detection
Write-Host "[1/6] Detecting system prerequisites..." -ForegroundColor Cyan
$javaInfo = Resolve-JavaInfo
$env:JAVA_HOME = $javaInfo.JavaHome
Write-Host "  Java       : OK ($($javaInfo.JavaHome) | Java $($javaInfo.MajorVersion))" -ForegroundColor Green

$mavenCmd = Resolve-MavenCommand
Write-Host "  Maven      : OK ($mavenCmd)" -ForegroundColor Green

$nodeInfo = Resolve-NodeInfo
if (-not $nodeInfo.Found) {
    throw "Node.js / npm not found. Install Node.js 20 LTS or 22 LTS from https://nodejs.org and re-run setup."
}
Write-Host "  Node / npm : OK ($($nodeInfo.NodeVersion) / npm $($nodeInfo.NpmVersion))" -ForegroundColor Green

$gitCmd = Get-Command git -ErrorAction SilentlyContinue
if ($gitCmd) {
    Write-Host "  Git        : OK ($($gitCmd.Source))" -ForegroundColor Green
} else {
    Write-Host "  Git        : Not found (optional for running locally)" -ForegroundColor Yellow
}

$tessCmd = Resolve-TesseractCmd -PreferredTesseractCmd $TesseractCmd
if ($tessCmd) {
    Write-Host "  Tesseract  : OK ($tessCmd)" -ForegroundColor Green
} else {
    Write-Host "  Tesseract  : Not installed (embedded-text PDFs still work via PDFBox)" -ForegroundColor Yellow
}

$mysqlExe = Resolve-MysqlExe
if ($mysqlExe) {
    Write-Host "  MySQL CLI  : OK ($mysqlExe)" -ForegroundColor Green
} else {
    Write-Host "  MySQL CLI  : Not found on PATH/Program Files (preflight CLI check will be skipped)" -ForegroundColor Yellow
}

# 2. Backend secure credential & DB setup
Write-Host "`n[2/6] Configuring MySQL, JWT_SECRET, Groq & Tesseract..." -ForegroundColor Cyan
$setupArgs = @{}
if ($UpdateCredentials) { $setupArgs.UpdateCredentials = $true }
if ($ConfigureGroqKey)  { $setupArgs.ConfigureGroqKey = $true }
if ($ConfigureJwt)      { $setupArgs.ConfigureJwt = $true }
if ($DbUrl)             { $setupArgs.DbUrl = $DbUrl }
if ($DbUsername)        { $setupArgs.DbUsername = $DbUsername }
if ($MysqlService)      { $setupArgs.MysqlService = $MysqlService }
if ($BackendPort -gt 0) { $setupArgs.BackendPort = $BackendPort }
if ($GroqModel)         { $setupArgs.GroqModel = $GroqModel }
if ($TesseractCmd)      { $setupArgs.TesseractCmd = $TesseractCmd }

& (Join-Path $BackendDir "setup-backend.ps1") @setupArgs
if ($LASTEXITCODE -ne 0) {
    throw "Backend setup failed with exit code $LASTEXITCODE."
}

$cfg = Get-BackendConfig

# 3. Ensure frontend\.env exists without overwriting existing configuration
Write-Host "`n[3/6] Checking frontend environment file..." -ForegroundColor Cyan
$feEnv = Join-Path $FrontendDir ".env"
$feEnvExample = Join-Path $FrontendDir ".env.example"
$expectedApiBase = "http://localhost:$($cfg.backendPort)/api"
if (-not (Test-Path -LiteralPath $feEnv)) {
    if (Test-Path -LiteralPath $feEnvExample) {
        $content = "VITE_API_BASE_URL=$expectedApiBase"
        [System.IO.File]::WriteAllText($feEnv, $content + [Environment]::NewLine, [System.Text.Encoding]::UTF8)
        Write-Host "  Created frontend\.env -> VITE_API_BASE_URL=$expectedApiBase" -ForegroundColor Green
    } else {
        Write-Warning "frontend\.env.example not found; creating frontend\.env with VITE_API_BASE_URL=$expectedApiBase"
        [System.IO.File]::WriteAllText($feEnv, "VITE_API_BASE_URL=$expectedApiBase" + [Environment]::NewLine, [System.Text.Encoding]::UTF8)
    }
} else {
    Write-Host "  Preserved existing frontend\.env" -ForegroundColor Green
}

# 4. Install frontend dependencies from lockfile (npm ci)
Write-Host "`n[4/6] Installing frontend dependencies (npm ci)..." -ForegroundColor Cyan
Push-Location -LiteralPath $FrontendDir
try {
    $lockFile = Join-Path $FrontendDir "package-lock.json"
    if (Test-Path -LiteralPath $lockFile) {
        & $nodeInfo.NpmCmd ci
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci failed with exit code $LASTEXITCODE. Inspect package-lock.json and package.json before running npm install."
        }
    } else {
        Write-Warning "package-lock.json not found; falling back to npm install."
        & $nodeInfo.NpmCmd install
        if ($LASTEXITCODE -ne 0) {
            throw "npm install failed with exit code $LASTEXITCODE."
        }
    }
} finally {
    Pop-Location
}

# 5. Backend tests & production JAR build
Write-Host "`n[5/6] Running backend tests and packaging executable JAR..." -ForegroundColor Cyan
Push-Location -LiteralPath $BackendDir
try {
    if (-not $SkipTests) {
        & $mavenCmd clean test
        if ($LASTEXITCODE -ne 0) {
            throw "Maven test suite failed with exit code $LASTEXITCODE."
        }
    } else {
        Write-Host "  Skipped Maven tests (-SkipTests)." -ForegroundColor Yellow
    }

    if (-not $SkipBackendBuild) {
        $runningProcs = Get-HealthNavigatorProcesses
        if ($runningProcs.Count -gt 0) {
            Write-Warning "Backend is currently running (JAR may be locked on Windows). Skipping 'clean package' to avoid interrupting it; run .\restart-project.ps1 -Rebuild when ready."
        } else {
            & $mavenCmd clean package -DskipTests
            if ($LASTEXITCODE -ne 0) {
                throw "Maven package build failed with exit code $LASTEXITCODE."
            }
        }
    }
} finally {
    Pop-Location
}

# 6. Frontend production build
Write-Host "`n[6/6] Building frontend production bundle (npm run build)..." -ForegroundColor Cyan
if (-not $SkipFrontendBuild) {
    Push-Location -LiteralPath $FrontendDir
    try {
        & $nodeInfo.NpmCmd run build
        if ($LASTEXITCODE -ne 0) {
            throw "Frontend production build failed with exit code $LASTEXITCODE."
        }
    } finally {
        Pop-Location
    }
}

# Final readiness summary
$dbCredOk = (Test-DpapiFileReadable -Path $Script:DbCredFile).Readable
$jwtOk = (Test-DpapiFileReadable -Path $Script:JwtCredFile).Readable
$groqOk = (Test-DpapiFileReadable -Path $Script:GroqCredFile).Readable -or [bool]$env:GROQ_API_KEY

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  HealthNavigator AI Setup Complete" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host ("  DB Credentials : {0}" -f ($(if ($dbCredOk) { "READY (DPAPI)" } else { "MISSING" })))
Write-Host ("  JWT Secret     : {0}" -f ($(if ($jwtOk) { "READY (DPAPI)" } else { "DEV FALLBACK" })))
Write-Host ("  Groq AI Key    : {0} (model: {1})" -f ($(if ($groqOk) { "CONFIGURED" } else { "OPTIONAL - NOT SET" }), $cfg.groqModel))
Write-Host ("  Tesseract OCR  : {0}" -f ($(if ($cfg.tesseractCmd) { "READY ($($cfg.tesseractCmd))" } else { "NOT INSTALLED (PDF text mode works)" })))
Write-Host "`nNext step: Run .\start-project.ps1 (or double-click START.bat)" -ForegroundColor Cyan
