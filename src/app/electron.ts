/**
 * True only when running inside the Electron desktop shell (see
 * `electron/preload.ts`), never in a plain browser tab. `MediaScreen` uses
 * this to choose between `YouTubeEmbed` (real embedded YouTube via
 * `<webview>`, Electron-only) and `YouTubePlayer` (the IFrame-API/search
 * fallback, which works anywhere) — see docs/DISPLAY_LAYOUTS.md for why
 * plain browsers can't host the former.
 */
export function isElectron(): boolean {
  return Boolean(window.electronAPI?.isElectron);
}
