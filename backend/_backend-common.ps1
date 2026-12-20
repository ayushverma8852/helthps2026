<#
.SYNOPSIS
  Shared portable helper functions for HealthNavigator AI PowerShell 5.1 scripts.
  Supports relative project paths, DPAPI credential storage, DACL-only ACL hardening,
  automatic JDK 21 / Maven / Node / npm / MySQL (8.0 & 8.4) / Tesseract discovery,
  multi-instance MySQL detection, safe process matching, and health polling.
  Never logs, prints, or embeds plaintext secrets.
#>

$Script:BackendDir = $PSScriptRoot
$Script:ProjectRoot = Split-Path -Parent $PSScriptRoot
$Script:FrontendDir = Join-Path $Script:ProjectRoot "frontend"
$Script:SecretsDir = Join-Path $BackendDir ".secrets"
$Script:ConfigFile = Join-Path $SecretsDir "backend-config.json"
$Script:DbCredFile = Join-Path $SecretsDir "db-password.dpapi"
$Script:GroqCredFile = Join-Path $SecretsDir "groq-api-key.dpapi"
$Script:JwtCredFile = Join-Path $SecretsDir "jwt-secret.dpapi"
$Script:RuntimeDir = Join-Path $BackendDir ".runtime"
$Script:PidFile = Join-Path $RuntimeDir "backend.pid"
$Script:MetaFile = Join-Path $RuntimeDir "backend-process.json"
$Script:LogsDir = Join-Path $BackendDir "logs"
$Script:StdoutLog = Join-Path $LogsDir "backend-stdout.log"
$Script:StderrLog = Join-Path $LogsDir "backend-stderr.log"
$Script:JarName = "healthnavigator-backend-1.0.0.jar"
$Script:JarFile = Join-Path $BackendDir (Join-Path "target" $Script:JarName)

$Script:DefaultDbUrl = "jdbc:mysql://127.0.0.1:3306/healthnavigator_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
$Script:DefaultDbUser = "hn_backend"
$Script:DefaultMysqlService = "MySQL80"
$Script:DefaultMysqlPort = 3306
$Script:DefaultBackendPort = 8080
$Script:DefaultFrontendPort = 5173
$Script:DefaultGroqModel = "openai/gpt-oss-120b"

function Ensure-Directory {
    param([Parameter(Mandatory = $true)][string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) {
        New-Item -ItemType Directory -Path $Path -Force | Out-Null
    }
}

function Set-CurrentUserOnlyAcl {
    param([Parameter(Mandatory = $true)][string]$Path)
    $currentSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
    $item = Get-Item -LiteralPath $Path -Force

    # Modify ONLY the DACL (AccessControlSections.Access) via FileInfo/DirectoryInfo.
    # Avoids Set-Acl attempting to write SACL/Audit permissions (SeSecurityPrivilege).
    $acl = $item.GetAccessControl([System.Security.AccessControl.AccessControlSections]::Access)
    $acl.SetAccessRuleProtection($true, $false)

    $existingRules = @($acl.GetAccessRules($true, $false, [System.Security.Principal.SecurityIdentifier]))
    foreach ($existing in $existingRules) {
        [void]$acl.RemoveAccessRuleSpecific($existing)
    }

    if ($item.PSIsContainer) {
        $rule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $currentSid,
            [System.Security.AccessControl.FileSystemRights]::FullControl,
            [System.Security.AccessControl.InheritanceFlags]"ContainerInherit,ObjectInherit",
            [System.Security.AccessControl.PropagationFlags]::None,
            [System.Security.AccessControl.AccessControlType]::Allow
        )
    } else {
        $rule = New-Object System.Security.AccessControl.FileSystemAccessRule(
            $currentSid,
            [System.Security.AccessControl.FileSystemRights]::FullControl,
            [System.Security.AccessControl.AccessControlType]::Allow
        )
    }

    $acl.SetAccessRule($rule)
    $item.SetAccessControl($acl)
}

