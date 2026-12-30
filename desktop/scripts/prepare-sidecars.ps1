# Download Node + Surreal and stage sidecar trees for Tauri (Windows).
# Run from repo root:  powershell -File desktop/scripts/prepare-sidecars.ps1
param(
  [switch]$SkipNpm
)

$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
$SrcTauri = Join-Path $Root "desktop/src-tauri"
$BinDir = Join-Path $SrcTauri "binaries"
$ResDir = Join-Path $SrcTauri "resources"
$Triple = if ($env:POSR_TARGET_TRIPLE) { $env:POSR_TARGET_TRIPLE } else { "x86_64-pc-windows-msvc" }
$NodeVer = if ($env:POSR_NODE_VERSION) { $env:POSR_NODE_VERSION } else { "v20.19.5" }
$SurrealVer = if ($env:POSR_SURREAL_VERSION) { $env:POSR_SURREAL_VERSION } else { "v3.0.5" }

New-Item -ItemType Directory -Force -Path $BinDir, (Join-Path $ResDir "sidecars"), (Join-Path $ResDir "migrations") | Out-Null

$nodeDest = Join-Path $BinDir "posr-node-$Triple.exe"
$surrealDest = Join-Path $BinDir "posr-surreal-$Triple.exe"

$legacyNode = Join-Path $BinDir "node-$Triple.exe"
$legacySurreal = Join-Path $BinDir "surreal-$Triple.exe"
if (-not (Test-Path $nodeDest) -and (Test-Path $legacyNode)) {
  Move-Item $legacyNode $nodeDest
  Write-Host "Renamed $legacyNode -> $nodeDest"
}
if (-not (Test-Path $surrealDest) -and (Test-Path $legacySurreal)) {
  Move-Item $legacySurreal $surrealDest
  Write-Host "Renamed $legacySurreal -> $surrealDest"
}

if (-not (Test-Path $nodeDest)) {
  $tmp = Join-Path $env:TEMP ("posr-node-" + [guid]::NewGuid())
  New-Item -ItemType Directory -Path $tmp | Out-Null
  $url = "https://nodejs.org/dist/$NodeVer/node-$NodeVer-win-x64.zip"
  $zip = Join-Path $tmp "node.zip"
  Write-Host "Downloading $url"
  Invoke-WebRequest -Uri $url -OutFile $zip
  Expand-Archive -Path $zip -DestinationPath $tmp
  Copy-Item (Join-Path $tmp "node-$NodeVer-win-x64/node.exe") $nodeDest
  Remove-Item -Recurse -Force $tmp
}

if (-not (Test-Path $surrealDest)) {
  $url = "https://github.com/surrealdb/surrealdb/releases/download/$SurrealVer/surreal-$SurrealVer.windows-amd64.exe"
  Write-Host "Downloading $url"
  Invoke-WebRequest -Uri $url -OutFile $surrealDest
}

$services = @("gateway", "printing", "payments", "tracking-api", "api", "sync-service", "whatsapp")
foreach ($svc in $services) {
  $src = Join-Path $Root $svc
  $dest = Join-Path $ResDir "sidecars/$svc"
  if (-not (Test-Path $src)) { Write-Warning "missing $src"; continue }
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  robocopy $src $dest /MIR /XD node_modules .git coverage .wwebjs_auth .wwebjs_cache .puppeteer /XF .env .env.local /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
  if (-not $SkipNpm) {
    Push-Location $dest
    npm install --omit=dev --no-fund --no-audit
    if ($svc -eq "whatsapp") {
      $cache = Join-Path $dest ".puppeteer"
      Write-Host "Installing Puppeteer Chromium into $cache"
      $env:PUPPETEER_CACHE_DIR = $cache
      npx --yes puppeteer browsers install chrome
      Remove-Item Env:PUPPETEER_CACHE_DIR -ErrorAction SilentlyContinue
    }
    Pop-Location
  }
}

$migDir = Join-Path $ResDir "migrations"
$migScripts = Join-Path $migDir "scripts"
New-Item -ItemType Directory -Force -Path $migScripts | Out-Null
Copy-Item (Join-Path $Root "migrations/*.surql") $migDir -ErrorAction SilentlyContinue
Copy-Item (Join-Path $Root "migrations/scripts/*.cjs") $migScripts -ErrorAction SilentlyContinue
Copy-Item (Join-Path $Root "migrations/scripts/*.js") $migScripts -ErrorAction SilentlyContinue
Write-Host "Done (triple=$Triple)"
