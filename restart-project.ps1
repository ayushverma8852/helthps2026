<#
.SYNOPSIS
  Safely restarts the managed HealthNavigator AI backend and frontend.
  Supports optional -Rebuild flag to recompile the backend JAR before starting.
#>
param(
    [switch]$Rebuild,
    [switch]$NoBrowser,
    [switch]$SkipBackend,
    [switch]$SkipFrontend,
    [int]$FrontendPort = 5173
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot

$stopArgs = @{}
if ($SkipBackend)  { $stopArgs.FrontendOnly = $true }
if ($SkipFrontend) { $stopArgs.BackendOnly = $true }

& (Join-Path $ProjectRoot "stop-project.ps1") @stopArgs
if ($LASTEXITCODE -ne 0) {
    Write-Host "Restart aborted because stop-project.ps1 returned exit code $LASTEXITCODE." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host ""
$startArgs = @{ FrontendPort = $FrontendPort }
if ($Rebuild)      { $startArgs.Rebuild = $true }
if ($NoBrowser)    { $startArgs.NoBrowser = $true }
if ($SkipBackend)  { $startArgs.SkipBackend = $true }
if ($SkipFrontend) { $startArgs.SkipFrontend = $true }

& (Join-Path $ProjectRoot "start-project.ps1") @startArgs
exit $LASTEXITCODE
