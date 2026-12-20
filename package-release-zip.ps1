<#
.SYNOPSIS
  Creates a clean, portable, secret-free source distribution archive:
  HealthNavigator-AI-v1.0.0.zip
  Stages files in a temporary directory, never modifies or deletes the original project,
  scans staged text files for accidental secret patterns (prints filenames only),
  and verifies the final ZIP archive contains required files and zero sensitive paths.
#>
param(
    [string]$OutputPath = ""
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression.FileSystem

$ProjectRoot = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path (Split-Path -Parent $ProjectRoot) "HealthNavigator-AI-v1.0.0.zip"
}
$OutputFull = [System.IO.Path]::GetFullPath($OutputPath)
$StageRoot = Join-Path $env:TEMP ("HealthNavigator-AI-pkg-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
$StageProject = Join-Path $StageRoot "HealthNavigator-AI"

$ExcludedDirNames = @(
    "node_modules", "target", "dist", ".git", ".secrets", ".runtime",
    "logs", "uploads", ".vite", ".idea", ".vscode", "__pycache__"
)
$ExcludedFilePatterns = @(
    "*.dpapi", "*.pid", "*.bak", "*.log", "*.key", "*.pem",
    "*.class", "*.jar", "*.war", "*.zip", "*.iml", "Thumbs.db", ".DS_Store",
    "npm-debug.log*"
)

function Test-ShouldExcludeFile {
    param([Parameter(Mandatory = $true)][System.IO.FileInfo]$File)
    $name = $File.Name
    # Allow *.env.example templates while strictly blocking real .env files
    if ($name -ieq ".env.example") { return $false }
    if ($name -ieq ".env" -or $name -like ".env.*") { return $true }
    foreach ($pat in $ExcludedFilePatterns) {
        if ($name -like $pat) { return $true }
    }
    return $false
}

function Copy-CleanTree {
    param(
        [Parameter(Mandatory = $true)][string]$SourceDir,
        [Parameter(Mandatory = $true)][string]$DestDir
    )
    if (-not (Test-Path -LiteralPath $SourceDir)) { return }
    if (-not (Test-Path -LiteralPath $DestDir)) {
        New-Item -ItemType Directory -Path $DestDir -Force | Out-Null
    }
    foreach ($item in (Get-ChildItem -LiteralPath $SourceDir -Force)) {
        if ($item.PSIsContainer) {
            if ($ExcludedDirNames -contains $item.Name) { continue }
            Copy-CleanTree -SourceDir $item.FullName -DestDir (Join-Path $DestDir $item.Name)
        } else {
            if (Test-ShouldExcludeFile -File $item) { continue }
            Copy-Item -LiteralPath $item.FullName -Destination (Join-Path $DestDir $item.Name) -Force
        }
    }
}

Write-Host "=== Packaging Clean HealthNavigator AI Release Archive ===" -ForegroundColor Cyan
Write-Host "Source : $ProjectRoot"
Write-Host "Output : $OutputFull"

try {
    New-Item -ItemType Directory -Path $StageProject -Force | Out-Null

    # Copy top-level files explicitly (safe allowlist approach)
    $topFiles = @(
        ".gitignore", "README.md",
        "setup-project.ps1", "start-project.ps1", "stop-project.ps1",
        "restart-project.ps1", "status-project.ps1", "package-release-zip.ps1",
        "SETUP.bat", "START.bat", "STOP.bat", "RESTART.bat", "STATUS.bat"
    )
    foreach ($f in $topFiles) {
        $src = Join-Path $ProjectRoot $f
        if (Test-Path -LiteralPath $src) {
            Copy-Item -LiteralPath $src -Destination (Join-Path $StageProject $f) -Force
        }
    }

    # Copy clean source directories (recursively stripping excluded dirs & files)
    foreach ($dirName in @("backend", "frontend", "database", "docs", "tests")) {
        $srcDir = Join-Path $ProjectRoot $dirName
        if (Test-Path -LiteralPath $srcDir) {
            Copy-CleanTree -SourceDir $srcDir -DestDir (Join-Path $StageProject $dirName)
        }
    }

    # Secret pattern scan across staged text files (prints filenames ONLY, never matched values!)
    Write-Host "Scanning staged files for accidental secrets..." -ForegroundColor Cyan
    $textExts = @(".java", ".yml", ".yaml", ".properties", ".xml", ".js", ".jsx", ".json", ".md", ".ps1", ".bat", ".sql", ".html", ".css", ".txt", ".example")
    $secretHits = New-Object System.Collections.Generic.List[string]
    $secretPattern = '(gsk_[A-Za-z0-9]{15,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16})'

    foreach ($file in (Get-ChildItem -LiteralPath $StageProject -Recurse -File)) {
        if ($textExts -notcontains $file.Extension.ToLowerInvariant() -and $file.Name -notlike "*.example") { continue }
        try {
            $raw = [System.IO.File]::ReadAllText($file.FullName)
            if ($raw -match $secretPattern) {
                $rel = $file.FullName.Substring($StageProject.Length).TrimStart('\')
                $secretHits.Add($rel)
            }
        } catch {
            # skip binary/unreadable file
        }
    }
    if ($secretHits.Count -gt 0) {
        Write-Host "ABORTED: Potential secret pattern detected in staged file(s):" -ForegroundColor Red
        $secretHits | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
        throw "Packaging halted to prevent leaking secrets. Remove/rotate the flagged values and retry."
    }
    Write-Host "Secret scan  : PASS (0 matches)" -ForegroundColor Green

    # Ensure output parent exists & replace only target zip (never touches source project!)
    $outParent = Split-Path -Parent $OutputFull
    if (-not (Test-Path -LiteralPath $outParent)) {
        New-Item -ItemType Directory -Path $outParent -Force | Out-Null
    }
    if (Test-Path -LiteralPath $OutputFull) {
        Remove-Item -LiteralPath $OutputFull -Force
    }

    Write-Host "Compressing staged archive..." -ForegroundColor Cyan
    [System.IO.Compression.ZipFile]::CreateFromDirectory($StageProject, $OutputFull, [System.IO.Compression.CompressionLevel]::Optimal, $true)

    # Verify archive contents
    $zip = [System.IO.Compression.ZipFile]::OpenRead($OutputFull)
    try {
        $entries = @($zip.Entries | ForEach-Object { $_.FullName.Replace('\', '/') })
    } finally {
        $zip.Dispose()
    }

    $required = @(
        "HealthNavigator-AI/README.md",
        "HealthNavigator-AI/setup-project.ps1",
        "HealthNavigator-AI/start-project.ps1",
        "HealthNavigator-AI/backend/pom.xml",
        "HealthNavigator-AI/backend/.env.example",
        "HealthNavigator-AI/backend/src/main/resources/application.yml",
        "HealthNavigator-AI/frontend/package.json",
        "HealthNavigator-AI/frontend/package-lock.json",
        "HealthNavigator-AI/frontend/.env.example"
    )
    $missing = @($required | Where-Object { $entries -notcontains $_ })
    if ($missing.Count -gt 0) {
        Write-Host "WARNING: Expected entries missing from archive:" -ForegroundColor Yellow
        $missing | ForEach-Object { Write-Host "  - $_" -ForegroundColor Yellow }
    }

    $forbiddenHits = @($entries | Where-Object {
        $_ -match '(^|/)(node_modules|target|dist|\.git|\.secrets|\.runtime|logs|uploads|\.vite|\.idea|\.vscode)/' -or
        $_ -match '\.(dpapi|pid|bak|key|pem|jar|war)$' -or
        ($_ -match '(^|/)\.env(\.[^/]+)?$' -and $_ -notmatch '\.env\.example$')
    })
    if ($forbiddenHits.Count -gt 0) {
        Write-Host "ERROR: Forbidden sensitive/build entries found in ZIP:" -ForegroundColor Red
        $forbiddenHits | Select-Object -First 20 | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
        Remove-Item -LiteralPath $OutputFull -Force -ErrorAction SilentlyContinue
        throw "Archive verification failed and output zip was removed."
    }

    $sizeMB = [Math]::Round(((Get-Item -LiteralPath $OutputFull).Length / 1MB), 2)
    Write-Host "`nSUCCESS: Clean portable archive created!" -ForegroundColor Green
    Write-Host "  Archive : $OutputFull" -ForegroundColor Green
    Write-Host "  Size    : $sizeMB MB ($($entries.Count) entries)" -ForegroundColor Green
    Write-Host "  Check   : 0 forbidden/sensitive entries, 0 secret matches." -ForegroundColor Green
} finally {
    if (Test-Path -LiteralPath $StageRoot) {
        Remove-Item -LiteralPath $StageRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
}