function Convert-SecureStringToPlainText {
    param([Parameter(Mandatory = $true)][System.Security.SecureString]$SecureValue)
    $ptr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
    try {
        return [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    } finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
}

function Protect-SecretToFile {
    param(
        [Parameter(Mandatory = $true)][System.Security.SecureString]$SecureValue,
        [Parameter(Mandatory = $true)][string]$Path
    )
    Ensure-Directory -Path $Script:SecretsDir
    Set-CurrentUserOnlyAcl -Path $Script:SecretsDir
    # DPAPI automatically scoped to current Windows user and computer
    $encrypted = ConvertFrom-SecureString -SecureString $SecureValue
    [System.IO.File]::WriteAllText($Path, $encrypted, [System.Text.Encoding]::ASCII)
    Set-CurrentUserOnlyAcl -Path $Path
}

function Unprotect-SecretFromFile {
    param([Parameter(Mandatory = $true)][string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) {
        return $null
    }
    $encrypted = [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::ASCII).Trim()
    if ([string]::IsNullOrWhiteSpace($encrypted)) {
        return $null
    }
    return ConvertTo-SecureString -String $encrypted
}

function Test-DpapiFileReadable {
    param([Parameter(Mandatory = $true)][string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) {
        return [pscustomobject]@{ Exists = $false; Readable = $false }
    }
    try {
        $sec = Unprotect-SecretFromFile -Path $Path
        $ok = ($null -ne $sec)
        return [pscustomobject]@{ Exists = $true; Readable = $ok }
    } catch {
        return [pscustomobject]@{ Exists = $true; Readable = $false }
    }
}

function New-StrongJwtSecret {
    # 48 random bytes -> 64 URL-safe Base64 characters (384 bits of entropy, >= HS256 minimum)
    $bytes = New-Object byte[] 48
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    $b64 = [Convert]::ToBase64String($bytes)
    return $b64.Replace('+', '-').Replace('/', '_').TrimEnd('=')
}

function Get-BackendConfig {
    $cfg = [ordered]@{
        dbUrl        = $Script:DefaultDbUrl
        dbUsername   = $Script:DefaultDbUser
        mysqlService = $Script:DefaultMysqlService
        mysqlPort    = $Script:DefaultMysqlPort
        backendPort  = $Script:DefaultBackendPort
        javaHome     = $null
        mavenCmd     = $null
        groqModel    = $Script:DefaultGroqModel
        tesseractCmd = $null
    }
    if (Test-Path -LiteralPath $Script:ConfigFile) {
        try {
            $loaded = Get-Content -LiteralPath $Script:ConfigFile -Raw | ConvertFrom-Json
            if ($loaded.dbUrl)        { $cfg.dbUrl = [string]$loaded.dbUrl }
            if ($loaded.dbUsername)   { $cfg.dbUsername = [string]$loaded.dbUsername }
            if ($loaded.mysqlService) { $cfg.mysqlService = [string]$loaded.mysqlService }
            if ($loaded.mysqlPort)    { $cfg.mysqlPort = [int]$loaded.mysqlPort }
            if ($loaded.backendPort)  { $cfg.backendPort = [int]$loaded.backendPort }
            if ($loaded.javaHome)     { $cfg.javaHome = [string]$loaded.javaHome }
            if ($loaded.mavenCmd)     { $cfg.mavenCmd = [string]$loaded.mavenCmd }
            if ($loaded.groqModel)    { $cfg.groqModel = [string]$loaded.groqModel }
            if ($loaded.tesseractCmd) { $cfg.tesseractCmd = [string]$loaded.tesseractCmd }
        } catch {
            Write-Warning "Could not parse $Script:ConfigFile. Using portable defaults."
        }
    }
    return $cfg
}

function Save-BackendConfig {
    param([Parameter(Mandatory = $true)][System.Collections.IDictionary]$Config)
    Ensure-Directory -Path $Script:SecretsDir
    Set-CurrentUserOnlyAcl -Path $Script:SecretsDir
    $json = $Config | ConvertTo-Json -Depth 4
    [System.IO.File]::WriteAllText($Script:ConfigFile, $json, [System.Text.Encoding]::UTF8)
    Set-CurrentUserOnlyAcl -Path $Script:ConfigFile
}

function Get-JavaMajorVersion {
    param([Parameter(Mandatory = $true)][string]$JavaExe)
    $prevEap = $ErrorActionPreference
    try {
        $ErrorActionPreference = "Continue"
        $out = (& $JavaExe -version 2>&1 | Out-String)
        if ($out -match 'version "(\d+)(?:\.(\d+))?') {
            $major = [int]$Matches[1]
            if ($major -eq 1 -and $Matches[2]) {
                return [int]$Matches[2]
            }
            return $major
        }
    } catch {
        return 0
    } finally {
        $ErrorActionPreference = $prevEap
    }
    return 0
}

function Resolve-JavaInfo {
    param([string]$PreferredJavaHome)
    $candidates = New-Object System.Collections.Generic.List[string]

    if ($PreferredJavaHome) { $candidates.Add($PreferredJavaHome) }
    if ($env:JAVA_HOME)     { $candidates.Add($env:JAVA_HOME) }

    # PATH java first after explicit preferences
    $pathJava = Get-Command java -ErrorAction SilentlyContinue
    if ($pathJava -and $pathJava.Source) {
        $binDir = Split-Path -Parent $pathJava.Source
        $candidates.Add((Split-Path -Parent $binDir))
    }

    # Portable vendor scan: Oracle, Eclipse Temurin, Microsoft OpenJDK, Corretto, Zulu
    $vendorGlobs = @(
        "$env:ProgramFiles\Java\jdk-21*",
        "$env:ProgramFiles\Eclipse Adoptium\jdk-21*",
        "$env:ProgramFiles\Microsoft\jdk-21*",
        "$env:ProgramFiles\Amazon Corretto\jdk21*",
        "$env:ProgramFiles\Zulu\zulu-21*",
        "$env:ProgramFiles\Java\jdk-*"
    )
    foreach ($glob in $vendorGlobs) {
        $dirs = @(Get-Item -Path $glob -ErrorAction SilentlyContinue | Sort-Object Name -Descending)
        foreach ($d in $dirs) {
            if ($d.PSIsContainer) { $candidates.Add($d.FullName) }
        }
    }

    $seen = @{}
    $fallback = $null
    foreach ($homeDir in $candidates) {
        if ([string]::IsNullOrWhiteSpace($homeDir)) { continue }
        $norm = $homeDir.TrimEnd('\')
        if ($seen.ContainsKey($norm.ToLowerInvariant())) { continue }
        $seen[$norm.ToLowerInvariant()] = $true
        $javaExe = Join-Path $norm "bin\java.exe"
        if (Test-Path -LiteralPath $javaExe) {
            $major = Get-JavaMajorVersion -JavaExe $javaExe
            if ($major -eq 21) {
                return @{ JavaHome = $norm; JavaExe = $javaExe; MajorVersion = $major }
            }
            if ($null -eq $fallback -and $major -gt 0) {
                $fallback = @{ JavaHome = $norm; JavaExe = $javaExe; MajorVersion = $major }
            }
        }
    }

    if ($fallback) {
        Write-Warning "Detected Java $($fallback.MajorVersion) at $($fallback.JavaHome), but Java 21 is recommended for HealthNavigator AI."
        return $fallback
    }
    throw "Java 21 was not found. Install Oracle JDK 21, Eclipse Temurin 21, or Microsoft OpenJDK 21 and set JAVA_HOME."
}

function Resolve-MavenCommand {
    param([string]$PreferredMavenCmd)
    if ($PreferredMavenCmd -and (Test-Path -LiteralPath $PreferredMavenCmd)) {
        return $PreferredMavenCmd
    }
    foreach ($name in @("mvn.cmd", "mvn")) {
        $cmd = Get-Command $name -ErrorAction SilentlyContinue
        if ($cmd -and $cmd.Source) {
            return $cmd.Source
        }
    }
    foreach ($envHome in @($env:MAVEN_HOME, $env:M2_HOME)) {
        if ($envHome) {
            $exe = Join-Path $envHome "bin\mvn.cmd"
            if (Test-Path -LiteralPath $exe) { return $exe }
        }
    }
    $globs = @(
        (Join-Path $env:USERPROFILE ".m2\apache-maven-*\bin\mvn.cmd"),
        "$env:ProgramFiles\Apache\maven*\bin\mvn.cmd",
        "C:\ProgramData\chocolatey\bin\mvn.cmd",
        "C:\tools\apache-maven-*\bin\mvn.cmd"
    )
    foreach ($g in $globs) {
        $hit = Get-Item -Path $g -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
        if ($hit) { return $hit.FullName }
    }
    throw "Maven (mvn) was not found. Install Apache Maven 3.9+ and add its bin folder to PATH."
}

function Resolve-NodeInfo {
    $nodeExe = $null
    $npmCmd = $null
    $nodeVer = $null
    $npmVer = $null

    $n = Get-Command node -ErrorAction SilentlyContinue
    if ($n -and $n.Source) {
        $nodeExe = $n.Source
    } elseif (Test-Path -LiteralPath "$env:ProgramFiles\nodejs\node.exe") {
        $nodeExe = "$env:ProgramFiles\nodejs\node.exe"
    }

    $m = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $m) { $m = Get-Command npm -ErrorAction SilentlyContinue }
    if ($m -and $m.Source) {
        $npmCmd = $m.Source
    } elseif (Test-Path -LiteralPath "$env:ProgramFiles\nodejs\npm.cmd") {
        $npmCmd = "$env:ProgramFiles\nodejs\npm.cmd"
    }

    $prevEap = $ErrorActionPreference
    try {
        $ErrorActionPreference = "Continue"
        if ($nodeExe) { $nodeVer = (& $nodeExe -v 2>$null | Out-String).Trim() }
        if ($npmCmd)  { $npmVer = (& $npmCmd -v 2>$null | Out-String).Trim() }
    } finally {
        $ErrorActionPreference = $prevEap
    }

    return [pscustomobject]@{
        Found       = ([bool]$nodeExe -and [bool]$npmCmd)
        NodeExe     = $nodeExe
        NpmCmd      = $npmCmd
        NodeVersion = $nodeVer
        NpmVersion  = $npmVer
    }
}

function Resolve-TesseractCmd {
    param([string]$PreferredTesseractCmd)
    $candidates = @()
    if ($PreferredTesseractCmd -and $PreferredTesseractCmd -ne "tesseract") { $candidates += $PreferredTesseractCmd }
    if ($env:TESSERACT_CMD -and $env:TESSERACT_CMD -ne "tesseract") { $candidates += $env:TESSERACT_CMD }

    $cmd = Get-Command tesseract -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source) { $candidates += $cmd.Source }

    $candidates += "$env:ProgramFiles\Tesseract-OCR\tesseract.exe"
    if (${env:ProgramFiles(x86)}) {
        $candidates += "${env:ProgramFiles(x86)}\Tesseract-OCR\tesseract.exe"
    }
    if ($env:LOCALAPPDATA) {
        $candidates += Join-Path $env:LOCALAPPDATA "Programs\Tesseract-OCR\tesseract.exe"
    }

    foreach ($c in $candidates) {
        if ($c -and (Test-Path -LiteralPath $c)) {
            return $c
        }
    }
    return $null
}

function Resolve-MysqlExe {
    $cmd = Get-Command mysql -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source) {
        return $cmd.Source
    }
    $globs = @(
        "$env:ProgramFiles\MySQL\MySQL Server 8.4\bin\mysql.exe",
        "$env:ProgramFiles\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "$env:ProgramFiles\MySQL\MySQL Server *\bin\mysql.exe"
    )
    if ($env:MYSQL_HOME) {
        $globs = @((Join-Path $env:MYSQL_HOME "bin\mysql.exe")) + $globs
    }
    foreach ($g in $globs) {
        $hit = Get-Item -Path $g -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
        if ($hit) { return $hit.FullName }
    }
    return $null
}

function Get-MysqlServicePort {
    param([Parameter(Mandatory = $true)][string]$ServiceName)
    try {
        $wmiSvc = Get-CimInstance Win32_Service -Filter "Name='$ServiceName'" -ErrorAction Stop
        $pathName = [string]$wmiSvc.PathName
        if ($pathName -match '--defaults-file=(?:"([^"]+)"|([^\s]+))') {
            $iniPath = if ($Matches[1]) { $Matches[1] } else { $Matches[2] }
            if ($iniPath -and (Test-Path -LiteralPath $iniPath)) {
                $lines = Get-Content -LiteralPath $iniPath -ErrorAction SilentlyContinue
                $inMysqld = $false
                foreach ($line in $lines) {
                    $t = $line.Trim()
                    if ($t -match '^\[mysqld\]') { $inMysqld = $true; continue }
                    if ($t -match '^\[.+\]') { $inMysqld = $false; continue }
                    if ($inMysqld -and $t -match '^port\s*=\s*(\d+)') {
                        return [int]$Matches[1]
                    }
                }
            }
        }
        if ($pathName -match '--port[=\s]+(\d+)') {
            return [int]$Matches[1]
        }
    } catch {
        # Restricted service metadata or my.ini permissions
    }
    return $null
}

function Find-MysqlInstances {
    param([int[]]$ProbePorts = @(3306, 3307, 3308))
    $instances = New-Object System.Collections.Generic.List[object]
    $seenPorts = @{}

    $services = @(Get-Service -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(MySQL|MariaDB)' })
    foreach ($svc in $services) {
        $port = Get-MysqlServicePort -ServiceName $svc.Name
        if ($port) { $seenPorts[$port] = $true }
        $instances.Add([pscustomobject]@{
            ServiceName = $svc.Name
            DisplayName = $svc.DisplayName
            Status      = [string]$svc.Status
            Port        = $port
            Source      = "WindowsService"
        })
    }

    # Probe standard MySQL TCP ports not already attributed to a service
    foreach ($p in ($ProbePorts | Select-Object -Unique)) {
        if ($seenPorts.ContainsKey($p)) { continue }
        $tcp = Test-TcpPortOpen -Port $p -TimeoutMs 500
        if ($tcp.Open) {
            $instances.Add([pscustomobject]@{
                ServiceName = $null
                DisplayName = "TCP Listener on 127.0.0.1:$p"
                Status      = "Running"
                Port        = $p
                Source      = "TcpProbe"
            })
        }
    }

    return @($instances.ToArray())
}

function Parse-JdbcMySqlUrl {
    param([Parameter(Mandatory = $true)][string]$Url)
    if ($Url -match '^jdbc:mysql://([^:/?]+)(?::(\d+))?/([^?]+)') {
        $portVal = if ($Matches[2]) { [int]$Matches[2] } else { 3306 }
        return @{ Host = $Matches[1]; Port = $portVal; Database = $Matches[3] }
    }
    return @{ Host = "127.0.0.1"; Port = $Script:DefaultMysqlPort; Database = "healthnavigator_db" }
}

function Test-MysqlAuth {
    param(
        [Parameter(Mandatory = $true)][string]$DbUrl,
        [Parameter(Mandatory = $true)][string]$DbUsername,
        [Parameter(Mandatory = $true)][string]$PlainPassword
    )
    $mysqlExe = Resolve-MysqlExe
    if (-not $mysqlExe) {
        return @{ Skipped = $true; Success = $false; DatabaseVisible = $false; Lines = @(); Message = "mysql.exe not found; skipped CLI preflight test." }
    }

    $parsed = Parse-JdbcMySqlUrl -Url $DbUrl
    $oldMysqlPwd = $env:MYSQL_PWD
    $prevEap = $ErrorActionPreference
    try {
        $ErrorActionPreference = "Continue"
        $env:MYSQL_PWD = $PlainPassword
        $sql = "SELECT CONCAT('OK user=', CURRENT_USER(), ' port=', @@port, ' ver=', @@version); SHOW DATABASES LIKE '$($parsed.Database)';"
        $rawOut = & $mysqlExe -h $parsed.Host -P $parsed.Port --protocol=tcp -u $DbUsername -N -B -e $sql 2>&1
        $code = $LASTEXITCODE
        $cleanLines = @($rawOut | ForEach-Object { "$_" } | Where-Object { $_ -notmatch "Using a password on the command line" -and $_.Trim() -ne "" })
        $dbVisible = [bool]($cleanLines | Where-Object { $_ -eq $parsed.Database })
        return @{
            Skipped         = $false
            Success         = ($code -eq 0)
            DatabaseVisible = $dbVisible
            Lines           = $cleanLines
            Message         = ($cleanLines -join "`n")
        }
    } finally {
        $ErrorActionPreference = $prevEap
        if ($null -ne $oldMysqlPwd) {
            $env:MYSQL_PWD = $oldMysqlPwd
        } else {
            Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
        }
    }
}

function Warn-SpringDatasourceOverrides {
    foreach ($name in @("SPRING_DATASOURCE_URL", "SPRING_DATASOURCE_USERNAME", "SPRING_DATASOURCE_PASSWORD")) {
        foreach ($scope in @("Process", "User", "Machine")) {
            if ([Environment]::GetEnvironmentVariable($name, $scope)) {
                Write-Warning "Detected $name [$scope]. It may override DB_URL/DB_USERNAME/DB_PASSWORD."
            }
        }
    }
}

function Test-TcpPortOpen {
    param(
        [Parameter(Mandatory = $true)][int]$Port,
        [int]$TimeoutMs = 800
    )
    $ipv4Open = $false
    $ipv6Open = $false

    foreach ($addr in @("127.0.0.1", "::1")) {
        $family = if ($addr -eq "::1") {
            [System.Net.Sockets.AddressFamily]::InterNetworkV6
        } else {
            [System.Net.Sockets.AddressFamily]::InterNetwork
        }
        $client = $null
        try {
            $client = New-Object System.Net.Sockets.TcpClient($family)
            $async = $client.BeginConnect($addr, $Port, $null, $null)
            if ($async.AsyncWaitHandle.WaitOne($TimeoutMs, $false)) {
                $client.EndConnect($async)
                if ($addr -eq "::1") { $ipv6Open = $true } else { $ipv4Open = $true }
            }
        } catch {
            # Port closed or address family unavailable
        } finally {
            if ($client) {
                $client.Close()
                $client.Dispose()
            }
        }
    }

    return [pscustomobject]@{
        Open = ($ipv4Open -or $ipv6Open)
        IPv4 = $ipv4Open
        IPv6 = $ipv6Open
    }
}

function Get-PortStatus {
    param([Parameter(Mandatory = $true)][int]$Port)
    $listenersByPid = @{}
    $diagnostics = @()
    $method = "None"

    try {
        $conns = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop)
        if ($conns.Count -gt 0) {
            $method = "Get-NetTCPConnection"
            foreach ($c in $conns) {
                $ownerPid = [int]$c.OwningProcess
                $addr = [string]$c.LocalAddress
                if (-not $listenersByPid.ContainsKey($ownerPid)) {
                    $proc = Get-Process -Id $ownerPid -ErrorAction SilentlyContinue
                    $listenersByPid[$ownerPid] = [pscustomobject]@{
                        Pid       = $ownerPid
                        Name      = if ($proc) { $proc.ProcessName } else { "unknown" }
                        Addresses = @($addr)
                        Source    = "Get-NetTCPConnection"
                    }
                } elseif ($listenersByPid[$ownerPid].Addresses -notcontains $addr) {
                    $listenersByPid[$ownerPid].Addresses += $addr
                }
            }
        }
    } catch {
        $diagnostics += "Get-NetTCPConnection failed: $($_.Exception.Message)"
    }

    if ($listenersByPid.Count -eq 0) {
        $prevEap = $ErrorActionPreference
        try {
            $ErrorActionPreference = "Continue"
            $lines = @(netstat.exe -ano 2>&1)
            if ($LASTEXITCODE -ne 0) {
                $diagnostics += "netstat.exe exited with code $LASTEXITCODE."
            } else {
                $pattern = "^\s*TCP\s+(\S+):$Port\s+\S+\s+LISTENING\s+(\d+)\s*$"
                foreach ($line in $lines) {
                    $text = "$line"
                    if ($text -match $pattern) {
                        $addr = $Matches[1]
                        $ownerPid = [int]$Matches[2]
                        $method = "netstat"
                        if (-not $listenersByPid.ContainsKey($ownerPid)) {
                            $proc = Get-Process -Id $ownerPid -ErrorAction SilentlyContinue
                            $listenersByPid[$ownerPid] = [pscustomobject]@{
                                Pid       = $ownerPid
                                Name      = if ($proc) { $proc.ProcessName } else { "unknown" }
                                Addresses = @($addr)
                                Source    = "netstat"
                            }
                        } elseif ($listenersByPid[$ownerPid].Addresses -notcontains $addr) {
                            $listenersByPid[$ownerPid].Addresses += $addr
                        }
                    }
                }
            }
        } catch {
            $diagnostics += "netstat.exe fallback failed: $($_.Exception.Message)"
        } finally {
            $ErrorActionPreference = $prevEap
        }
    }

    $tcp = Test-TcpPortOpen -Port $Port
    if ($listenersByPid.Count -eq 0 -and $tcp.Open) {
        $method = "TcpClient"
    }

    $listeners = @($listenersByPid.Values)
    return [pscustomobject]@{
        Port        = $Port
        Listening   = ($listeners.Count -gt 0 -or $tcp.Open)
        Listeners   = $listeners
        TcpOpen     = $tcp.Open
        IPv4Open    = $tcp.IPv4
        IPv6Open    = $tcp.IPv6
        Method      = $method
        Diagnostics = $diagnostics
    }
}

function Get-PortListeners {
    param([Parameter(Mandatory = $true)][int]$Port)
    $status = Get-PortStatus -Port $Port
    return @($status.Listeners)
}

function Test-IsHealthNavigatorProcess {
    param($Win32Proc)
    if (-not $Win32Proc) { return $false }
    $name = [string]$Win32Proc.Name
    $cmdLine = [string]$Win32Proc.CommandLine
    if ($name -notmatch '^(java|javaw)(\.exe)?$') { return $false }
    if ([string]::IsNullOrWhiteSpace($cmdLine)) { return $false }
    if ($cmdLine -like "*$Script:JarName*") { return $true }
    if ($cmdLine -like "*healthnavigator-backend*") { return $true }
    if ($cmdLine -like "*com.healthnavigator.HealthNavigatorApplication*") { return $true }
    return $false
}

function Get-ProcessMetadata {
    if (-not (Test-Path -LiteralPath $Script:MetaFile)) {
        return $null
    }
    try {
        return (Get-Content -LiteralPath $Script:MetaFile -Raw -ErrorAction Stop | ConvertFrom-Json)
    } catch {
        return $null
    }
}

function Get-Win32ProcessList {
    param(
        [int]$ProcessId = 0,
        [string]$CustomFilter = $null
    )
    $diagnostics = @()
    $filter = if ($ProcessId -gt 0) {
        "ProcessId = $ProcessId"
    } elseif ($CustomFilter) {
        $CustomFilter
    } else {
        "Name = 'java.exe' OR Name = 'javaw.exe'"
    }

    try {
        $items = @(Get-CimInstance Win32_Process -Filter $filter -ErrorAction Stop)
        return [pscustomobject]@{ Items = $items; Source = "CIM"; Diagnostics = $diagnostics }
    } catch {
        $diagnostics += "Get-CimInstance failed: $($_.Exception.Message)"
    }

    try {
        $items = @(Get-WmiObject Win32_Process -Filter $filter -ErrorAction Stop)
        return [pscustomobject]@{ Items = $items; Source = "WMI"; Diagnostics = $diagnostics }
    } catch {
        $diagnostics += "Get-WmiObject failed: $($_.Exception.Message)"
    }

    return [pscustomobject]@{ Items = @(); Source = "Unavailable"; Diagnostics = $diagnostics }
}

function Test-ProcessStartTimeMatch {
    param(
        [Parameter(Mandatory = $true)]$Process,
        $Meta
    )
    if (-not $Meta) { return $false }
    $expectedRaw = if ($Meta.processStartTimeUtc) { [string]$Meta.processStartTimeUtc } elseif ($Meta.startedAt) { [string]$Meta.startedAt } else { $null }
    if (-not $expectedRaw) { return $false }
    try {
        $expectedUtc = [DateTimeOffset]::Parse($expectedRaw).UtcDateTime
        $actualUtc = $Process.StartTime.ToUniversalTime()
        $diffSeconds = [Math]::Abs(($actualUtc - $expectedUtc).TotalSeconds)
        return ($diffSeconds -le 15)
    } catch {
        return $false
    }
}

function Get-HealthNavigatorProcessReport {
    $matched = @{}
    $diagnostics = @()
    $meta = Get-ProcessMetadata

    if (Test-Path -LiteralPath $Script:PidFile) {
        $rawPid = Get-Content -LiteralPath $Script:PidFile -Raw -ErrorAction SilentlyContinue
        $pidInt = 0
        if ($rawPid -and [int]::TryParse($rawPid.Trim(), [ref]$pidInt) -and $pidInt -gt 0) {
            $gp = Get-Process -Id $pidInt -ErrorAction SilentlyContinue
            if ($gp) {
                $wmiRes = Get-Win32ProcessList -ProcessId $pidInt
                $diagnostics += $wmiRes.Diagnostics
                $win32 = $wmiRes.Items | Select-Object -First 1

                if ($win32 -and -not [string]::IsNullOrWhiteSpace([string]$win32.CommandLine)) {
                    if (Test-IsHealthNavigatorProcess -Win32Proc $win32) {
                        $matched[$pidInt] = [pscustomobject]@{
                            ProcessId    = $pidInt
                            Name         = [string]$win32.Name
                            CommandLine  = [string]$win32.CommandLine
                            Verification = "VERIFIED_CMDLINE"
                            Reason       = "Matched via $($wmiRes.Source) command line"
                        }
                    } else {
                        $diagnostics += "PID $pidInt exists ($($gp.ProcessName)), but its command line does not belong to HealthNavigator (possible recycled PID)."
                    }
                } elseif ($gp.ProcessName -match '^(java|javaw)$') {
                    if (Test-ProcessStartTimeMatch -Process $gp -Meta $meta) {
                        $matched[$pidInt] = [pscustomobject]@{
                            ProcessId    = $pidInt
                            Name         = "$($gp.ProcessName).exe"
                            CommandLine  = ""
                            Verification = "VERIFIED_PIDFILE_STARTTIME"
                            Reason       = "Matched PID file, Java process name, and start time (command-line inspection unavailable)"
                        }
                    } else {
                        $diagnostics += "PID $pidInt is a running Java process, but command-line and start-time could not verify ownership."
                    }
                } else {
                    $diagnostics += "Recorded PID $pidInt is not a Java process ($($gp.ProcessName))."
                }
            } else {
                $diagnostics += "Recorded PID $pidInt is not currently running (stale PID file)."
            }
        }
    }

    $scan = Get-Win32ProcessList
    $diagnostics += $scan.Diagnostics
    foreach ($p in $scan.Items) {
        if (Test-IsHealthNavigatorProcess -Win32Proc $p) {
            $foundPid = [int]$p.ProcessId
            if (-not $matched.ContainsKey($foundPid)) {
                $matched[$foundPid] = [pscustomobject]@{
                    ProcessId    = $foundPid
                    Name         = [string]$p.Name
                    CommandLine  = [string]$p.CommandLine
                    Verification = "VERIFIED_CMDLINE"
                    Reason       = "Matched via $($scan.Source) command-line scan"
                }
            }
        }
    }

    return [pscustomobject]@{
        Processes   = @($matched.Values)
        Diagnostics = @($diagnostics | Select-Object -Unique)
    }
}

function Get-HealthNavigatorProcesses {
    $report = Get-HealthNavigatorProcessReport
    return @($report.Processes)
}

function Clear-RuntimeFiles {
    Remove-Item -LiteralPath $Script:PidFile -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $Script:MetaFile -Force -ErrorAction SilentlyContinue
}

function Test-HealthEndpoint {
    param([int]$Port = $Script:DefaultBackendPort)
    $lastError = $null
    foreach ($targetHost in @("127.0.0.1", "[::1]")) {
        $uri = "http://${targetHost}:$Port/actuator/health"
        try {
            $res = Invoke-RestMethod -Uri $uri -TimeoutSec 4 -ErrorAction Stop
            $status = if ($res -and $res.status) { [string]$res.status } else { "UNKNOWN" }
            return @{ Reachable = $true; Status = $status; Response = $res; Uri = $uri }
        } catch {
            $lastError = $_.Exception.Message
        }
    }
    return @{ Reachable = $false; Status = "DOWN"; Error = $lastError; Uri = "http://127.0.0.1:$Port/actuator/health" }
}

function Test-JarNeedsBuild {
    if (-not (Test-Path -LiteralPath $Script:JarFile)) {
        return $true
    }
    $jarTime = (Get-Item -LiteralPath $Script:JarFile).LastWriteTimeUtc
    $pomItem = Get-Item -LiteralPath (Join-Path $Script:BackendDir "pom.xml")
    if ($pomItem.LastWriteTimeUtc -gt $jarTime) {
        return $true
    }
    $srcDir = Join-Path $Script:BackendDir "src"
    $newer = Get-ChildItem -LiteralPath $srcDir -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object { $_.LastWriteTimeUtc -gt $jarTime -and $_.Name -notlike "*.bak" } |
        Select-Object -First 1
    return ($null -ne $newer)
}

function Show-LogTail {
    param([int]$Lines = 35)
    if (Test-Path -LiteralPath $Script:StderrLog) {
        $errLines = @(Get-Content -LiteralPath $Script:StderrLog -Tail $Lines -ErrorAction SilentlyContinue)
        if ($errLines.Count -gt 0) {
            Write-Host "`n--- Last $Lines lines of stderr ($Script:StderrLog) ---" -ForegroundColor Yellow
            $errLines | ForEach-Object { Write-Host $_ -ForegroundColor Red }
        }
    }
    if (Test-Path -LiteralPath $Script:StdoutLog) {
        $outLines = @(Get-Content -LiteralPath $Script:StdoutLog -Tail $Lines -ErrorAction SilentlyContinue)
        if ($outLines.Count -gt 0) {
            Write-Host "`n--- Last $Lines lines of stdout ($Script:StdoutLog) ---" -ForegroundColor Yellow
            $outLines | ForEach-Object { Write-Host $_ }
        }
    }
}
