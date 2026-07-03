# Architecture

For what the project does and who it's for, start with
[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md). This document is the deeper
technical "why is the code organized this way" reference. See also:
[DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md),
[TELEMETRY_MODEL.md](TELEMETRY_MODEL.md),
[EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md),
[LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md),
[PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md),
[SAFETY_LIMITS.md](SAFETY_LIMITS.md), and [ROADMAP.md](ROADMAP.md).

## Folder structure

```
electron/
  main.ts            # Electron main process — creates the BrowserWindow, loads the app
  preload.ts          # Exposes window.electronAPI.isElectron via contextBridge — nothing else
src/
  app/
    App.tsx         # Router + provider wiring (SettingsProvider, TelemetryProviderRoot, HashRouter)
    routes.ts        # Screen path/label/icon registry used by the bottom nav bar
    electron.ts       # isElectron() — the only thing screens need to know about the desktop shell
  assets/            # Static assets (images, fonts) — empty for now
  components/        # Reusable UI pieces — see "Design system" below for the full list
  buttons/
    buttons.types.ts           # ButtonId/ButtonActionId/DEFAULT_BUTTON_MAP — physical button panel model
    ButtonInputProvider.ts      # Interface every button input source implements (read-only)
    keyboardButtonProvider.ts    # REAL, running dev input — keys 1-6 simulate the panel's 6 buttons
    hardwareButtonProvider.ts    # Future GPIO/serial/CAN panel link — stub, throws until implemented
    ButtonContext.tsx            # React context + `useButtonInput()` hook
    ButtonActionRouter.tsx        # Dispatches actions with a real cross-screen effect (nav, lighting, replay)
  config/
    settings.ts       # AppSettings type + localStorage persistence — the central config schema
    SettingsContext.tsx # React context + `useSettings()` hook
    ThemeIntensityEffect.tsx # Applies settings.themeIntensity as a root data-attribute for CSS
  layouts/
    AppShell.tsx      # Routed content area + bottom nav bar (automotive touchscreens favor
                      # a bottom bar over a side rail — it doesn't eat into the limited
                      # vertical space on wide, short displays like 1024x600)
  screens/            # One file per screen (Startup, Home, Performance, Engine, Turbo,
                       # Transmission, Lighting, Media, ButtonPanel, Diagnostics, Settings)
  telemetry/
    telemetry.types.ts        # TelemetrySnapshot — the single source of truth for "what the car looks like"
    TelemetryProvider.ts       # Interface every data source implements
    warningRules.ts             # evaluateWarnings() — the ONLY place thresholds/fault logic live
    TelemetryContext.tsx        # React context + `useTelemetry()` hook
    providers/
      mockTelemetryProvider.ts    # Realistic simulated drive-cycle data, ticking every 100ms
      emuBlackCanProvider.ts       # EMU Black CAN adapter — stub, throws until implemented
    can/
      CanFrame.ts                  # Transport-agnostic raw CAN frame shape + generic byte-read helpers
      EmuBlackDecoder.ts             # decodeEmuBlackFrame() — placeholder, throws, no fabricated frame IDs
                                      # (see docs/EMU_BLACK_CAN_INTEGRATION.md)
  lighting/
    lighting.types.ts          # LightingState — the roof lighting equivalent of TelemetrySnapshot
    LightingProvider.ts         # Interface every lighting control source implements (has WRITE methods —
                                 # see the safety rule note below on why that's fine here but not for telemetry)
    mockLightingProvider.ts      # In-memory local state, nothing leaves the browser
    espLightingProvider.ts       # Future ESP32-S3 link — stub, throws until implemented
    LightingContext.tsx          # React context + `useLighting()` hook
  media/
    media.types.ts             # MediaState — audio backend (mock) + Spotify/YouTube connection state (real)
    MediaProvider.ts            # Interface: audio-backend setters (mock only) + connectSpotify/connectYouTube
    mockMediaProvider.ts         # Mock audio-backend state; delegates OAuth to spotifyAuth.ts/youtubeAuth.ts
    spotifyAuth.ts                # REAL Spotify OAuth (Authorization Code + PKCE), no client secret needed
    youtubeAuth.ts                # REAL Google OAuth (Identity Services token client), no client secret needed
    MediaContext.tsx              # React context + `useMedia()` hook
    MediaSurfaceContext.tsx       # Reports the Media screen's player-slot position for PersistentMediaSurface
    MediaSlot.tsx                 # Invisible placeholder MediaScreen renders instead of the player itself
  network/
    network.types.ts           # WifiState/BluetoothState
    WifiProvider.ts             # Interface — real (Windows) or mock
    mockWifiProvider.ts          # Plain-browser fallback — no OS network adapter access to expose
    windowsWifiProvider.ts       # REAL: netsh wlan scan/connect via window.electronAPI (Electron only)
    BluetoothProvider.ts         # Interface — mock only for now (no netsh-equivalent BT CLI on Windows)
    mockBluetoothProvider.ts      # Mock scan/pair, built to real-provider interaction quality
    NetworkContext.tsx            # React context + `useWifi()`/`useBluetooth()` hooks
  theme/
    tokens.css         # Peacock Cockpit design tokens — colors, spacing, radius, typography,
                       # animation timing, warning-state tones (see "Design system" below)
```

