<#
.SYNOPSIS
  Safely stops ONLY the verified HealthNavigator AI backend Java process.
  Never terminates unrelated Java applications or other services on port 8080.
#>
param(
    [int]$WaitSeconds = 15
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_backend-common.ps1")

Write-Host "=== Stopping HealthNavigator AI Backend ===" -ForegroundColor Cyan

$cfg = Get-BackendConfig
$backendPort = [int]$cfg.backendPort
$procReport = Get-HealthNavigatorProcessReport
$procs = @($procReport.Processes)

if ($procs.Count -eq 0) {
    foreach ($d in $procReport.Diagnostics) {
        Write-Warning $d
    }
    $portCheck = Get-PortStatus -Port $backendPort
    $healthCheck = Test-HealthEndpoint -Port $backendPort
    if ($portCheck.Listening -or ($healthCheck.Reachable -and $healthCheck.Status -eq "UP")) {
        if ($portCheck.Listeners.Count -gt 0) {
            $desc = ($portCheck.Listeners | ForEach-Object { "$($_.Name) (PID $($_.Pid))" }) -join ", "
            Write-Warning "No verified HealthNavigator Java process found, and port $backendPort is held by: $desc (NOT stopped for safety)."
        } else {
            Write-Warning "No verified HealthNavigator Java process found, but port $backendPort is still active (health: $($healthCheck.Status)). Refusing to stop an unverified PID."
        }
        exit 1
    }
    Clear-RuntimeFiles
    Write-Host "Backend is already STOPPED (port $backendPort is free)." -ForegroundColor Green
    exit 0
}

foreach ($p in $procs) {
    $procId = [int]$p.ProcessId
    Write-Host "Stopping HealthNavigator backend PID $procId ($($p.Verification): $($p.Reason))..." -ForegroundColor Yellow
    Stop-Process -Id $procId -ErrorAction SilentlyContinue

    $deadline = (Get-Date).AddSeconds($WaitSeconds)
    $stopped = $false
    while ((Get-Date) -lt $deadline) {
        if (-not (Get-Process -Id $procId -ErrorAction SilentlyContinue)) {
            $stopped = $true
            break
        }
        Start-Sleep -Milliseconds 500
    }

    if (-not $stopped) {
        # Re-verify identity before force-stopping so a recycled PID is never hit
        $recheckReport = Get-HealthNavigatorProcessReport
        $stillVerified = @($recheckReport.Processes | Where-Object { [int]$_.ProcessId -eq $procId })
        if ($stillVerified.Count -gt 0) {
            Write-Warning "PID $procId did not exit within ${WaitSeconds}s; forcing stop on verified HealthNavigator process."
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            Start-Sleep -Seconds 2
        }
    }
}

Clear-RuntimeFiles

# Verify port release (IPv4/IPv6 + TCP fallback)
$remaining = Get-HealthNavigatorProcesses
if ($remaining.Count -gt 0) {
    $pids = ($remaining | ForEach-Object { $_.ProcessId }) -join ", "
    Write-Host "FAILED: HealthNavigator process(es) still running: $pids" -ForegroundColor Red
    exit 1
}

$portAfter = Get-PortStatus -Port $backendPort
if ($portAfter.Listening) {
    if ($portAfter.Listeners.Count -gt 0) {
        $desc = ($portAfter.Listeners | ForEach-Object { "$($_.Name) (PID $($_.Pid))" }) -join ", "
        Write-Warning "HealthNavigator process stopped, but port $backendPort is still held by: $desc"
    } else {
        Write-Warning "HealthNavigator process stopped, but port $backendPort is still accepting TCP connections."
    }
    exit 1
}

Write-Host "STOPPED: HealthNavigator AI backend terminated cleanly and port $backendPort is free." -ForegroundColor Green
exit 0
