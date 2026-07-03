<#
.SYNOPSIS
  Runs Peacock Cockpit as the real desktop kiosk app (Electron) - this is
  "how it actually runs in the car," including the fully embedded YouTube
  panel that only works inside the Electron shell (see
  docs/DISPLAY_LAYOUTS.md for why).

.DESCRIPTION
  Builds the app if there's no existing build, then launches the Electron
  app fullscreen. If it's ever closed or crashes, it's relaunched
  automatically after a short delay - a car's display shouldn't stay black
  because the app process died. Press Ctrl+C in this window to stop the
  loop.

  Pass -Dev to run against the Vite dev server instead (hot-reloading,
  windowed rather than fullscreen, useful for testing changes quickly).

  Rebuilds from source EVERY time by default — this project is under
  active development, and reusing a stale dist/dist-electron build after
  a code change is exactly how you end up looking at old behavior and
  thinking a fix didn't apply. Pass -NoRebuild to skip this and launch
  whatever's already built, once things have settled down.

.PARAMETER Dev
  Run via `npm run electron:dev` (Vite dev server + Electron, hot-reloading, windowed) instead of a production build.

.PARAMETER NoRebuild
  Skip rebuilding and launch the existing dist/dist-electron build as-is, even if it's stale.

.PARAMETER NoRestart
  Launch once and exit when the app closes, instead of looping.

.EXAMPLE
  .\scripts\Start-Kiosk.ps1
  Always rebuilds first, then runs the production kiosk app with auto-restart.

.EXAMPLE
  .\scripts\Start-Kiosk.ps1 -Dev -NoRestart
  Quick one-shot run against the dev server, for testing changes.
#>
param(
  [switch]$Dev,
  [switch]$NoRebuild,
  [switch]$NoRestart
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

if ($Dev) {
  Write-Host 'Starting Peacock Cockpit in Electron dev mode (hot-reloading, windowed)...'
  npm run electron:dev
  exit $LASTEXITCODE
}

$electronExe = Join-Path $repoRoot 'node_modules\electron\dist\electron.exe'
if (-not (Test-Path $electronExe)) {
  throw "Electron isn't installed - run 'npm install' first."
}

if (-not $NoRebuild) {
  Write-Host 'Building the app (npm run build:electron)...'
  npm run build:electron
  if ($LASTEXITCODE -ne 0) { throw 'Build failed - see output above. Fix the error and re-run this script.' }
} else {
  $mainEntry = Join-Path $repoRoot 'dist-electron\main.js'
  $rendererEntry = Join-Path $repoRoot 'dist\index.html'
  if (-not (Test-Path $mainEntry) -or -not (Test-Path $rendererEntry)) {
    throw "No existing build found and -NoRebuild was passed. Run without -NoRebuild, or run 'npm run build:electron' first."
  }
}

do {
  Write-Host 'Launching Peacock Cockpit...'
  $proc = Start-Process -FilePath $electronExe -ArgumentList '.' -WorkingDirectory $repoRoot -PassThru
  Wait-Process -Id $proc.Id
  Write-Host 'App closed.'
  if (-not $NoRestart) { Start-Sleep -Seconds 2 }
} while (-not $NoRestart)