`docs/` (this folder) holds project-level documentation that isn't code-adjacent
enough to live as inline comments. `scripts/` (repo root, alongside `src/`)
holds the run/kiosk/autostart PowerShell scripts described in
[DISPLAY_LAYOUTS.md#deploying-as-a-kiosk](DISPLAY_LAYOUTS.md#deploying-as-a-kiosk) —
they operate the built app, so they live outside `src/` rather than being
part of it.

## Why this shape

- **Screens never import a concrete telemetry/settings implementation.** They
  call `useTelemetry()` / `useSettings()`. Swapping `MockTelemetryProvider` for
  the real CAN/EMU adapter later is a one-line change in `src/app/App.tsx`,
  not a rewrite of every screen.
- **`TelemetryProvider` is the contract.** `providers/mockTelemetryProvider.ts`
  and `providers/emuBlackCanProvider.ts` both implement it, so screens behave
  identically regardless of data source.
- **CAN decoding is split from the provider.** `can/CanFrame.ts` (a
  transport-agnostic raw-frame shape) and `can/EmuBlackDecoder.ts` (frame →
  `Partial<TelemetrySnapshot>`) are separate from `emuBlackCanProvider.ts`
  (which owns the transport lifecycle and merges decoded partials into a
  snapshot) — decoding logic doesn't need to know about subscriptions or
  lifecycle, and the provider doesn't need to know CAN byte layouts. See
  `docs/EMU_BLACK_CAN_INTEGRATION.md` for the full picture.
- **`src/screens` is flat.** One file per screen keeps navigation and routing
  trivial to scan; screens that grow complex can pull sub-components from
  `src/components` rather than growing their own nested folder.
- **Warning/fault thresholds live in exactly one file.** `evaluateWarnings()`
  in `warningRules.ts` is the only code allowed to decide `warningLevel`,
  `errors`, or `celActive`. `mockTelemetryProvider.ts` computes raw sensor
  values, then hands them to `evaluateWarnings()` — it never decides warnings
  itself. Screens never compute warnings either; they just render whatever
  `TelemetrySnapshot.warningLevel` / `.errors` / `.celActive` say. This means
  the day a real CAN provider exists, it reuses the exact same thresholds
  with zero duplicated logic. The same file also exports the per-value UI
  helpers screens use to color an individual stat (`tileStatus`,
  `lambdaStatus`, `batteryStatus`) and the shared `ERROR_LABELS` display
  text — a screen must call these rather than hand-rolling its own threshold
  comparison, even for a single number on a diagnostics card.
- **No UI component generates telemetry.** `Gauge`, `ValueCard`, `WarningBanner`,
  and every screen are purely presentational with respect to telemetry — the
  only place `Math.random()` (or any signal generation) is allowed to appear
  is inside `mockTelemetryProvider.ts`.

## Design system

`src/theme/tokens.css` plus `src/components/` are the whole design system —
every screen is built from these, not from ad hoc per-screen styling. The
goal is that a screen looks like it belongs next to any other screen without
each one re-deriving colors, spacing, or button/badge styling from scratch.

**Tokens (`theme/tokens.css`):**
- **Colors** — base surfaces, the metallic-red accent, the peacock sweep
  (emerald/blue/turquoise), text tones, and `--pc-status-{ok,warn,danger,info,neutral}`
  for warning states, each with a `-soft` low-opacity fill variant for badge
  backgrounds.
- **Glow pairs** — `--pc-red-glow`, `--pc-turquoise-glow`, `--pc-emerald-glow`,
  `--pc-blue-glow`: one rgba glow per accent hue, so an "active state" glow
  (a selected mode tile, a pulsing status dot) always picks a token instead of
  a screen inventing its own `rgba(...)`.
- **Spacing** — `--pc-space-2xs` through `--pc-space-xl` (4px–28px), the card
  padding/gap rhythm shared components draw from.
- **Typography** — `--pc-text-2xs` through `--pc-text-3xl` (10px–36px),
  replacing the scattered `text-[10px]`/`text-[11px]`/`text-[13px]` arbitrary
  values screens used to invent independently. Referenced via Tailwind's
  arbitrary-value bridge, e.g. `text-[length:var(--pc-text-xs)]`.
- **Radius** — `--pc-radius-{sm,md,lg,pill}`, used the same way via
  `rounded-[var(--pc-radius-md)]`.
- **Animation timing** — `--pc-duration-{instant,fast,base,slow}` and
  `--pc-ease-{standard,out-soft}`, so every transition in the app picks from
  one small set of speeds rather than a new magic-number duration per
  component. This is what keeps motion "smooth but not excessive": there's a
  deliberately short menu of durations to choose from.

**Shared components (`src/components/`):**

| Component | Replaces / consolidates |
|---|---|
| `StatusPill` | Every hand-rolled `rounded-full border px-3 py-1 uppercase` badge — Demo Mode, Live, ESP32 connection, CEL, audio/gearbox disclaimers, the turbo state ladder, "SOON" badges — into one component with a `tone`/`color`, optional pulsing `dot`, `dashed` (demo/simulated states), and `active` (dim a non-current item in a state ladder). |
| `ValueCard` | The single telemetry-value card used in dense grids (Home's hero row, Performance's stat grid). Renamed from `StatTile` as part of this pass. |
| `GaugeCard` | Wraps a gauge with either a bordered `pc-panel` (`variant="card"`, for gauges sitting among other cards) or a bare `variant="hero"` (for Home's floating instrument-cluster row) plus an optional caption line. |
| `RpmArc` | `Gauge` specialized for RPM — centralizes the 92%-of-redline danger-threshold constant instead of computing it inline per screen. |
| `BoostGauge` | `Gauge` specialized for boost — centralizes the overboost-threshold calc (`overboostThresholdBar()` in `warningRules.ts`) and the "Target X bar" caption that Performance/Engine used to duplicate or omit inconsistently. |
| `ModeSelector` | Every "pick one of N" button row — Transmission's drive modes, Lighting's modes, Media's EQ presets, Settings' option pills — used to be a near-identical hand-rolled active/inactive button per screen. `accent`/`glow` let each screen keep its own brand color; `variant="tile"` (boxed, optional icon) or `"pill"` (compact chip) and an optional `columns` grid cover every existing use. |
| `LargeGearIndicator` | The large circular gear readout with shift-flash. Renamed from `GearDisplay`. |
| `WarningBanner` | The active-warnings row / "all systems normal" state. Renamed from `WarningBar` (the old name was easy to confuse with a progress-bar-style component). |
| `NavBar` | The bottom nav bar, extracted out of `AppShell` so the shell only owns layout, not nav-item rendering. |
| `PeacockGlowBackground` | New: a static (non-pulsing) ambient backdrop — three soft, heavily-blurred peacock-hue glows behind `AppShell`'s content, visible only in the negative space around `pc-panel` cards. Deliberately static, not animated — this project's design bar explicitly rules out anything that reads as "gamer RGB," and a real OEM cluster doesn't have a breathing background. |
| `TopStatusBar`, `TrendGraph` | Kept their existing names (already correct); refactored internally to consume `StatusPill`/`WarningBanner` and the typography tokens instead of their own inline badge markup. |

Screens that had genuinely one-off markup (Media's source-tile grid with a
connection-status dot overlay, `NowPlayingCard`, `PeacockEyeMap`,
`SectionCard`/`MetricRow`, `ToggleSwitch`, `SliderRow`) were left as
purpose-built components rather than force-fit into the table above — the
design system consolidates *repeated* patterns, not everything.

## Telemetry data flow

```
providers/mockTelemetryProvider.ts     providers/emuBlackCanProvider.ts (future)
        │  raw sensor values                   │  can/CanFrame.ts → can/EmuBlackDecoder.ts
        ▼                                       ▼
                   evaluateWarnings()  (warningRules.ts)
                             │  TelemetrySnapshot (with warningLevel/errors/celActive)
                             ▼
                   TelemetryContext.tsx  →  useTelemetry()
                             │
                             ▼
                         Screens (read-only)
```

## Connecting the real CAN/EMU Black provider later

See **[TELEMETRY_MODEL.md](TELEMETRY_MODEL.md)** for the full
`TelemetrySnapshot`/`WarningLevel`/threshold reference, and
**`docs/EMU_BLACK_CAN_INTEGRATION.md`** for the full walkthrough
(expected channel list, step-by-step plan, safety requirements). Summary:

1. Confirm this car's actual EmuCAN broadcast configuration against
   ECUMASTER's documentation — `can/EmuBlackDecoder.ts` deliberately ships
   with no frame IDs or scaling factors, since there's no single fixed
   layout that applies to every EMU Black installation.
2. Add a real CAN transport dependency (none is installed today) and
   implement `decodeEmuBlackFrame()` in `can/EmuBlackDecoder.ts` using it.
3. Implement `EmuBlackCanProvider` in `providers/emuBlackCanProvider.ts`:
   open the transport in `start()`, decode frames via
   `decodeEmuBlackFrame()`, merge the resulting partial snapshots, run the
   merged snapshot through `evaluateWarnings()` from `warningRules.ts` (do
   not reimplement thresholds), and notify subscribers — mirror
   `providers/mockTelemetryProvider.ts`'s shape.
4. In `src/app/App.tsx`, pass the new provider to `TelemetryProviderRoot`:
   `<TelemetryProviderRoot provider={new EmuBlackCanProvider()}>`. Nothing
   else in the app changes — every screen already only calls `useTelemetry()`.
5. `AppSettings.telemetrySource` (`src/config/settings.ts`) is already typed
   as `'mock' | 'can-emu-black' | 'obd'` and the Settings screen already
   renders all three as pill options — `'can-emu-black'`/`'obd'` are just
   rendered `disabled` with a "SOON" badge today. Once `EmuBlackCanProvider`
   is real, remove `disabled` from that option and have `App.tsx` pick the
   provider based on `useSettings().settings.telemetrySource` so the source
   can be switched from the Settings screen without a rebuild.
6. Leave the safety rule below intact: this stays read-only telemetry. Do not
   add write/control methods to `TelemetryProvider` — a real hardware
   abstraction layer for control surfaces is a separate, explicitly-approved
   piece of work requiring explicit user confirmation and config (see
   `docs/EMU_BLACK_CAN_INTEGRATION.md`'s "Safety" section for specifics).

## Layout gotcha: constrained-height flex/grid children

See also **[DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md)** for the full layout
approach (target resolutions, typography/touch-target scale, kiosk
deployment) — this section covers just the one recurring bug.

A flex or grid item with a fixed-height ancestor (e.g. a card inside a
`h-[130px]` row) will **not** actually shrink to fit unless the item itself
also has `min-height: 0` (Tailwind `min-h-0`) at every level of the chain
that's supposed to shrink. Without it, an item defaults to `min-height: auto`,
sizes to its own content, and silently overflows — invisible if a further
ancestor clips overflow (like `AppShell`'s `<main class="overflow-hidden">`),
so nothing looks obviously broken except content quietly missing at the
bottom. Checking `#root`'s `scrollHeight` vs `clientHeight` does **not** catch
this, since the clipping ancestor's own box never grows. When building a new
fixed-height card (trend graphs, section cards, etc.), add `min-h-0` on the
card root and any inner flex-1 wrapper, and verify by measuring the specific
element's `getBoundingClientRect()`, not just the page root.

## Lighting system (peacock-eye roof)

Structured the same way as telemetry, for the same reasons — one typed
state, one provider interface, one context:

- **`src/lighting/lighting.types.ts`** — `LightingState` (mode, brightness,
  speed, color temperature, accent color, per-zone manual enable) plus the
  fixed `LIGHTING_MODES`, `LIGHTING_ZONES`, and `ACCENT_COLORS` catalogs.
- **`src/lighting/LightingProvider.ts`** — the interface every lighting
  control source implements (`start`/`stop`/`subscribe`/`getState`, plus
  `setMode`/`setBrightness`/`setSpeed`/`setColorTemp`/`setAccentColor`/
  `setZoneEnabled`). Screens depend only on this interface.
- **`src/lighting/mockLightingProvider.ts`** — the only implementation
  today. Purely in-memory local state; every setter just updates its own
  state and notifies listeners. Nothing leaves the browser, no ESP32
  communication of any kind.
- **`src/lighting/espLightingProvider.ts`** — the future ESP32-S3 link.
  Currently a stub that throws on `start()` until implemented; see
  "Connecting the real ESP32 lighting link" below.
- **`src/lighting/LightingContext.tsx`** — wraps whichever provider is
  active (mounted once in `src/app/App.tsx`, alongside `TelemetryProviderRoot`,
  so lighting state persists across screen navigation) and exposes it via
  `useLighting()`, which returns both the current `state` and the setter
  functions — screens never touch a provider instance directly.

**Important distinction from `TelemetryProvider`:** `TelemetryProvider` is
deliberately read-only forever, because engine/gearbox data is
safety-critical. `LightingProvider` has write methods on purpose — roof
lighting is cosmetic, not safety-critical, so it's fine for it to become a
real control surface once ESP32 hardware exists. "No real ESP communication
yet" is a statement about today's implementation status, not a permanent
restriction like the CAN/EMU safety rule below.

## Connecting the real ESP32 lighting link later

See **[LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md)** for
the full walkthrough (transport options, `LightingState` reference,
hardware-side notes). Summary:

1. Decide the transport (HTTP API over Wi-Fi, WebSocket, or USB Serial) and
   implement `EspLightingProvider` in `espLightingProvider.ts`: open the
   connection in `start()`, send each setter as a command to the ESP32-S3,
   update local state from its confirmation (or optimistically) before
   notifying listeners, and set `connected` from the real link state —
   mirror `mockLightingProvider.ts`'s shape.
2. In `src/app/App.tsx`, pass the new provider to `LightingProviderRoot`:
   `<LightingProviderRoot provider={new EspLightingProvider()}>`. Nothing
   else changes — every screen already only calls `useLighting()`.
3. If a source-selection UI is wanted later (mirroring
   `AppSettings.telemetrySource`), add an equivalent lighting-source setting
   rather than hardcoding the provider choice in `App.tsx`.

## Desktop shell (Electron)

Exists for exactly one reason: **a plain `<iframe src="https://www.youtube.com/">` doesn't
work.** YouTube sends `X-Frame-Options: SAMEORIGIN` (verified with `curl -I`),
which every browser enforces regardless of what this app's code does — that
restriction applies to a nested HTML frame in the same document tree, full
stop. Electron's `<webview>` tag is not that: it's a separate embedded
browsing context (closer to a second tab visually composited into the
window than a nested frame), so it isn't subject to that restriction. That
single capability — `src/components/YouTubeEmbed.tsx`'s real, fully
browsable youtube.com panel — is the entire reason this project has an
Electron shell instead of staying a plain web app.

Everything else about the app is unaffected:

- `npm run dev` / `npm run build` (used by `run-app.bat` and the
  plain-browser workflow) are exactly as before — the Electron plugin is
  only wired into `vite.config.ts` when the `ELECTRON` env var is set,
  which only `npm run electron:dev` / `npm run build:electron` /
  `npm run electron:build` set (via `cross-env`, for Windows compatibility).
- Every screen except the Media screen's YouTube panel renders identically
  whether the app is running in a plain browser tab or inside Electron.
- `src/app/electron.ts`'s `isElectron()` (`Boolean(window.electronAPI?.isElectron)`)
  is the one thing screens need to check — `window.electronAPI` only exists
  because `electron/preload.ts` puts it there via `contextBridge`; it's
  simply absent in a plain browser. `MediaScreen.tsx` uses it to choose
  between `YouTubeEmbed` (Electron) and `YouTubePlayer` (the
  search/paste-URL fallback, works anywhere) — see "Media system" below.

**`electron/main.ts`** creates the `BrowserWindow` (`webviewTag: true` in
`webPreferences` is what enables the `<webview>` tag at all;
`contextIsolation: true` / `nodeIntegration: false` keep the main renderer
exactly as unprivileged as a plain browser tab — the React app gets no
Node/Electron access beyond the one boolean flag), then loads either the
Vite dev server URL (`process.env.VITE_DEV_SERVER_URL`, injected by
`vite-plugin-electron` in dev) or, in production, `http://localhost:5174` —
**not** a `file://` load of `dist/index.html`. Uses `kiosk: true` in
production (Electron's dedicated kiosk mode — no window frame, fullscreen,
blocks the usual window-management shortcuts; plain `fullscreen: true`
alone still leaves a movable/resizable window under some window managers)
and windowed in dev so it doesn't take over the whole screen while
iterating. `Menu.setApplicationMenu(null)` removes the default
File/Edit/View/Window menu bar entirely in both modes — `autoHideMenuBar`
alone only hides it until Alt is pressed (and doesn't reliably stay hidden
on every Windows setup), which isn't appropriate for a kiosk.

**Why production loads over `http://localhost` instead of `file://`:** the
Connect Spotify/YouTube buttons (`spotifyAuth.ts`/`youtubeAuth.ts`) run in
this main renderer, not the YouTube `<webview>`, and both Spotify's
Redirect URI validation and Google's Authorized JavaScript origins require
a real `http(s)://` origin — `file://` isn't accepted by either. `main.ts`
runs a small built-in static server (`serveDist()`, plain Node `http`/`fs`,
no new dependency) on a fixed port (`PROD_SERVER_PORT = 5174`) serving
`dist/`, and loads that instead. This means the production build needs its
own origin registered in both dashboards, **in addition to** the existing
`http://localhost:5173` dev entries — see README's "Setting up real
Spotify/YouTube testing" for the exact URLs for both modes. (This has no
bearing on the YouTube `<webview>` itself, which loads youtube.com directly
regardless of what origin the main app is served from.)

**`electron/preload.ts`** exposes exactly two things via `contextBridge`:
`isElectron: true`, and `openExternalAuth()` (see "OAuth via the system
browser" below). Nothing else — `contextIsolation` stays on and
`nodeIntegration` stays off, so the renderer gets no broader Node/Electron
access than these two specific capabilities.

**A real bug worth remembering if this file is ever touched again:**
`import { app, BrowserWindow } from 'electron'` compiles fine but resolves
`app`/`BrowserWindow` to `undefined` at runtime, crashing on
`app.whenReady()`. Electron's special module resolution — where
`require('electron')` returns the actual API object rather than just the
path to the electron binary — is only reliably hooked for genuine
CommonJS `require()`. A native ESM `import` (which this file would
otherwise use, since the project's `package.json` has `"type": "module"`)
can silently fall through to the plain-Node behavior instead. The fix,
applied in both `main.ts` and `preload.ts`:

```ts
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { app, BrowserWindow } = require('electron') as typeof import('electron');
```

This was verified structurally by deliberately reproducing the failure
(`Cannot read properties of undefined (reading 'whenReady')`), applying the
fix, and confirming Electron then proceeded past module resolution into
real Chromium subprocess startup — proof `app`/`BrowserWindow` resolved
correctly. (The sandbox this was built in can't launch a real GPU-rendered
window itself, so full pixel-level confirmation happened on the user's own
machine instead, which is also where the YouTube-`<webview>`-sign-in Google
policy issue, and the `file://`-origin OAuth issue below, were found.)

## OAuth via the system browser (Electron)

`spotifyAuth.ts` and `youtubeAuth.ts` each have two different login
mechanics depending on where the app runs — the plain-browser popup flows
described in "Media system" below, and, in Electron, a flow that opens the
user's **real default browser** instead of any Electron-controlled window:

```ts
// spotifyAuth.ts / youtubeAuth.ts, when isElectron() is true
const params = await window.electronAPI.openExternalAuth(authUrl, port, path);
```

**Why not just open the OAuth URL in an Electron popup, like the
plain-browser flow does?** A popup opened from inside Electron is still an
Electron-controlled window under the hood, not a genuine independent
browser — so it can hit the exact same "this doesn't look like a real
browser" sign-in block Google applies to the YouTube `<webview>` (see
"Media system" below), for the same underlying reason. Rather than
papering over that with another user-agent override, the Connect
Spotify/Connect YouTube buttons route through
[`shell.openExternal()`](https://www.electronjs.org/docs/latest/api/shell#shellopenexternalurl-options)
to the user's actual system browser — Chrome, Edge, whatever they have —
so there's no embedded-browser signal for either provider to detect at
all. This is the standard pattern native/desktop apps use for OAuth (RFC
8252 — "OAuth 2.0 for Native Apps").

**Getting the redirect back** is the other half: a normal web app's OAuth
redirect lands back on the app's own page, but the system browser has no
way to hand control back to a separate desktop app directly. The
established solution (also RFC 8252) is a **loopback redirect** — the
provider redirects to `http://localhost:<port>/<path>`, and the desktop app
briefly runs its own local HTTP server on that exact port to catch it.
`electron/main.ts`'s `runLoopbackAuth()` does exactly this: opens the
system browser via `shell.openExternal(authUrl)`, starts a one-shot server
on the given port, and resolves with the redirect's query parameters (or
rejects on an `error` param or a 5-minute timeout) the moment a request
hits the expected path. `ipcMain.handle('open-external-auth', ...)` /
`ipcRenderer.invoke(...)` (bridged through `preload.ts`'s
`openExternalAuth`) is the only IPC surface this app has.

Each provider gets its **own fixed loopback port**, registered in that
provider's dashboard as part of its Redirect URI / origin setup (see
README's "Setting up real Spotify/YouTube testing" for the exact values):

| Provider | Port | Path |
|---|---|---|
| Spotify | 5175 | `/spotify-callback` |
| Google (YouTube) | 5176 | `/google-callback` |

**Google's flow changes shape entirely in Electron**, not just where the
popup opens: Google Identity Services (GIS, used in the plain-browser
fallback) is a client-side implicit-token library that manages its own
popup internally — it isn't designed to hand off to an external browser at
all. So `youtubeAuth.ts`'s Electron path (`requestYouTubeAccessTokenElectron()`)
bypasses GIS entirely and implements a proper Authorization Code + PKCE
flow by hand against `accounts.google.com`/`oauth2.googleapis.com`,
mirroring `spotifyAuth.ts`'s existing PKCE mechanics (now shared via
`src/media/pkce.ts` — `generateCodeVerifier()`/`generateCodeChallenge()`,
used by both providers so the crypto isn't duplicated). **One residual
uncertainty, called out directly rather than assumed away:** Google's token
endpoint may or may not accept a secret-less PKCE exchange for a "Web
application"-type Client ID the way it does for Spotify's public client —
if the token exchange fails complaining about a missing client secret, the
fix is creating a separate **"Desktop app"**-type OAuth Client ID in Google
Cloud Console specifically for this flow (that client type is designed for
exactly this secret-less native-app pattern), not adding a secret into
client-side code.

**Why `http://localhost` specifically, not `127.0.0.1` or HTTPS:** both
Google and Spotify require HTTPS for redirect URIs in general, but both
carve out an explicit exception for the literal hostname `localhost` (any
port) — exactly to support this native-app loopback pattern. The redirect
URIs above deliberately use that literal hostname to qualify.

**Packaging:** `npm run electron:build` runs `build:electron` (renderer +
main + preload) then `electron-builder`, configured in `package.json`'s
`"build"` key for a portable Windows `.exe` (`win.target: "portable"` —
simplest option for a personal single-machine deployment; no installer,
no code-signing setup required).

## Media system (audio backend mock + REAL Spotify/YouTube OAuth + REAL YouTube)

This subsystem is split into three parts with different honesty
requirements, expressed across `src/media/media.types.ts`'s `MediaState`
plus components that intentionally sit outside it:

- **Audio backend — volume, front/rear/subwoofer levels, EQ preset,
  amplifier status.** Mostly mock, like lighting's audio-adjacent cousin:
  `mockMediaProvider.ts` holds this in memory. The one exception is
  **Volume while YouTube is the active source** — it's wired to the real
  player (`YouTubePlayer`'s IFrame API `setVolume()`, or `YouTubeEmbed`'s
  `<webview>.setAudioMuted()` at 0% in Electron, since a guest `<webview>`
  exposes mute but no analog volume). Front/Rear/Subwoofer and every EQ
  preset stay purely mock — no source in this app exposes a Web
  Audio-accessible signal to filter (see "YouTube is REAL" below), so
  picking a preset saves state for a future amp/DSP but changes no sound
  today. The Media screen carries a persistent "AUDIO OUTPUT: UI ONLY, NO
  BACKEND" note, and the Volume/Equalizer cards each explain their own
  scope inline rather than leaving it to a single screen-wide disclaimer.
- **Spotify/YouTube connection — a REAL OAuth handshake against each
  service's actual API**, deliberately NOT mocked, because a fake "Connected"
  state would be exactly the kind of broken/fake control this project's
  screens otherwise take care to avoid. `spotifyAuth.ts` implements
  Authorization Code + PKCE (Spotify's own recommended flow for a public
  client with no backend — no client secret is used or stored anywhere).
  `youtubeAuth.ts` uses Google Identity Services' token client in a plain
  browser. **In Electron, both use a different mechanic** — the system
  browser plus a loopback redirect, not a popup — see "OAuth via the system
  browser (Electron)" above for the full detail on why and how. Both
  require a real Client ID the user registers themselves (see
  `.env.local.example` and the README) — without one configured, the
  Connect button plainly says "not configured" and the connect action
  rejects with a clear message; it never pretends to succeed.
- **YouTube is REAL, via one of two components depending on where the app
  is running** — `MediaScreen.tsx` picks via `isElectron()` (see "Desktop
  shell (Electron)" above):
  - **`src/components/YouTubeEmbed.tsx`** (Electron only) — the actual
    youtube.com homepage, fully embedded via a `<webview>`. This is the
    primary, intended experience; it needs the Electron shell specifically
    because a plain `<iframe>` can't embed youtube.com at all (see above).
    Uses `partition="persist:youtube"` so signing into Google inside the
    panel persists across app restarts, in its own cookie jar separate from
    the OAuth connection below.
    - **Signing in inside the embed hits a second Google restriction,
      separate from the iframe one above:** Google's sign-in servers
      actively detect and block OAuth/sign-in attempts from embedded
      webviews ("Access blocked: Authorization Error", "Error 400:
      invalid_request") as an anti-phishing measure, keyed largely off the
      User-Agent string self-identifying as Electron. The webview sets
      `useragent` to a plain desktop Chrome string specifically to work
      around this — it's the standard mitigation, but it's **not
      guaranteed to keep working** (Google can add other detection
      signals) and sits in a gray area against that policy's spirit, even
      for a personal single-user app with no phishing intent. If sign-in
      is ever blocked again despite this, YouTube still works signed-out
      in this panel (browsing/search/watch all work without an account);
      anything needing real account identity should go through
      "Connect YouTube" instead (a Google-sanctioned API flow, not a
      webview sign-in — see below) rather than trying harder to force a
      webview sign-in.
  - **`src/components/YouTubePlayer.tsx`** (fallback, works in a plain
    browser too) — paired with `src/media/youtubePlayer.ts` (IFrame Player
    API loader + URL/ID parsing) and `searchYouTubeVideos()` in
    `src/media/youtubeAuth.ts` (Data API `search.list`, reusing the same
    access token `connectYouTube()` obtains — no separate API key needed).
    One input does both jobs: a parseable URL/ID loads directly (works even
    disconnected); free text searches by title (needs a token — see below)
    and shows a clickable thumbnail strip.
  - Either way, playback state itself (video ID, player instance) is
    deliberately kept outside `MediaState`/`MediaProvider` entirely — only
    Volume flows in, one-way, from `MediaState` down as a prop (see above).
  - **Playback survives navigating away from the Media screen.** Both
    components are mounted exactly once, in `AppShell` (via
    `PersistentMediaSurface`), never inside the routed `MediaScreen` — a
    routed screen unmounts on every navigation, which would otherwise
    destroy the player and restart it. `MediaScreen` instead renders
    `MediaSlot` (`src/media/MediaSlot.tsx`), an invisible placeholder that
    reports its position/size via `MediaSurfaceContext`; `PersistentMediaSurface`
    reads that and uses `position: fixed` to visually overlay the real
    player exactly on top of it. Navigate away while YouTube is the active
    source and it shrinks to a small always-on-top mini-player instead of
    unmounting; pick a different media source and it hides off-screen
    (still mounted, not shown). Both `YouTubeEmbed`/`YouTubePlayer` accept a
    `compact` prop for this — critically, toggling it only changes CSS
    (`hidden`) on sibling chrome, never the DOM position of the actual
    `<webview>`/IFrame container, since moving that node would make React
    (or the browser, for an iframe) tear it down and restart playback.
  - **Search needs the access token from the OAuth connection, playback
    doesn't** — `youtubeAuth.ts` caches the token obtained by
    `requestYouTubeAccessToken()` in a module-level variable (`getYouTubeAccessToken()`/`clearYouTubeAccessToken()`),
    read directly by `YouTubePlayer` rather than being threaded through
    `MediaProvider`/`MediaState`, since search is a "real capability"
    concern like the connection itself, not mock provider state. Like the
    token itself, this is memory-only for the current tab session — no
    refresh token exists (see `youtubeAuth.ts`'s file header), so a search
    more than ~1 hour after connecting will fail with a "session expired,
    reconnect" message rather than a silent/confusing error.
  - **React/third-party-DOM gotcha, worth reusing for any future
    iframe-embedding component:** the IFrame Player API's
    `new YT.Player(element, ...)` call *replaces* the given DOM node with
    an `<iframe>` outside React's knowledge. The target `<div ref={...}>`
    must be rendered **unconditionally** (never behind a ternary that would
    unmount/remount it based on state) — `YouTubePlayer` shows its "nothing
    loaded yet" placeholder as an absolutely-positioned overlay sibling
    instead, so React's reconciler never tries to touch a node YouTube has
    already detached and replaced.

**Critical distinction to preserve:** connecting a Spotify/YouTube
*account* proves API connectivity and can display real account data
(currently-playing track, channel name) — it does not by itself mean audio
plays through this app. For **Spotify**, that's still true: real playback
would need the Web Playback SDK (Premium + registering this browser as a
Spotify Connect device), unimplemented future work. For **YouTube**, real
playback already exists (see above) — it's just not the *connection* that
provides it; the IFrame Player API works independently of being signed in.
Don't blur this line in the UI — keep the "connected" state and the
playback state visibly separate, as `YouTubeEmbed`/`YouTubePlayer`'s own
badges do.

`spotifyAuth.ts`'s login flow opens a popup pointed at Spotify, which
eventually redirects to the static `public/spotify-callback.html` (not the
React app) — that page just forwards the auth code back to the opener via
`postMessage` and closes itself, so the main app's `HashRouter` state is
never disturbed by the OAuth redirect. `youtubeAuth.ts` needs no such page:
Google's token client is a pure popup+callback with no redirect at all.

Tokens are stored in `localStorage`/kept in memory client-side — the
standard, Spotify/Google-documented pattern for a public SPA client with no
backend to hold a secret. This is a deliberate, reviewed exception to
"don't store sensitive things client-side": there is no backend in this
architecture to hold them instead, and both flows use scoped, revocable
OAuth tokens rather than a password.

## Network system (WiFi: real; Bluetooth: mock)

Same provider-interface pattern as everywhere else in this app
(`src/network/WifiProvider.ts`, `BluetoothProvider.ts`), wired into React
via `NetworkContext.tsx`'s `NetworkProviderRoot` (mounted once in `App.tsx`,
alongside `MediaProviderRoot`) and consumed by the Settings screen's
`WifiCard`/`BluetoothCard`. Split deliberately, same reasoning as the
media system:

- **WiFi is REAL in the Electron build** — `windowsWifiProvider.ts` calls
  `window.electronAPI.wifiScan()`/`wifiConnect()`/`wifiDisconnect()`, which
  IPC-bridge to `electron/main.ts`, which shells out to Windows' `netsh
  wlan` CLI (`execFile`, never `exec` — arguments are always passed as an
  array, never interpolated into a shell string, so an SSID/password can't
  break out into command injection). There's no other practical
  dependency-free way to do real WiFi control from Node on Windows — no
  official API, and a native module would need compiling against
  Electron's own Node ABI. Connecting to a new secured network writes a
  temporary WLAN profile XML (`netsh wlan add profile`) containing the
  plaintext password, then deletes it immediately in a `finally` block —
  it only exists on disk for the moment `netsh` needs to read it. Parsing
  `netsh`'s text output assumes English Windows, the same assumption the
  rest of this kiosk build already makes elsewhere.
- **WiFi is mock in a plain browser** (`mockWifiProvider.ts`,
  `supported: false`) — a browser tab has no OS network-adapter access at
  all, so `WifiCard` says so plainly (a dashed warning pill) rather than
  faking a scan.
- **Bluetooth stays mock either way** (`mockBluetoothProvider.ts`) — unlike
  WiFi, Windows has no `netsh`-equivalent simple scriptable CLI for
  Bluetooth scan/pair. A real implementation would need a native Node
  module or a WinRT/PowerShell bridge, both fragile enough to be their own
  explicitly-scoped piece of work, following the same precedent as
  CAN/ESP32/the button panel. `BluetoothCard` is built to the same
  interaction quality as `WifiCard` (scan, signal bars, pair/connect/forget)
  specifically so a real provider drops in later without a UI rewrite, and
  carries its own dashed "mock devices" pill so it's never mistaken for the
  real WiFi card next to it.

## Settings & config system

`src/config/settings.ts` is the single schema for every persisted app
preference — `AppSettings`, `DEFAULT_SETTINGS`, `loadSettings()`/
`saveSettings()` (localStorage, key `peacock-cockpit.settings`).
**Additive by construction:** `loadSettings()` merges the stored blob over
`DEFAULT_SETTINGS` (`{ ...DEFAULT_SETTINGS, ...JSON.parse(raw) }`), so adding
a new field here is never a breaking change for a settings blob saved by an
older build — the new field just falls back to its default. This is *the*
mechanism that makes the config "clean and extendable": extending it is
"add a field, add a default," not a migration.

Every setting that claims to do something actually does it — no dead
toggles:

- **`themeIntensity`** (`'oem-subtle' | 'sport' | 'show'`) — applied via
  `ThemeIntensityEffect.tsx` as a `data-theme-intensity` attribute on
  `<html>`, which plain CSS in `index.css` reads to scale ambient
  glow/pulse animation speed (`--pc-motion-scale`, used by `.pc-anim-glow`,
  `.pc-strip-critical`, `.pc-anim-fade-in-glow`) and the peacock-sweep
  accent's saturation/brightness. `'sport'` is the neutral baseline
  (scale 1); `'oem-subtle'` slows and mutes it, `'show'` speeds and
  brightens it.
- **`startupAnimationEnabled`** — `StartupScreen` checks this directly: when
  false it skips straight to `/home` (a minimal ~150ms pause so the route
  change never feels like a crash/flash) instead of running the ~2.6s
  animated sequence. The Settings screen's "Replay Startup" button just
  navigates to `/` to preview it on demand, independent of the toggle.
- **`units`** — currently locked to `'metric'`, rendered as an informational
  row rather than a toggle (a toggle with only one working option would be
  exactly the kind of fake control this project avoids). The type already
  includes `'imperial'` so wiring a real toggle later is additive, not a
  schema change.
- **`telemetrySource`** — `'mock' | 'can-emu-black' | 'obd'`; only `'mock'`
  is selectable today, the other two render as visibly `disabled` pills with
  a "SOON" badge rather than silently doing nothing if clicked. See
  "Connecting the real CAN/EMU Black provider later" above for what changes
  once one of them is real.
- **`displayProfile`** — persisted and selectable, but deliberately **not**
  wired to live viewport resizing/letterboxing — that's a materially bigger,
  riskier change (it would affect how every other screen's layout gets
  tested) than this milestone's acceptance criteria required. It's reserved
  for future kiosk window sizing; the Settings UI says so honestly rather
  than implying it already resizes the app.
- **`brightnessPercent`** — an honest placeholder (explicitly labelled as
  one in the UI): no display hardware/backlight exists to control yet, so
  this is the one setting in this list that intentionally has no live
  effect beyond being stored.
- **`demoWarningsEnabled`** — `TelemetryProviderRoot` bridges this to the
  provider: `instance.setDemoWarningsEnabled?.(settings.demoWarningsEnabled)`
  in an effect. `TelemetryProvider.setDemoWarningsEnabled` is an *optional*
  interface member (`setDemoWarningsEnabled?(enabled: boolean): void`) —
  only `mockTelemetryProvider.ts` implements it, since a real CAN/EMU
  provider has no notion of a fabricated demo warning. Disabling it also
  immediately clears any currently-active demo warning, not just future ones.
- **`developerPanelEnabled`** — `AppShell` conditionally renders
  `DeveloperPanel`, a `pointer-events-none` read-only overlay (route,
  live telemetry/lighting/media snapshot fields, key settings) — it never
  mutates anything, so it can't become a "fake control" itself.

## Placeholder subsystems (e.g. transmission)

Not every future data source gets a `TelemetryProvider`-style interface built
in advance — that would be speculative infrastructure for a subsystem with no
real spec yet (no ZF 8HP70 CAN protocol details, no confirmed field list).
Instead, a placeholder screen like `TransmissionScreen`:

- Reads whatever *does* already exist in the central model read-only
  (`telemetry.gear`) via `useTelemetry()`, same as any other screen.
- Keeps everything else as clearly-commented local component state or fixed
  constants (see `PLACEHOLDER_STATUS` in `TransmissionScreen.tsx`), typed so
  a future real provider's snapshot shape is obvious to slot in later.
- Never lets its own local/demo state leak into the central telemetry model —
  e.g. the transmission mode buttons use a screen-local `DemoTransmissionMode`
  type, deliberately distinct from `TelemetrySnapshot.transmissionMode`,
  rather than mutating shared state from a screen that has no real authority
  over it.
- Carries a visible "DEMO ONLY" note wherever it might otherwise look like a
  real control surface.

## Physical button panel (keyboard dev input + future hardware)

The old Mazda navigation panel's physical buttons are planned for reuse as
custom cockpit controls (screen switching, lighting mode, engine map/
transmission mode demos, service mode later). `src/buttons/` follows the same
provider-interface pattern as telemetry and lighting:

- **`buttons.types.ts`** is the shared data model, deliberately split into
  three layers instead of one: `ButtonId` (which physical button — hardware
  identity), `ButtonActionId` (what it does — behavior), and
  `DEFAULT_BUTTON_MAP` (the reassignable config connecting the two). A future
  settings screen could let someone remap `ButtonId -> ButtonActionId`
  without touching any provider code.
- **`ButtonInputProvider.ts`** is the interface every input source
  implements: `start()/stop()/subscribe()/getState()`. It is read-only by
  design, exactly like `TelemetryProvider` — an input source only ever
  reports "this button was pressed." What a press *does* is decided entirely
  by consumers (`ButtonActionRouter`, `ButtonPanelScreen`), never by the
  provider itself.
- **`keyboardButtonProvider.ts`** is the real, working implementation used
  today: keys `1`-`6` simulate the six physical buttons per
  `DEFAULT_BUTTON_MAP`, ignored while focus is inside a text input/textarea/
  contenteditable element so it doesn't hijack normal typing.
- **`hardwareButtonProvider.ts`** is the future-hardware placeholder, mirroring
  `EspLightingProvider`/`EmuBlackCanProvider`: it throws on `start()` and
  documents the transport candidates for the old nav panel (GPIO if read
  directly by the target mini PC/Raspberry Pi, USB serial if a small
  microcontroller scans the button matrix, or CAN if it ends up wired through
  a CAN-connected controller) without committing to one or fabricating any
  wiring details.
- **`ButtonContext.tsx`** wires whichever provider is active into the React
  tree (`ButtonInputProviderRoot` + `useButtonInput()`), defaulting to
  `KeyboardButtonProvider`.
- **`ButtonActionRouter.tsx`** is mounted once at the app root (inside
  `HashRouter`, alongside every provider root, in `src/app/App.tsx`) and
  dispatches the actions with a genuine cross-screen effect: next/previous
  screen navigation (cycles `SCREEN_ROUTES` filtered to `inNav`), lighting
  mode cycling (a real change, since lighting is not safety-critical — see
  "Safety rule" below), and replaying the startup animation.
- **`ButtonPanelScreen.tsx`** (route `/buttons`) is where the two demo-only
  actions — `select-engine-map-demo` and `select-transmission-mode-demo` —
  are handled, deliberately *not* in `ButtonActionRouter`. They only cycle
  screen-local state (reusing `ENGINE_MAPS`' names for display only, plus a
  small local transmission-mode list) while this screen happens to be
  mounted, so a "demo" action can never look like it has a real, global
  effect the way the navigation/lighting actions do. The screen also shows a
  live "Input Source: Keyboard (Dev)" badge and a "Last Press" readout
  (button, mapped action, source, timestamp) so it's always visible which
  virtual button fired.

See **[PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md)** for the full
plan (button-mapping model, transport candidates, hardware-side notes).

**Connecting real panel hardware later:** implement `HardwareButtonProvider`
once the transport is chosen — open the connection in `start()`, translate
whatever raw signal it produces into a `ButtonId`, look up the mapped
`ButtonActionId` from `DEFAULT_BUTTON_MAP`, and notify listeners, mirroring
`keyboardButtonProvider.ts`'s shape. Then swap it in via
`<ButtonInputProviderRoot provider={new HardwareButtonProvider()}>` in
`src/app/App.tsx` — nothing else changes, since every consumer only calls
`useButtonInput()`.

## Safety rule

See **[SAFETY_LIMITS.md](SAFETY_LIMITS.md)** for the full consolidated
safety document — this section is a summary.

No real ECU writing, engine map switching, gearbox control, or boost control
is implemented anywhere in this codebase. `providers/emuBlackCanProvider.ts`
is read-only telemetry and intentionally throws until a real transport is
wired up, reviewed, and explicitly enabled. Any control-looking UI for those
systems must remain visual/demo/log-only until a separate, explicitly
enabled hardware abstraction layer exists for writes. See
`docs/EMU_BLACK_CAN_INTEGRATION.md`'s "Safety" section for what that
abstraction layer must require (explicit per-action confirmation, explicit
opt-in config, its own review) before any ECU output work begins.

This rule is about safety-critical vehicle systems specifically — it does
**not** extend to roof lighting. `LightingProvider` is allowed to gain real
ESP32 write behavior (see "Lighting system" above) without that being a
safety concern; "no real ESP communication yet" there is a statement of
current implementation status, not a rule requiring future sign-off the way
CAN/EMU control does.

It also constrains what physical button presses are allowed to do. Every
`ButtonActionId` in `src/buttons/buttons.types.ts` either changes this app's
own UI (screen navigation, lighting mode, replaying an animation) or a
screen-local demo value that never reaches `TelemetrySnapshot` or any real
provider. A future "Select Engine Map" or "Select Transmission Mode" button
that actually writes to the ECU/gearbox would be new, separately-reviewed
scope under a real hardware abstraction layer — not an extension of
`ButtonActionRouter`/`ButtonPanelScreen` as they exist today.
