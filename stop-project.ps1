<#
.SYNOPSIS
  Safely stops ONLY verified HealthNavigator AI project-managed processes
  (frontend Node/Vite server and backend Spring Boot Java server).
  Never stops MySQL or unrelated Java/Node.js applications.
#>
param(
    [switch]$FrontendOnly,
    [switch]$BackendOnly,
    [int]$WaitSeconds = 15
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$RootRuntimeDir = Join-Path $ProjectRoot ".runtime"
$FePidFile = Join-Path $RootRuntimeDir "frontend.pid"
$FeMetaFile = Join-Path $RootRuntimeDir "frontend-process.json"

. (Join-Path $BackendDir "_backend-common.ps1")

$exitCode = 0

# 1. Stop verified frontend Vite process
if (-not $BackendOnly) {
    Write-Host "=== Stopping HealthNavigator AI Frontend ===" -ForegroundColor Cyan
    $viteMarker = (Join-Path $FrontendDir "node_modules\vite\bin\vite.js").ToLowerInvariant()
    $feMeta = $null
    if (Test-Path -LiteralPath $FeMetaFile) {
        try { $feMeta = Get-Content -LiteralPath $FeMetaFile -Raw -ErrorAction Stop | ConvertFrom-Json } catch {}
    }
    $fePort = if ($feMeta -and $feMeta.port) { [int]$feMeta.port } else { 5173 }
    $targets = @{}

    if (Test-Path -LiteralPath $FePidFile) {
        $rawPid = Get-Content -LiteralPath $FePidFile -Raw -ErrorAction SilentlyContinue
        $pidInt = 0
        if ($rawPid -and [int]::TryParse($rawPid.Trim(), [ref]$pidInt) -and $pidInt -gt 0) {
            $gp = Get-Process -Id $pidInt -ErrorAction SilentlyContinue
            if ($gp -and $gp.ProcessName -match '^node$') {
                $wmi = (Get-Win32ProcessList -ProcessId $pidInt).Items | Select-Object -First 1
                if ($wmi -and $wmi.CommandLine) {
                    $cl = ([string]$wmi.CommandLine).ToLowerInvariant()
                    if ($cl.Contains($viteMarker) -or ($cl.Contains("node_modules\vite\bin\vite.js") -and $cl.Contains($FrontendDir.ToLowerInvariant()))) {
                        $targets[$pidInt] = "VERIFIED_CMDLINE"
                    } else {
                        Write-Warning "PID $pidInt exists but does not belong to this project's Vite server (NOT stopped)."
                    }
                } elseif (Test-ProcessStartTimeMatch -Process $gp -Meta $feMeta) {
                    $targets[$pidInt] = "VERIFIED_PIDFILE_STARTTIME"
                } else {
                    Write-Warning "PID $pidInt ownership could not be verified (NOT stopped)."
                }
            }
        }
    }

    $nodeScan = Get-Win32ProcessList -CustomFilter "Name = 'node.exe'"
    foreach ($p in $nodeScan.Items) {
        $cl = ([string]$p.CommandLine).ToLowerInvariant()
        if ($cl.Contains($viteMarker)) {
            $foundPid = [int]$p.ProcessId
            if (-not $targets.ContainsKey($foundPid)) {
                $targets[$foundPid] = "VERIFIED_CMDLINE"
            }
        }
    }

    if ($targets.Count -eq 0) {
        Remove-Item -LiteralPath $FePidFile -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $FeMetaFile -Force -ErrorAction SilentlyContinue
        $fePortCheck = Get-PortStatus -Port $fePort
        if ($fePortCheck.Listening) {
            Write-Warning "No verified project frontend PID found, while port $fePort is still occupied by an external process (NOT stopped for safety)."
        } else {
            Write-Host "Frontend is already STOPPED (port $fePort is free)." -ForegroundColor Green
        }
    } else {
        foreach ($procId in $targets.Keys) {
            Write-Host "Stopping frontend Vite PID $procId ($($targets[$procId]))..." -ForegroundColor Yellow
            Stop-Process -Id $procId -ErrorAction SilentlyContinue
            $deadline = (Get-Date).AddSeconds($WaitSeconds)
            $stopped = $false
            while ((Get-Date) -lt $deadline) {
                if (-not (Get-Process -Id $procId -ErrorAction SilentlyContinue)) {
                    $stopped = $true
                    break
                }
                Start-Sleep -Milliseconds 400
            }
            if (-not $stopped) {
                $gpRecheck = Get-Process -Id $procId -ErrorAction SilentlyContinue
                if ($gpRecheck -and $gpRecheck.ProcessName -match '^node$') {
                    Write-Warning "Forcing stop on verified frontend PID $procId..."
                    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                    Start-Sleep -Seconds 1
                }
            }
        }
        Remove-Item -LiteralPath $FePidFile -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $FeMetaFile -Force -ErrorAction SilentlyContinue
        Write-Host "STOPPED: Frontend Vite server terminated cleanly." -ForegroundColor Green
    }
}

# 2. Stop verified backend Java process (never stops MySQL!)
if (-not $FrontendOnly) {
    Write-Host ""
    & (Join-Path $BackendDir "stop-backend.ps1") -WaitSeconds $WaitSeconds
    if ($LASTEXITCODE -ne 0) {
        $exitCode = $LASTEXITCODE
    }
}

Write-Host "`nNote: MySQL service was left running intentionally." -ForegroundColor DarkGray
exit $exitCode
