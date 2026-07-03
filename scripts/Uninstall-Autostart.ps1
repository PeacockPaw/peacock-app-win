<#
.SYNOPSIS
  Removes the autostart shortcut installed by Install-Autostart.ps1.

.EXAMPLE
  .\scripts\Uninstall-Autostart.ps1
#>
$startupFolder = [Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startupFolder 'Peacock Cockpit.lnk'

if (Test-Path $shortcutPath) {
  Remove-Item $shortcutPath -Force
  Write-Host "Removed: $shortcutPath"
  Write-Host 'Peacock Cockpit will no longer launch automatically at logon.'
} else {
  Write-Host "No autostart shortcut found at $shortcutPath - nothing to remove."
}
