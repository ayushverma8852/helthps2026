<#
.SYNOPSIS
  Checks MySQL service, DB port (IPv4/IPv6 + TCP fallback), DPAPI credentials,
  managed Java process identity, backend port 8080, and /actuator/health.
  Never falsely reports a healthy UP service as STOPPED.
#>
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_backend-common.ps1")

$cfg = Get-BackendConfig
$parsed = Parse-JdbcMySqlUrl -Url $cfg.dbUrl
$backendPort = [int]$cfg.backendPort

Write-Host "=== HealthNavigator AI Backend Status ===" -ForegroundColor Cyan

# 1. MySQL Service
$svc = Get-Service -Name $cfg.mysqlService -ErrorAction SilentlyContinue
$mysqlSvcOk = $false
if ($svc) {
    $mysqlSvcOk = ($svc.Status -eq "Running")
    Write-Host ("MySQL Service ({0}) : {1}" -f $cfg.mysqlService, $svc.Status) -ForegroundColor ($(if ($mysqlSvcOk) { "Green" } else { "Red" }))
} else {
    Write-Host ("MySQL Service ({0}) : Not found / inaccessible" -f $cfg.mysqlService) -ForegroundColor Yellow
}

# 2. MySQL TCP Port (IPv4 + IPv6 listener check with TcpClient fallback)
$dbPortStatus = Get-PortStatus -Port $parsed.Port
$dbPortOk = $dbPortStatus.Listening
$dbPortLabel = if ($dbPortStatus.Listeners.Count -gt 0) {
    "Listening (via $($dbPortStatus.Method); IPv4=$($dbPortStatus.IPv4Open), IPv6=$($dbPortStatus.IPv6Open))"
} elseif ($dbPortStatus.TcpOpen) {
    "Reachable via TCP (IPv4=$($dbPortStatus.IPv4Open), IPv6=$($dbPortStatus.IPv6Open); listener PID unavailable)"
} else {
    "Not listening"
}
Write-Host ("Database Port ({0})   : {1}" -f $parsed.Port, $dbPortLabel) -ForegroundColor ($(if ($dbPortOk) { "Green" } else { "Red" }))
foreach ($d in $dbPortStatus.Diagnostics) {
    Write-Host ("  [diagnostic] {0}" -f $d) -ForegroundColor DarkYellow
}

# 3. Stored DPAPI Credential Check (never prints password)
if (Test-Path -LiteralPath $Script:DbCredFile) {
    try {
        $null = Unprotect-SecretFromFile -Path $Script:DbCredFile
        Write-Host ("Stored DB Creds       : Configured (DPAPI, user={0})" -f $cfg.dbUsername) -ForegroundColor Green
    } catch {
        Write-Host "Stored DB Creds       : Present but unreadable for current user" -ForegroundColor Red
    }
} else {
    Write-Host "Stored DB Creds       : Not configured (run .\setup-backend.ps1)" -ForegroundColor Yellow
}

# 4. Backend Java Process (command-line verification + PID/start-time fallback)
$procReport = Get-HealthNavigatorProcessReport
$procs = @($procReport.Processes)
$procRunning = ($procs.Count -gt 0)
$procVerifiedCmdLine = [bool]($procs | Where-Object { $_.Verification -eq "VERIFIED_CMDLINE" })
if ($procRunning) {
    $summary = ($procs | ForEach-Object { "PID $($_.ProcessId) [$($_.Verification)]" }) -join ", "
    Write-Host "Backend Process       : Running ($summary)" -ForegroundColor Green
} else {
    Write-Host "Backend Process       : Not verified / not detected" -ForegroundColor Yellow
}
foreach ($d in $procReport.Diagnostics) {
    Write-Host ("  [diagnostic] {0}" -f $d) -ForegroundColor DarkYellow
}

# 5. Backend TCP Port (IPv4 + IPv6 listener check with TcpClient fallback)
$portStatusObj = Get-PortStatus -Port $backendPort
$portOpen = $portStatusObj.Listening
$portLabel = "Not listening"
$portColor = "Yellow"
$unrelatedOnPort = $false
if ($portStatusObj.Listeners.Count -gt 0) {
    $pidList = @($procs | ForEach-Object { [int]$_.ProcessId })
    $foreign = @($portStatusObj.Listeners | Where-Object { $pidList -notcontains $_.Pid })
    if ($foreign.Count -gt 0 -and -not $procRunning) {
        $desc = ($foreign | ForEach-Object { "$($_.Name) (PID $($_.Pid))" }) -join ", "
        $unrelatedOnPort = $true
        $portLabel = "Listening (PID: $desc; ownership not yet matched)"
        $portColor = "Yellow"
    } else {
        $portLabel = "Listening (via $($portStatusObj.Method); IPv4=$($portStatusObj.IPv4Open), IPv6=$($portStatusObj.IPv6Open))"
        $portColor = "Green"
    }
} elseif ($portStatusObj.TcpOpen) {
    $portLabel = "Reachable via TCP (IPv4=$($portStatusObj.IPv4Open), IPv6=$($portStatusObj.IPv6Open); listener PID unavailable)"
    $portColor = "Green"
}
Write-Host ("Backend Port ({0})   : {1}" -f $backendPort, $portLabel) -ForegroundColor $portColor
foreach ($d in $portStatusObj.Diagnostics) {
    Write-Host ("  [diagnostic] {0}" -f $d) -ForegroundColor DarkYellow
}

# 6. Actuator Health Endpoint
$health = Test-HealthEndpoint -Port $backendPort
if ($health.Reachable) {
    $hColor = if ($health.Status -eq "UP") { "Green" } else { "Red" }
    Write-Host ("Actuator Health       : {0} ({1})" -f $health.Status, $health.Uri) -ForegroundColor $hColor
} else {
    Write-Host ("Actuator Health       : Unreachable ({0})" -f $health.Uri) -ForegroundColor Yellow
}

# 7. Final Overall Status Verdict
#    Clearly distinguish: verified managed RUNNING vs active healthy UNVERIFIED vs FAILED vs STOPPED
$overall = "STOPPED"
$overallColor = "Yellow"
$exitCode = 0

if ($health.Reachable -and $health.Status -eq "UP") {
    if ($procRunning -and $dbPortOk) {
        if ($procVerifiedCmdLine) {
            $overall = "RUNNING (managed Java process verified)"
        } else {
            $overall = "RUNNING (PID file + start time matched; command-line unverified)"
        }
        $overallColor = "Green"
    } else {
        $overall = "RUNNING_UNVERIFIED (health endpoint is UP on port $backendPort, but managed process or DB port check could not be fully confirmed)"
        $overallColor = "Yellow"
    }
} elseif ($health.Reachable -and $health.Status -ne "UP") {
    $overall = "FAILED (health endpoint returned $($health.Status))"
    $overallColor = "Red"
    $exitCode = 1
} elseif ($procRunning) {
    $overall = "FAILED (Java process is running, but /actuator/health is unreachable)"
    $overallColor = "Red"
    $exitCode = 1
} elseif ($unrelatedOnPort -or $portStatusObj.TcpOpen) {
    $overall = "FAILED (port $backendPort is occupied, but /actuator/health is unreachable)"
    $overallColor = "Red"
    $exitCode = 1
}

Write-Host "`nOVERALL STATUS: $overall" -ForegroundColor $overallColor
if (Test-Path -LiteralPath $Script:StderrLog) {
    Write-Host "Logs          : $Script:StdoutLog | $Script:StderrLog"
}
exit $exitCode
