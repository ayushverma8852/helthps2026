<#
.SYNOPSIS
  Starts the full HealthNavigator AI stack (backend JAR + frontend Vite server)
  as detached background processes that survive closing the PowerShell window.
  Prevents duplicates, waits for health checks, prints URLs, and opens the browser.
#>
param(
    [switch]$Rebuild,
    [switch]$NoBrowser,
    [switch]$SkipBackend,
    [switch]$SkipFrontend,
    [int]$FrontendPort = 5173,
    [int]$BackendTimeoutSeconds = 90,
    [int]$FrontendTimeoutSeconds = 45
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$RootRuntimeDir = Join-Path $ProjectRoot ".runtime"
$RootLogsDir = Join-Path $ProjectRoot "logs"
$FePidFile = Join-Path $RootRuntimeDir "frontend.pid"
$FeMetaFile = Join-Path $RootRuntimeDir "frontend-process.json"
$FeStdoutLog = Join-Path $RootLogsDir "frontend-stdout.log"
$FeStderrLog = Join-Path $RootLogsDir "frontend-stderr.log"

. (Join-Path $BackendDir "_backend-common.ps1")

function Test-FrontendHttp {
    param([int]$Port)
    foreach ($h in @("127.0.0.1", "[::1]")) {
        $uri = "http://${h}:$Port/"
        try {
            $resp = Invoke-WebRequest -Uri $uri -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
            if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400) {
                return @{ Reachable = $true; StatusCode = [int]$resp.StatusCode; Uri = "http://localhost:$Port/" }
            }
        } catch {
            # try next host
        }
    }
    return @{ Reachable = $false; StatusCode = 0; Uri = "http://localhost:$Port/" }
}

function Get-ManagedFrontendProcesses {
    $matched = @{}
    $viteMarker = (Join-Path $FrontendDir "node_modules\vite\bin\vite.js").ToLowerInvariant()
    $feMeta = $null
    if (Test-Path -LiteralPath $FeMetaFile) {
        try { $feMeta = Get-Content -LiteralPath $FeMetaFile -Raw -ErrorAction Stop | ConvertFrom-Json } catch {}
    }

    if (Test-Path -LiteralPath $FePidFile) {
        $rawPid = Get-Content -LiteralPath $FePidFile -Raw -ErrorAction SilentlyContinue
        $pidInt = 0
        if ($rawPid -and [int]::TryParse($rawPid.Trim(), [ref]$pidInt) -and $pidInt -gt 0) {
            $gp = Get-Process -Id $pidInt -ErrorAction SilentlyContinue
            if ($gp -and $gp.ProcessName -match '^node$') {
                $wmiRes = Get-Win32ProcessList -ProcessId $pidInt
                $win32 = $wmiRes.Items | Select-Object -First 1
                if ($win32 -and $win32.CommandLine) {
                    $cl = ([string]$win32.CommandLine).ToLowerInvariant()
                    if ($cl.Contains($viteMarker) -or ($cl.Contains("vite") -and $cl.Contains("healthnavigator")) -or $cl.Contains("node_modules\vite\bin\vite.js")) {
                        $matched[$pidInt] = [pscustomobject]@{ ProcessId = $pidInt; Verification = "VERIFIED_CMDLINE" }
                    }
                } elseif (Test-ProcessStartTimeMatch -Process $gp -Meta $feMeta) {
                    $matched[$pidInt] = [pscustomobject]@{ ProcessId = $pidInt; Verification = "VERIFIED_PIDFILE_STARTTIME" }
                }
            }
        }
    }

    $nodeScan = Get-Win32ProcessList -CustomFilter "Name = 'node.exe'"
    foreach ($p in $nodeScan.Items) {
        $cl = ([string]$p.CommandLine).ToLowerInvariant()
        if ($cl.Contains($viteMarker)) {
            $foundPid = [int]$p.ProcessId
            if (-not $matched.ContainsKey($foundPid)) {
                $matched[$foundPid] = [pscustomobject]@{ ProcessId = $foundPid; Verification = "VERIFIED_CMDLINE" }
            }
        }
    }
    return @($matched.Values)
}

Write-Host "=== Starting HealthNavigator AI ===" -ForegroundColor Cyan
$cfg = Get-BackendConfig
$backendPort = [int]$cfg.backendPort

