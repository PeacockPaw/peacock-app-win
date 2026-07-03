// Loaded via `createRequire` rather than `import ... from 'electron'` — see the comment in main.ts for why.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { contextBridge, ipcRenderer } = require('electron') as typeof import('electron');

/**
 * Bridges a handful of things from Electron into the renderer:
 *  - `isElectron`: lets `MediaScreen.tsx` choose between the real embedded
 *    `<webview>` (`YouTubeEmbed`) and the plain-browser fallback
 *    (`YouTubePlayer`).
 *  - `openExternalAuth`: lets `spotifyAuth.ts`/`youtubeAuth.ts` run OAuth
 *    logins through the real system browser instead of an Electron-owned
 *    popup — see `main.ts`'s `open-external-auth` handler for what this
 *    actually does.
 *  - `wifiScan`/`wifiConnect`/`wifiDisconnect`: real Windows WiFi control
 *    via `netsh wlan`, run from the main process — see `main.ts` and
 *    `src/network/windowsWifiProvider.ts`.
 * `contextIsolation` stays on and `nodeIntegration` stays off throughout,
 * so the renderer gets no broader Node/Electron access than these specific
 * capabilities.
 */
contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  openExternalAuth: (authUrl: string, port: number, path: string) =>
    ipcRenderer.invoke('open-external-auth', { authUrl, port, path }),
  wifiScan: () => ipcRenderer.invoke('wifi-scan'),
  wifiConnect: (ssid: string, password?: string) => ipcRenderer.invoke('wifi-connect', { ssid, password }),
  wifiDisconnect: () => ipcRenderer.invoke('wifi-disconnect'),
});
