<#
.SYNOPSIS
  Registers Peacock Cockpit to launch automatically (in kiosk mode) the next
  time the current Windows user logs in - this is the "startup of the
  system" step for a dedicated kiosk PC in the car.

.DESCRIPTION
  Creates a shortcut in the current user's Startup folder that runs
  scripts\Start-Kiosk.ps1 hidden (no console window, no PowerShell prompt).
  This only affects the user account it's run as - for a dedicated kiosk
  machine, create/use a separate Windows user for this and set that user to
  auto sign-in via netplwiz (Windows' "Sign-in options" panel). This script
  intentionally does NOT touch Windows sign-in/auto-logon settings itself -
  storing a plaintext auto-logon password is a deliberate, separate decision
  for whoever sets up that machine, not something to script silently.

  Run scripts\Uninstall-Autostart.ps1 to remove what this script installs.

.EXAMPLE
  .\scripts\Install-Autostart.ps1
#>
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$kioskScript = Join-Path $repoRoot 'scripts\Start-Kiosk.ps1'

if (-not (Test-Path $kioskScript)) {
  throw "Could not find $kioskScript - run this script from inside the project's scripts folder."
}

$startupFolder = [Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startupFolder 'Peacock Cockpit.lnk'

$wshell = New-Object -ComObject WScript.Shell
$shortcut = $wshell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
$shortcut.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$kioskScript`""
$shortcut.WorkingDirectory = $repoRoot
$shortcut.WindowStyle = 7  # minimized, in addition to -WindowStyle Hidden above
$shortcut.Description = 'Launches Peacock Cockpit in kiosk mode at logon'
$shortcut.Save()

Write-Host "Installed: $shortcutPath"
Write-Host ''
Write-Host 'Peacock Cockpit will now launch automatically the next time this Windows user logs in.'
Write-Host 'To test it right now without logging out, double-click that shortcut, or run run-kiosk.bat.'
Write-Host 'To remove this later, run scripts\Uninstall-Autostart.ps1.'
Write-Host ''
Write-Host 'For a dedicated kiosk PC, also set this user to sign in automatically at boot'
Write-Host '(Windows Settings > Accounts > Sign-in options, or run "netplwiz") - that step'
Write-Host 'is deliberately not automated here since it involves storing sign-in credentials.'
