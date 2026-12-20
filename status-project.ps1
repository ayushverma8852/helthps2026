<#
.SYNOPSIS
  Displays complete runtime & environment readiness for HealthNavigator AI:
  Java, Maven, Node.js, npm, MySQL service & port, database config,
  backend process & health, frontend process & HTTP status, Groq & Tesseract.
  Never prints passwords, tokens, or API keys.
#>
param(
    [int]$FrontendPort = 5173
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$RootRuntimeDir = Join-Path $ProjectRoot ".runtime"
$FePidFile = Join-Path $RootRuntimeDir "frontend.pid"

. (Join-Path $BackendDir "_backend-common.ps1")

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  HealthNavigator AI — Full Project Status" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Prerequisites
try {
    $javaInfo = Resolve-JavaInfo
    Write-Host ("Java                  : OK (Java {0} | {1})" -f $javaInfo.MajorVersion, $javaInfo.JavaHome) -ForegroundColor Green
} catch {
    Write-Host "Java                  : MISSING" -ForegroundColor Red
}

try {
    $mavenCmd = Resolve-MavenCommand
    Write-Host ("Maven                 : OK ({0})" -f $mavenCmd) -ForegroundColor Green
} catch {
    Write-Host "Maven                 : MISSING" -ForegroundColor Red
}

$nodeInfo = Resolve-NodeInfo
if ($nodeInfo.Found) {
    Write-Host ("Node.js / npm         : OK ({0} / npm {1})" -f $nodeInfo.NodeVersion, $nodeInfo.NpmVersion) -ForegroundColor Green
} else {
    Write-Host "Node.js / npm         : MISSING" -ForegroundColor Red
}

$cfg = Get-BackendConfig
$tess = Resolve-TesseractCmd -PreferredTesseractCmd $cfg.tesseractCmd
if ($tess) {
    Write-Host ("Tesseract OCR         : FOUND ({0})" -f $tess) -ForegroundColor Green
} else {
    Write-Host "Tesseract OCR         : NOT INSTALLED (PDF text extraction still works)" -ForegroundColor Yellow
}

$groqDpapi = Test-DpapiFileReadable -Path $Script:GroqCredFile
$groqStatus = if ($env:GROQ_API_KEY) { "SET (env)" } elseif ($groqDpapi.Readable) { "CONFIGURED (DPAPI)" } elseif ($groqDpapi.Exists) { "UNREADABLE (other PC/user DPAPI)" } else { "NOT SET (optional)" }
$groqColor = if ($env:GROQ_API_KEY -or $groqDpapi.Readable) { "Green" } else { "Yellow" }
Write-Host ("Groq API Key          : {0} | Model: {1}" -f $groqStatus, $cfg.groqModel) -ForegroundColor $groqColor

$jwtDpapi = Test-DpapiFileReadable -Path $Script:JwtCredFile
$jwtStatus = if ($env:JWT_SECRET) { "SET (env)" } elseif ($jwtDpapi.Readable) { "CONFIGURED (DPAPI)" } elseif ($jwtDpapi.Exists) { "UNREADABLE (other PC/user DPAPI)" } else { "NOT SET (dev fallback)" }
Write-Host ("JWT Secret            : {0}" -f $jwtStatus) -ForegroundColor ($(if ($env:JWT_SECRET -or $jwtDpapi.Readable) { "Green" } else { "Yellow" }))

# Backend detailed check (delegates cleanly without throwing)
Write-Host ""
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& (Join-Path $BackendDir "status-backend.ps1")
$beExit = $LASTEXITCODE
$ErrorActionPreference = $prevEap

$beHealth = Test-HealthEndpoint -Port ([int]$cfg.backendPort)
$beUp = ($beHealth.Reachable -and $beHealth.Status -eq "UP")

# Frontend check
Write-Host "`n=== HealthNavigator AI Frontend Status ===" -ForegroundColor Cyan
$fePidText = "Not tracked / external"
if (Test-Path -LiteralPath $FePidFile) {
    $raw = (Get-Content -LiteralPath $FePidFile -Raw -ErrorAction SilentlyContinue).Trim()
    $pidNum = 0
    if ($raw -and [int]::TryParse($raw, [ref]$pidNum) -and (Get-Process -Id $pidNum -ErrorAction SilentlyContinue)) {
        $fePidText = "PID $pidNum (Running)"
    } else {
        $fePidText = "Stale PID file ($raw)"
    }
}
Write-Host "Frontend Process      : $fePidText"

$fePortStatus = Get-PortStatus -Port $FrontendPort
$feHttpCode = 0
$feUp = $false
foreach ($h in @("127.0.0.1", "[::1]")) {
    try {
        $resp = Invoke-WebRequest -Uri "http://${h}:$FrontendPort/" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        $feHttpCode = [int]$resp.StatusCode
        if ($feHttpCode -ge 200 -and $feHttpCode -lt 400) {
            $feUp = $true
            break
        }
    } catch {}
}
Write-Host ("Frontend Port ({0})  : {1}" -f $FrontendPort, ($(if ($fePortStatus.Listening) { "Listening (via $($fePortStatus.Method))" } else { "Not listening" }))) -ForegroundColor ($(if ($fePortStatus.Listening) { "Green" } else { "Yellow" }))
Write-Host ("Frontend HTTP         : {0}" -f ($(if ($feUp) { "HTTP $feHttpCode (http://localhost:$FrontendPort)" } else { "Unreachable" }))) -ForegroundColor ($(if ($feUp) { "Green" } else { "Yellow" }))

# Overall combined verdict
Write-Host ""
if ($beUp -and $feUp) {
    Write-Host "PROJECT STATUS: RUNNING (Frontend http://localhost:$FrontendPort | Backend http://127.0.0.1:$($cfg.backendPort))" -ForegroundColor Green
    exit 0
} elseif ($beUp -or $feUp) {
    $which = if ($beUp) { "Backend UP, Frontend DOWN" } else { "Frontend UP, Backend DOWN" }
    Write-Host "PROJECT STATUS: PARTIAL ($which)" -ForegroundColor Yellow
    exit 1
} else {
    Write-Host "PROJECT STATUS: STOPPED" -ForegroundColor Yellow
    exit 0
}
