// Loaded via `createRequire` rather than `import ... from 'electron'` — Electron's
// special module-resolution hook (which makes `require('electron')` return the real
// `{ app, BrowserWindow, ... }` API instead of just the path to the electron binary)
// is only reliably wired up for genuine CommonJS `require()`. A plain ESM `import`
// (which this file would otherwise use, since package.json has "type": "module") can
// silently resolve to the path string instead, leaving `app`/`BrowserWindow` undefined
// at runtime with no build-time error. `createRequire` sidesteps that entirely.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron') as typeof import('electron');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Production loads over a real `http://localhost` origin from a tiny
 * built-in static server, NOT `win.loadFile('dist/index.html')` (a plain
 * `file://` load). This matters specifically for OAuth: Google's
 * "Authorized JavaScript origins" and Spotify's Redirect URIs both require
 * a real `http(s)://` origin — `file://` isn't accepted, so the
 * Connect Spotify/YouTube buttons (which run in this main renderer, not
 * the YouTube <webview>) would silently be unable to complete their login
 * popups in a packaged build otherwise. This port must be registered
 * alongside the existing `http://localhost:5173` (dev) entries — see
 * README.md's Spotify/YouTube setup section.
 */
const PROD_SERVER_PORT = 5174;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/** Minimal static file server for `dist/` — no new dependency, just Node's built-in `http`/`fs`. */
function serveDist(distDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      void (async () => {
        const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]!);
        let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
        let ext = path.extname(filePath);
        try {
          const body = await readFile(filePath);
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
          res.end(body);
        } catch {
          // HashRouter means every real navigation stays on index.html anyway; this only
          // covers a genuinely unknown path (e.g. a stray request), falling back safely.
          try {
            filePath = path.join(distDir, 'index.html');
            ext = '.html';
            const body = await readFile(filePath);
            res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] });
            res.end(body);
          } catch (err) {
            res.writeHead(500);
            res.end('Internal error');
            console.error(err);
          }
        }
      })();
    });
    server.on('error', reject);
    server.listen(PROD_SERVER_PORT, '127.0.0.1', () => resolve());
  });
}

const LOOPBACK_TIMEOUT_MS = 5 * 60 * 1000;

/**
 * The RFC 8252 pattern for OAuth in native/desktop apps: open the real
 * system browser (`shell.openExternal`) rather than an app-controlled
 * window, and receive the redirect over a one-shot local HTTP server
 * instead of a popup + `postMessage`. This is what lets Spotify/Google
 * logins complete from an actual browser — sidestepping both the
 * `X-Frame-Options`-style restrictions an embedded webview can hit and
 * Google's separate "embedded browser" sign-in detection (see
 * `YouTubeEmbed.tsx`'s user-agent override for the *other* place that
 * detection shows up, on the fully embedded `<webview>` browsing panel —
 * this loopback flow avoids needing that kind of workaround at all, since
 * there's no embedded browser involved).
 *
 * Renderer-side callers: `spotifyAuth.ts`, `youtubeAuth.ts`, via
 * `window.electronAPI.openExternalAuth()` (see preload.ts).
 */
function runLoopbackAuth(authUrl: string, port: number, expectedPath: string): Promise<Record<string, string>> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', `http://localhost:${port}`);
      if (url.pathname !== expectedPath) {
        res.writeHead(404);
        res.end();
        return;
      }
      const params: Record<string, string> = {};
      url.searchParams.forEach((value, key) => {
        params[key] = value;
      });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(
        '<!doctype html><html><body style="background:#050608;color:#9a9ea6;font-family:system-ui,sans-serif;display:flex;height:100vh;align-items:center;justify-content:center;margin:0"><p>Signed in — you can close this tab and return to Peacock Cockpit.</p></body></html>',
      );
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      server.close();
      if (params.error) reject(new Error(params.error_description || params.error));
      else resolve(params);
    });

    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      server.close();
      reject(new Error('Login timed out'));
    }, LOOPBACK_TIMEOUT_MS);

    server.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(err);
    });

    server.listen(port, '127.0.0.1', () => {
      shell.openExternal(authUrl);
    });
  });
}

ipcMain.handle(
  'open-external-auth',
  (_event, { authUrl, port, path: callbackPath }: { authUrl: string; port: number; path: string }) =>
    runLoopbackAuth(authUrl, port, callbackPath),
);

const execFileAsync = promisify(execFile);

interface WifiNetworkResult {
  ssid: string;
  signalPercent: number;
  security: 'open' | 'secured';
  connected: boolean;
  known: boolean;
}

/**
 * WiFi scan/connect via Windows' `netsh wlan` CLI, run from the main
 * process — the only place in this app with OS-level access. There's no
 * official Node/Electron WiFi API on Windows; `netsh` is the practical,
 * dependency-free option (no native module to compile for an Electron
 * target). Its text output is locale-dependent (this parsing assumes
 * English Windows, same assumption the rest of this kiosk build makes);
 * a non-English Windows install would need different regexes here.
 *
 * `execFile` (never `exec`) throughout — arguments are passed as an array,
 * never interpolated into a shell string, so an SSID/password containing
 * shell metacharacters can't break out into command injection.
 */