# 1. Start Backend & wait for /actuator/health = UP
if (-not $SkipBackend) {
    $beParams = @{ TimeoutSeconds = $BackendTimeoutSeconds }
    if ($Rebuild) { $beParams.Rebuild = $true }
    & (Join-Path $BackendDir "start-backend.ps1") @beParams
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Backend failed to start. Aborting frontend launch." -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

# 2. Start Frontend (detached Node/Vite process, duplicate-safe)
if (-not $SkipFrontend) {
    Write-Host "`n=== Starting HealthNavigator AI Frontend ===" -ForegroundColor Cyan
    $nodeInfo = Resolve-NodeInfo
    if (-not $nodeInfo.Found) {
        throw "Node.js not found. Install Node.js LTS or run .\setup-project.ps1 first."
    }

    $viteJs = Join-Path $FrontendDir "node_modules\vite\bin\vite.js"
    if (-not (Test-Path -LiteralPath $viteJs)) {
        throw "Frontend dependencies are missing ($viteJs not found). Run .\setup-project.ps1 first."
    }

    $existingFe = Get-ManagedFrontendProcesses
    $feHttp = Test-FrontendHttp -Port $FrontendPort
    if ($existingFe.Count -gt 0 -and $feHttp.Reachable) {
        $fPids = ($existingFe | ForEach-Object { $_.ProcessId }) -join ", "
        Write-Host "Frontend is ALREADY RUNNING (PID: $fPids) at $($feHttp.Uri)." -ForegroundColor Green
    } elseif ($feHttp.Reachable) {
        Write-Warning "A service is already responding at $($feHttp.Uri) (PID could not be matched). Refusing to start a duplicate."
    } else {
        $fePortStatus = Get-PortStatus -Port $FrontendPort
        if ($fePortStatus.Listening) {
            throw "Port $FrontendPort is already occupied by another process. Stop it or pass -FrontendPort <port>."
        }

        Ensure-Directory -Path $RootRuntimeDir
        Ensure-Directory -Path $RootLogsDir
        if (Test-Path -LiteralPath $FeStdoutLog) {
            Move-Item -LiteralPath $FeStdoutLog -Destination "$FeStdoutLog.prev" -Force -ErrorAction SilentlyContinue
        }
        if (Test-Path -LiteralPath $FeStderrLog) {
            Move-Item -LiteralPath $FeStderrLog -Destination "$FeStderrLog.prev" -Force -ErrorAction SilentlyContinue
        }

        $viteArgs = '"' + $viteJs + '" --port ' + $FrontendPort + ' --strictPort'
        $feProc = Start-Process `
            -FilePath $nodeInfo.NodeExe `
            -ArgumentList $viteArgs `
            -WorkingDirectory $FrontendDir `
            -WindowStyle Hidden `
            -RedirectStandardOutput $FeStdoutLog `
            -RedirectStandardError $FeStderrLog `
            -PassThru

        $startUtc = try { $feProc.StartTime.ToUniversalTime().ToString("o") } catch { (Get-Date).ToUniversalTime().ToString("o") }
        [System.IO.File]::WriteAllText($FePidFile, "$($feProc.Id)", [System.Text.Encoding]::ASCII)
        $feMeta = [ordered]@{
            pid                 = $feProc.Id
            port                = $FrontendPort
            url                 = "http://localhost:$FrontendPort"
            vitePath            = $viteJs
            startedAt           = (Get-Date).ToString("o")
            processStartTimeUtc = $startUtc
            stdoutLog           = $FeStdoutLog
            stderrLog           = $FeStderrLog
        } | ConvertTo-Json -Depth 3
        [System.IO.File]::WriteAllText($FeMetaFile, $feMeta, [System.Text.Encoding]::UTF8)

        Write-Host "Waiting for http://localhost:$FrontendPort (timeout: ${FrontendTimeoutSeconds}s)..." -ForegroundColor Cyan
        $deadline = (Get-Date).AddSeconds($FrontendTimeoutSeconds)
        $feReady = $false
        while ((Get-Date) -lt $deadline) {
            $feProc.Refresh()
            if ($feProc.HasExited) {
                Remove-Item -LiteralPath $FePidFile -Force -ErrorAction SilentlyContinue
                Remove-Item -LiteralPath $FeMetaFile -Force -ErrorAction SilentlyContinue
                Write-Host "FAILED: Frontend exited early with code $($feProc.ExitCode)." -ForegroundColor Red
                if (Test-Path -LiteralPath $FeStderrLog) { Get-Content -LiteralPath $FeStderrLog -Tail 30 | ForEach-Object { Write-Host $_ -ForegroundColor Red } }
                exit 1
            }
            $probe = Test-FrontendHttp -Port $FrontendPort
            if ($probe.Reachable) {
                $feReady = $true
                break
            }
            Start-Sleep -Seconds 1
        }

        if (-not $feReady) {
            Write-Host "FAILED: Frontend (PID $($feProc.Id)) did not respond within ${FrontendTimeoutSeconds}s." -ForegroundColor Red
            if (Test-Path -LiteralPath $FeStderrLog) { Get-Content -LiteralPath $FeStderrLog -Tail 30 | ForEach-Object { Write-Host $_ -ForegroundColor Red } }
            exit 1
        }
        Write-Host "RUNNING: Frontend Vite server is UP (PID: $($feProc.Id))!" -ForegroundColor Green
    }
}

$feUrl = "http://localhost:$FrontendPort"
$beUrl = "http://127.0.0.1:$backendPort/actuator/health"

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  HealthNavigator AI is RUNNING" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  Frontend App  : $feUrl" -ForegroundColor Cyan
Write-Host "  Backend API   : http://localhost:$backendPort/api" -ForegroundColor Cyan
Write-Host "  Health Check  : $beUrl" -ForegroundColor Cyan
Write-Host "  Stop Command  : .\stop-project.ps1 (or STOP.bat)"
Write-Host "  Status Check  : .\status-project.ps1 (or STATUS.bat)"

if (-not $NoBrowser -and -not $SkipFrontend) {
    try {
        Start-Process $feUrl | Out-Null
    } catch {
        Write-Warning "Could not automatically open the browser. Visit $feUrl manually."
    }
}
exit 0
