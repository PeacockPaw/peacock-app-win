@echo off
rem Runs Peacock Cockpit the way it will actually run in the car: builds
rem (if needed) and launches the real desktop app (Electron) fullscreen,
rem with the fully embedded YouTube panel, auto-relaunching if it's ever
rem closed or crashes. Press Ctrl+C in this window to stop everything.
rem
rem This is also exactly what scripts\Install-Autostart.ps1 registers to run
rem automatically at Windows logon, so testing it here is a preview of that.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Start-Kiosk.ps1"