async function scanWifiNetworks(): Promise<WifiNetworkResult[]> {
  const [networksOut, profilesOut, interfacesOut] = await Promise.all([
    execFileAsync('netsh', ['wlan', 'show', 'networks', 'mode=bssid']).then((r) => r.stdout),
    execFileAsync('netsh', ['wlan', 'show', 'profiles']).then((r) => r.stdout).catch(() => ''),
    execFileAsync('netsh', ['wlan', 'show', 'interfaces']).then((r) => r.stdout).catch(() => ''),
  ]);

  const knownProfiles = new Set(
    [...profilesOut.matchAll(/All User Profile\s*:\s*(.+)\r?$/gm)].map((m) => m[1]!.trim()),
  );
  const connectedSsidMatch = interfacesOut.match(/^\s*SSID\s*:\s*(.+)\r?$/m);
  const connectedSsid = connectedSsidMatch?.[1]?.trim() ?? null;

  const networks = new Map<string, WifiNetworkResult>();
  const blocks = networksOut.split(/\r?\n(?=SSID \d+ :)/);
  for (const block of blocks) {
    const ssidMatch = block.match(/^SSID \d+ : (.*)\r?$/);
    if (!ssidMatch) continue;
    const ssid = ssidMatch[1]!.trim();
    if (!ssid) continue; // hidden network, nothing to connect to by name

    const authMatch = block.match(/Authentication\s*:\s*(.+)\r?$/m);
    const security: 'open' | 'secured' = authMatch && /open/i.test(authMatch[1]!) ? 'open' : 'secured';
    const signals = [...block.matchAll(/Signal\s*:\s*(\d+)%/g)].map((m) => Number(m[1]));
    const signalPercent = signals.length > 0 ? Math.max(...signals) : 0;

    const existing = networks.get(ssid);
    if (!existing || signalPercent > existing.signalPercent) {
      networks.set(ssid, {
        ssid,
        signalPercent,
        security,
        connected: ssid === connectedSsid,
        known: knownProfiles.has(ssid),
      });
    }
  }

  return [...networks.values()].sort((a, b) => b.signalPercent - a.signalPercent);
}

const XML_ESCAPES: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' };

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => XML_ESCAPES[c]!);
}

function buildWlanProfileXml(ssid: string, password: string | undefined): string {
  const nameEscaped = escapeXml(ssid);
  const hex = Buffer.from(ssid, 'utf8').toString('hex').toUpperCase();
  const security = password
    ? `<authEncryption><authentication>WPA2PSK</authentication><encryption>AES</encryption><useOneX>false</useOneX></authEncryption><sharedKey><keyType>passPhrase</keyType><protected>false</protected><keyMaterial>${escapeXml(password)}</keyMaterial></sharedKey>`
    : `<authEncryption><authentication>open</authentication><encryption>none</encryption><useOneX>false</useOneX></authEncryption>`;

  return `<?xml version="1.0"?>
<WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1">
  <name>${nameEscaped}</name>
  <SSIDConfig><SSID><hex>${hex}</hex><name>${nameEscaped}</name></SSID></SSIDConfig>
  <connectionType>ESS</connectionType>
  <connectionMode>manual</connectionMode>
  <MSM><security>${security}</security></MSM>
</WLANProfile>`;
}

async function connectWifi(ssid: string, password: string | undefined): Promise<void> {
  const profilePath = path.join(os.tmpdir(), `peacock-wifi-${Date.now()}.xml`);
  try {
    await writeFile(profilePath, buildWlanProfileXml(ssid, password), 'utf8');
    await execFileAsync('netsh', ['wlan', 'add', 'profile', `filename=${profilePath}`, 'user=current']);
    await execFileAsync('netsh', ['wlan', 'connect', `name=${ssid}`, `ssid=${ssid}`]);
  } finally {
    // Best-effort cleanup — the profile file briefly holds the plaintext password.
    await unlink(profilePath).catch(() => {});
  }
}

ipcMain.handle('wifi-scan', () => scanWifiNetworks());
ipcMain.handle('wifi-connect', (_event, { ssid, password }: { ssid: string; password?: string }) =>
  connectWifi(ssid, password),
);
ipcMain.handle('wifi-disconnect', () => execFileAsync('netsh', ['wlan', 'disconnect']).then(() => undefined));

/**
 * Desktop shell for Peacock Cockpit. Exists specifically so the Media
 * screen can host a real, fully-embedded YouTube (via <webview> in
 * YouTubeEmbed.tsx) — YouTube's own servers refuse to be framed by a plain
 * HTML <iframe> on any other origin (X-Frame-Options: SAMEORIGIN, verified
 * with curl), which a standard browser tab cannot get around. An Electron
 * <webview> is not a same-tree HTML frame the way an iframe is — it's a
 * separate embedded browsing context — so it isn't subject to that framing
 * restriction, which is the whole reason this app needs to run inside
 * Electron rather than a plain browser tab for this one feature.
 *
 * Everything else about the app (the React UI, mock telemetry, all other
 * screens) works identically whether it's loaded in Electron or a regular
 * browser — `npm run dev`/`run-app.bat` (plain browser) still work
 * unchanged for day-to-day UI work; only the YouTube panel behaves
 * differently (see `src/lib/electron.ts`'s `isElectron()` and
 * `MediaScreen.tsx`).
 */

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);

// No menu bar at all, in dev or production — `autoHideMenuBar` alone only hides it until
// Alt is pressed (and on some Windows setups it can still render); a kiosk shouldn't have
// a File/Edit/View/Window menu reachable at all.
Menu.setApplicationMenu(null);

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    // Electron's dedicated kiosk mode in production (fullscreen + no frame + blocks the
    // usual window-management shortcuts) — a plain `fullscreen: true` still leaves a
    // resizable/movable window under some window managers. Windowed in dev so it doesn't
    // take over the whole screen while iterating.
    kiosk: !isDev,
    autoHideMenuBar: true,
    backgroundColor: '#050608', // matches --pc-bg, avoids a white flash before the app paints
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      webviewTag: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL!);
  } else {
    win.loadURL(`http://localhost:${PROD_SERVER_PORT}`);
  }
}

app.whenReady().then(async () => {
  if (!isDev) {
    await serveDist(path.join(__dirname, '../dist'));
  }
  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
