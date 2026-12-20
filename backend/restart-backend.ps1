<#
.SYNOPSIS
  Safely stops, restarts, and verifies the HealthNavigator AI backend.
#>
param(
    [switch]$Rebuild,
    [switch]$ForcePrompt,
    [int]$TimeoutSeconds = 90
)

$ErrorActionPreference = "Stop"

& (Join-Path $PSScriptRoot "stop-backend.ps1")
if ($LASTEXITCODE -ne 0) {
    Write-Host "Restart aborted because stop-backend.ps1 failed." -ForegroundColor Red
    exit $LASTEXITCODE
}

$startParams = @{ TimeoutSeconds = $TimeoutSeconds }
if ($Rebuild)     { $startParams.Rebuild = $true }
if ($ForcePrompt) { $startParams.ForcePrompt = $true }

& (Join-Path $PSScriptRoot "start-backend.ps1") @startParams
exit $LASTEXITCODE
