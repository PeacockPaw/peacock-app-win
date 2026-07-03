import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron/simple'

// Only wired in for `npm run electron:dev` / `npm run electron:build` (see package.json) —
// `npm run dev` / `npm run build` (used by run-app.bat and the plain-browser workflow) stay
// exactly as before, so day-to-day UI work doesn't require Electron at all. See
// docs/DISPLAY_LAYOUTS.md for why the Electron shell exists (real embedded YouTube via
// <webview>, which a plain browser iframe can't do).
// Electron's special resolution of `require('electron')` (which returns the real API
// object, not just the path to the electron binary) is only reliably hooked for genuine
// CommonJS `require()` calls. Under native ESM `import`, it can silently resolve to the
// plain path string instead, so `app`/`BrowserWindow` end up undefined at runtime with
// no build-time error. electron/main.ts and electron/preload.ts route their `electron`
// import through `createRequire` specifically to get real CJS `require()` semantics
// regardless of the file's own module format — see the comment there.
const electronPlugins = process.env.ELECTRON
  ? [
      electron({
        main: { entry: 'electron/main.ts' },
        preload: { input: 'electron/preload.ts' },
      }),
    ]
  : []

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), ...electronPlugins],
  server: {
    host: true,
    port: 5173,
  },
})
