@echo off
rem Easy way to run Peacock Cockpit for everyday use/development: starts the
rem Vite dev server and opens it in your default browser in a normal window
rem (not fullscreen kiosk mode - see run-kiosk.bat for that).
rem Note: the Media screen's YouTube panel shows the search/paste-a-URL
rem fallback here, not the fully embedded YouTube page - that needs the
rem Electron shell (run-kiosk.bat or "npm run electron:dev"), since a plain
rem browser tab can't embed youtube.com the way Electron's <webview> can.
rem Press Ctrl+C in this window to stop the server.
cd /d "%~dp0"
echo Starting Peacock Cockpit (dev server)...
call npm run dev -- --open
