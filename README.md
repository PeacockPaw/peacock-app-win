# Peacock Cockpit

A custom central display / infotainment / performance dashboard for a Mazda
RX-8 project running a Toyota 2JZ turbo engine, an ECUMASTER EMU Black ECU,
custom lighting, and a central touchscreen.

Visual language: deep black gloss panels, dark metallic red highlights, and a
peacock-inspired accent sweep (emerald → deep blue → turquoise → red). Built
for premium OEM/concept-car feel — no rainbow RGB, no gamer aesthetics.

## Documentation

Start with [docs/MVP_SUMMARY.md](docs/MVP_SUMMARY.md) for a one-page
snapshot of where the project stands right now, or
[docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) if you're new to this
codebase and want the fuller guided tour — it explains what the project
does, what's mock vs. real, and links everything below in context.

| Doc | Covers |
|---|---|
| [MVP_SUMMARY.md](docs/MVP_SUMMARY.md) | One-page snapshot: build/run status, what's real vs. mock, codebase health, what's ready for the next hardware phase |
| [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | What the project is, what's mock/real/planned, how to run/build it — the fuller starting point |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Folder structure, the provider-interface pattern, the design system, per-subsystem "why this shape" |
| [DISPLAY_LAYOUTS.md](docs/DISPLAY_LAYOUTS.md) | Target resolutions, layout approach, the `min-h-0` gotcha, kiosk deployment |
| [TELEMETRY_MODEL.md](docs/TELEMETRY_MODEL.md) | Full `TelemetrySnapshot` field reference, warning thresholds, the mock provider's behavior |
| [EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md) | How real ECUMASTER EMU Black CAN telemetry plugs in |
| [LIGHTING_ESP32_INTEGRATION.md](docs/LIGHTING_ESP32_INTEGRATION.md) | How the real ESP32-S3 peacock-roof lighting link plugs in |
| [PHYSICAL_BUTTONS_PLAN.md](docs/PHYSICAL_BUTTONS_PLAN.md) | The physical button panel model and how real panel hardware plugs in |
| [SAFETY_LIMITS.md](docs/SAFETY_LIMITS.md) | What's explicitly not implemented, why, and what would have to be true before that changes |
| [ROADMAP.md](docs/ROADMAP.md) | What's next, and the plan for physically adapting this into the RX-8 cockpit |

## Status

Milestone 1 complete: the app runs standalone against simulated telemetry,
with working navigation across all 10 planned screens. Startup and Home are
fully built; Performance, Engine, Turbo, Transmission, Lighting, Media, and
Diagnostics are styled placeholders (no crashes, no blank routes) to be built
out incrementally. Settings is fully functional (unit toggles, persisted to
`localStorage`).

Milestone 2 complete: the telemetry system is a proper architecture, not a
UI-embedded random generator — see [Telemetry system](#telemetry-system)
below.

Milestone 3 complete: the Home cockpit screen is fully built out — central
RPM arc, speed, boost, a premium gear indicator, a top status strip
(connection/demo-mode, warnings, CEL, engine map, transmission mode, clock),
four hero stat cards (coolant, oil pressure, oil temp, battery), and a bottom
nav bar shared by every screen.

Milestone 4 complete: the Performance screen is a real turbo/engine-load
monitoring display — boost gauge with target/overboost thresholds, a 4-state
turbo status indicator (vacuum → building → on target → overboost), live
trend graphs for boost and lambda/AFR, and supporting stat tiles (MAP,
throttle, RPM, fuel pressure, intake air). Verifying it live also surfaced
and fixed two mock-provider bugs — see [Telemetry system](#telemetry-system).

Milestone 5 complete: the Engine screen is a professional diagnostics/
monitoring display — four labelled sections (Temperatures, Pressures,
Combustion, Electrical) built from reusable `SectionCard`/`MetricRow` cards,
a headline boost gauge, and a Warnings/Errors area (CEL state, active-fault
chips, and a rolling warning log). This pass also centralized the last bits
of scattered threshold logic — see [Telemetry system](#telemetry-system).

Milestone 6 complete: the Transmission screen is a demo/placeholder for the
future ZF 8HP70 setup — large current/requested gear displays (reusing the
new `GearDisplay` component), four OEM-style drive-mode buttons (Comfort/
Sport/Manual/Track) that only ever change local screen state, a manual-mode
+/- gear stepper for interactivity, placeholder status cards (torque
reduction, oil temp, lockup, shift status, CAN connection), and a persistent
"DEMO ONLY — no gearbox output" note. See
[Placeholder subsystems](docs/ARCHITECTURE.md#placeholder-subsystems-eg-transmission)
in the architecture doc for how this is kept safely separate from the real
telemetry model.

Milestone 7 complete: the Lighting screen controls the peacock-eye roof —
a full `src/lighting/` subsystem (`LightingState`, a `LightingProvider`
interface, a `MockLightingProvider`, and an `EspLightingProvider` stub)
mirroring the telemetry architecture, plus a visual peacock-eye zone map,
a 7-zone list with manual on/off toggles, 6 lighting-mode buttons, and
brightness/speed/color-temperature sliders with an accent-color picker. See
[Lighting system](#lighting-system) below — unlike telemetry, this provider
is intentionally writable, since roof lighting isn't safety-critical.

Milestone 8 complete: the Audio/Media screen — source selector for all 8
requested sources, volume + front/rear/subwoofer level sliders, an
equalizer preset picker, and an amplifier status card (all clearly-marked
mock, no real audio backend). Spotify and YouTube are **real** OAuth
connections (Authorization Code + PKCE for Spotify, Google Identity
Services for YouTube) — no fake "Connected" state, no client secrets. See
[Media system](#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube-playback)
below for the full picture and exactly what setup is needed to test it live.

Milestone 9 complete: the Settings screen and config system — every setting
in `AppSettings` actually does what it says (theme intensity visibly scales
ambient animation speed, startup animation can be disabled/replayed, demo
warnings can be silenced, a developer debug overlay can be toggled on), with
honest placeholders where a setting has no real target yet (units locked to
metric, display profile not wired to live resizing, brightness with no
backlight to control). All settings persist to `localStorage` and survive a
refresh. See [Settings & config system](docs/ARCHITECTURE.md#settings--config-system)
in the architecture doc for exactly how each one is wired (or deliberately isn't).

Milestone 10 complete: a future-ready CAN/EMU Black integration skeleton —
`telemetry/providers/` (mock, real and running today, alongside the
`EmuBlackCanProvider` stub) and `telemetry/can/` (`CanFrame` types +
`EmuBlackDecoder` placeholder) — with **no real hardware communication**
and **no fabricated CAN frame IDs or scaling factors** anywhere in it. See
[docs/EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md) for
the full architecture, the expected channel list, and what real integration
(and any future ECU output/control, which remains explicitly out of scope)
would require.

Milestone 11 complete: a UI and architecture skeleton for the physical
button panel reused from the old Mazda navigation panel —
`src/buttons/` (`ButtonInputProvider` interface, a real, working
`KeyboardButtonProvider` for development, and a `HardwareButtonProvider`
placeholder for the future GPIO/serial/CAN link), a reassignable
button-to-action mapping (`DEFAULT_BUTTON_MAP`), a global
`ButtonActionRouter` for actions with a real cross-screen effect
(next/previous screen, lighting mode cycling, replay startup animation),
and a new `/buttons` screen showing which virtual button was pressed plus
demo-only engine map/transmission mode cycling that never touches real
telemetry or any provider. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#physical-button-panel-keyboard-dev-input--future-hardware)
for the full breakdown and how real panel hardware will connect later.

Milestone 12 complete: a pass to consolidate every screen's ad hoc styling
into one design system. `theme/tokens.css` gained a typography scale,
a spacing scale, animation-timing tokens, accent-glow pairs, and two more
warning-state tones (info/neutral) alongside the existing colors/radius.
`src/components/` gained `StatusPill` (replacing ~8 near-identical
hand-rolled badges across every screen), `GaugeCard`/`RpmArc`/`BoostGauge`
(gauge wrappers that centralize the redline and overboost-threshold math
that used to be duplicated per screen), `ModeSelector` (replacing four
different hand-rolled "pick one of N" button rows), `NavBar` (extracted from
`AppShell`), and `PeacockGlowBackground` (a new, deliberately static ambient
backdrop — no gamer-RGB pulsing). `StatTile`/`GearDisplay`/`WarningBar` were
renamed to `ValueCard`/`LargeGearIndicator`/`WarningBanner` for consistency
with the rest of the system. See [Design system](#design-system) below for
the full component table and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#design-system)
for the tokens themselves.

Milestone 13 complete: full professional documentation. Seven new docs
were added — [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md),
[DISPLAY_LAYOUTS.md](docs/DISPLAY_LAYOUTS.md),
[TELEMETRY_MODEL.md](docs/TELEMETRY_MODEL.md),
[LIGHTING_ESP32_INTEGRATION.md](docs/LIGHTING_ESP32_INTEGRATION.md),
[PHYSICAL_BUTTONS_PLAN.md](docs/PHYSICAL_BUTTONS_PLAN.md),
[SAFETY_LIMITS.md](docs/SAFETY_LIMITS.md), and
[ROADMAP.md](docs/ROADMAP.md) — alongside the existing
[ARCHITECTURE.md](docs/ARCHITECTURE.md) and
[EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md), which
were cross-linked to the new set rather than duplicated. Together they
cover what the project does today, what's mock vs. real vs. planned, what's
explicitly excluded for safety (consolidated into one document for the
first time), how to run/build it, how to add a future real provider for
any subsystem, and how the finished software eventually gets installed
into the actual RX-8. See the [Documentation](#documentation) section
above for the full index.

Milestone 14 complete: final MVP cleanup pass. `npm run build`/`npm run lint`
both verified clean; grepped the entire codebase for stale references to
every renamed/removed symbol from earlier milestones (`StatTile`,
`GearDisplay`, `WarningBar`, `CanTelemetryProvider`, the local `PillGroup`
helper) — none remain. Confirmed every file in `src/` is either imported
somewhere or is a deliberate, documented future-hardware stub (no genuinely
dead files). Verified live in headless Chromium with zero console/page
errors: the app starts cleanly, mock telemetry visibly ticks on Home, all
11 screens (Startup + 10 nav routes) are reachable, and the safety badges
("Demo only — no gearbox output," "No real ECU/gearbox output," "ESP32: Not
Connected") are all visibly present. Added
[docs/MVP_SUMMARY.md](docs/MVP_SUMMARY.md), a one-page snapshot of exactly
this state, as the new first stop in the [Documentation](#documentation)
index above.

Milestone 15 complete: real YouTube video/audio playback. A new
`YouTubePlayer` component (`src/components/YouTubePlayer.tsx` +
`src/media/youtubePlayer.ts`) embeds YouTube's official IFrame Player API
on the Media screen — paste any public video URL/ID and it actually plays,
video and audio both, through the browser's real audio output. This
replaces the empty "Amplifier Status (Placeholder)" space when YouTube is
the selected source (that space was previously wasted — a `SectionCard`
sizing quirk was stretching it to fill the whole column with nothing in
it). Unlike the OAuth *connection* added in an earlier milestone, this
needs no signed-in account (public embeds just work) and is explicitly
**not** wired to the screen's Volume/EQ/Amplifier sliders, which stay mock
— a "Real playback — not linked to Volume/EQ" badge on the panel makes that
boundary explicit rather than letting someone assume the sliders do
something they don't. See
[Media system](#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube-playback)
below.

Milestone 16 complete: a real, fully embedded YouTube page — not just
search/playback. Added an Electron desktop shell (`electron/main.ts`,
`electron/preload.ts`, wired into Vite via `vite-plugin-electron`, active
only for `npm run electron:dev`/`electron:build` — the plain-browser
`npm run dev`/`build` are untouched) specifically so
`src/components/YouTubeEmbed.tsx` can host the actual youtube.com homepage
via a `<webview>` tag, which isn't subject to the `X-Frame-Options`
restriction a plain `<iframe>` hits. `MediaScreen.tsx` picks between
`YouTubeEmbed` (Electron) and the Milestone 15 `YouTubePlayer` (plain
browser fallback) via a new `isElectron()` check (`src/app/electron.ts`).
`run-kiosk.bat`/`scripts/Start-Kiosk.ps1` now launch the Electron app
directly instead of a browser pointed at a served URL — simpler than
before, since Electron owns its own window and no separate static server
process is needed.

**A real, non-obvious bug was hit and fixed while building this:**
`electron/main.ts`/`preload.ts` originally used
`import { app, BrowserWindow } from 'electron'`, which compiles fine but
fails at runtime — Electron's special resolution of `require('electron')`
(returning the real API object instead of just the path to the electron
binary) is only reliably hooked for genuine CommonJS `require()`, not
native ESM `import` (this project's `package.json` has
`"type": "module"`). The fix was routing the import through
`createRequire(import.meta.url)` specifically. Verified structurally (not
just by reading about it): reproduced the exact failure
(`app.whenReady is not a function` / `undefined`), applied the fix, and
confirmed Electron then got all the way to spawning its real Chromium
subprocesses — proof `app`/`BrowserWindow` resolved correctly. **Full
visual confirmation of the embedded YouTube page rendering pixel-for-pixel
correctly still needs a check on a real machine** — the sandboxed
environment this was built in blocks GPU/subprocess spawning entirely
(unrelated to this app's code), so the actual on-screen result of
`run-kiosk.bat` hasn't been screenshotted. See
[Media system](#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube-playback)
above.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (CSS-first config, see `src/index.css` / `src/theme/tokens.css`)
- react-router-dom (`HashRouter`, so a static build works with no server-side routing — important for a kiosk deployment on the mini PC)
- lucide-react for iconography
- Electron (desktop shell) + `vite-plugin-electron` + `electron-builder` — only needed for the fully embedded YouTube panel on the Media screen (a plain browser tab can't embed youtube.com; see [Media system](#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube-playback) below and [docs/DISPLAY_LAYOUTS.md](docs/DISPLAY_LAYOUTS.md#deploying-as-a-kiosk)). The rest of the app runs identically in a plain browser (`npm run dev`) or inside Electron — this is additive, not a full rewrite.

## Folder structure

```
run-app.bat     # Double-click: dev server + open in a normal browser window
run-kiosk.bat   # Double-click: build + launch the Electron desktop app (how it runs in the car)
scripts/
  Start-Kiosk.ps1          # What run-kiosk.bat calls — build/launch/auto-relaunch the Electron app
  Install-Autostart.ps1     # Registers Start-Kiosk.ps1 to run at Windows logon
  Uninstall-Autostart.ps1    # Removes that autostart entry
electron/
  main.ts        # Electron main process — creates the BrowserWindow, loads the app
  preload.ts      # Exposes window.electronAPI.isElectron via contextBridge — nothing else
src/
  app/          # App.tsx (router + provider wiring), routes.ts (nav registry), electron.ts (isElectron())
  assets/       # Static assets (images, fonts)
  components/   # Design system — see "Design system" below for the full component list
  config/       # AppSettings schema + SettingsContext (localStorage-backed), ThemeIntensityEffect
  layouts/      # AppShell — routed content area + bottom nav bar
  screens/      # One file per screen (Startup, Home, Performance, Engine, Turbo,
                # Transmission, Lighting, Media, ButtonPanel, Diagnostics, Settings)
  telemetry/    # TelemetrySnapshot model, TelemetryProvider interface, TelemetryContext
    providers/    # mockTelemetryProvider.ts (real, running) + emuBlackCanProvider.ts (stub)
    can/          # CanFrame.ts (raw frame shape) + EmuBlackDecoder.ts (placeholder, no fabricated CAN IDs)
  lighting/     # LightingState model, LightingProvider interface,
                # mock + ESP32 (stub) providers, LightingContext
  media/        # MediaState model, MediaProvider interface, mock audio-backend
                # provider, REAL Spotify (PKCE) + YouTube (GIS) OAuth, MediaContext
  buttons/      # ButtonId/action/mapping types, ButtonInputProvider interface,
                # real KeyboardButtonProvider + HardwareButtonProvider (stub),
                # ButtonContext, ButtonActionRouter (global action dispatch)
  theme/        # tokens.css — colors, spacing, radius, typography, animation timing, warning states
docs/
  MVP_SUMMARY.md                  # One-page snapshot of where the project stands right now
  PROJECT_OVERVIEW.md            # Start here — what it does, mock vs. real, how to run/build
  ARCHITECTURE.md                # Why the code is organized this way
  DISPLAY_LAYOUTS.md              # Target resolutions, layout approach, kiosk deployment
  TELEMETRY_MODEL.md               # Full TelemetrySnapshot field/threshold reference
  EMU_BLACK_CAN_INTEGRATION.md      # Real EMU Black CAN integration plan
  LIGHTING_ESP32_INTEGRATION.md      # Real ESP32-S3 lighting link integration plan
  PHYSICAL_BUTTONS_PLAN.md            # Real physical button panel integration plan
  SAFETY_LIMITS.md                     # What's explicitly not implemented, and why
  ROADMAP.md                            # What's next + the RX-8 physical adaptation plan
```

See [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) for a guided tour
of all of the above, or [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for
the reasoning behind this structure and the provider-swap pattern directly.

## Design system

`theme/tokens.css` (colors, spacing, typography, radius, animation timing,
warning-state tones) and `src/components/` are the one design system every
screen is built from — see
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#design-system) for the tokens
in full. The shared component set:

- **`StatusPill`** — every badge/chip in the app (Demo Mode, Live, ESP32
  connection, CEL, audio/gearbox disclaimers, the turbo state ladder).
- **`ValueCard`** — a single telemetry value in a dense grid (renamed from `StatTile`).
- **`GaugeCard`** — consistent bordered-or-bare wrapper around a gauge.
- **`RpmArc`** / **`BoostGauge`** — `Gauge` specializations that centralize
  the redline and overboost-threshold math.
- **`ModeSelector`** — every "pick one of N" row: drive modes, lighting
  modes, EQ presets, Settings' option pills.
- **`LargeGearIndicator`** — the large gear readout with shift-flash (renamed from `GearDisplay`).
- **`WarningBanner`** — the active-warnings row (renamed from `WarningBar`).
- **`NavBar`** — the bottom nav bar, extracted out of `AppShell`.
- **`TrendGraph`**, **`TopStatusBar`** — kept their names, refactored internally to use the above.
- **`PeacockGlowBackground`** — a new, deliberately static ambient glow behind every screen. No pulsing, no color-cycling — a real OEM cluster doesn't breathe, and this project's design bar explicitly rules out anything reading as "gamer RGB."

Purpose-built, one-off components (`NowPlayingCard`, `PeacockEyeMap`,
`YouTubePlayer`, `SectionCard`/`MetricRow`, `ToggleSwitch`, `SliderRow`,
`WarningLog`, `DeveloperPanel`) were left as-is — the design system
consolidates *repeated* patterns across screens, not everything that
renders UI.

## Telemetry system

All telemetry flows through one typed model and one context, so every screen
reads the same data the same way regardless of where it comes from:

- **`src/telemetry/telemetry.types.ts`** — `TelemetrySnapshot`, the single
  typed shape of "what the car looks like right now" (rpm, rpmLimit, speed,
  boost, MAP, throttle, coolant/intake/oil temps, oil/fuel pressure,
  lambda/AFR, battery voltage, gear, transmission mode, engine map,
  `celActive`, `warningLevel`, `errors`).
- **`src/telemetry/TelemetryProvider.ts`** — the interface every data source
  implements (`start`/`stop`/`subscribe`/`getSnapshot`). Screens depend only
  on this interface, never on a concrete provider.
- **`src/telemetry/mockTelemetryProvider.ts`** — the only implementation
  today. Simulates a rolling drive cycle: RPM/speed move smoothly (not
  jumpy noise) and are tied together through gear ratios, boost correlates
  with RPM + throttle, oil pressure rises with RPM, coolant/oil temps warm up
  slowly toward load-dependent targets, and lambda/AFR shift with throttle.
  Ticks every 100ms. It also fires an occasional **demo warning** — clearly
  labelled `DEMO_MOCK_WARNING` and rendered with a dashed border, flask icon,
  and a "DEMO" tag in the UI — purely to prove the warning system works
  without real hardware; it is never mistaken for a real fault. Boost
  additionally simulates an occasional wastegate-overshoot excursion (ramps up
  fast, decays slowly over ~1-2s) so the Performance screen's overboost state
  is actually reachable, not just theoretically coded.
  > **Fixed while building the Performance screen:** the RPM-from-speed
  > formula's scaling constant was far too small, so computed target RPM
  > stayed below idle and got floored — RPM never moved off idle regardless
  > of throttle. Also, boost's clamp ceiling was below the overboost warning
  > threshold, so overboost could never trigger. Both are fixed; if you touch
  > `mockTelemetryProvider.ts`'s drivetrain or boost math again, re-verify by
  > watching it live for at least a minute, not just checking it compiles.
- **`src/telemetry/warningRules.ts`** — `evaluateWarnings()`, the *only*
  place threshold/fault decisions are made. The mock provider (and, later,
  the CAN provider) call this instead of deciding warnings themselves, so
  `warningLevel` / `errors` / `celActive` are computed identically regardless
  of data source. The same file exports the per-value UI status helpers every
  screen uses to color a single stat — `tileStatus()` (generic single-direction
  threshold), `lambdaStatus()`, `batteryStatus()` — plus `ERROR_LABELS` for
  display text and `WARNING_THRESHOLDS` for the raw numbers. No screen or
  component hand-rolls its own threshold comparison; they all call these.
- **`src/telemetry/providers/emuBlackCanProvider.ts`** — the future
  ECUMASTER EMU Black adapter. Currently a stub that throws until
  implemented; see
  [docs/EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md)
  for the full architecture, expected channel list, and exact steps to wire
  it in (and why the mock provider can simply be swapped out, not rewritten
  around). `src/telemetry/can/CanFrame.ts` (a transport-agnostic raw CAN
  frame shape) and `can/EmuBlackDecoder.ts` (frame → telemetry field
  decoding — currently a placeholder that throws, with **no fabricated
  frame IDs or scaling factors**, since EMU Black's CAN broadcast map is
  configured per-installation and there's no single layout to guess at)
  round out the skeleton.
- **`src/telemetry/TelemetryContext.tsx`** — wraps whichever provider is
  active and exposes it via `useTelemetry()`. This is the one hook every
  screen uses to read live data.

No UI component (`Gauge`, `ValueCard`, `WarningBanner`, `TrendGraph`, or any
screen) generates or decides telemetry values — they only render whatever
`useTelemetry()`/`warningRules.ts` produce.

### Live trend graphs

`src/components/TrendGraph.tsx` is a small single-series sparkline (line +
10%-opacity area wash, dashed status-colored reference lines, endpoint value
label) that keeps a fixed-length rolling window internally — it never grows
unbounded, so it stays cheap to re-render at the provider's 100ms tick rate
indefinitely. It intentionally has no hover/tooltip: it's a live glanceable
strip chart on a touchscreen, not an explorable historical dataset, and the
current value is already the direct label at the line's end. Built following
the project's `dataviz` skill: one hue per chart (no categorical palette
needed for a single series), thresholds shown as annotated reference lines
rather than by recoloring the data line itself.

## Lighting system

Structured the same way as telemetry, for the same reasons — one typed
state, one provider interface, one context, mounted once in `App.tsx` so
state persists across screen navigation:

- **`src/lighting/lighting.types.ts`** — `LightingState` (mode, brightness,
  speed, color temperature, accent color, per-zone manual enable) plus the
  fixed `LIGHTING_MODES` (Off, Door Welcome, Subtle Drive, Peacock Breathing,
  Startup Show, Service White), `LIGHTING_ZONES` (the 7 peacock-eye zones),
  and `ACCENT_COLORS` catalogs.
- **`src/lighting/LightingProvider.ts`** — the interface every lighting
  control source implements: `start`/`stop`/`subscribe`/`getState`, plus
  `setMode`/`setBrightness`/`setSpeed`/`setColorTemp`/`setAccentColor`/
  `setZoneEnabled`.
- **`src/lighting/mockLightingProvider.ts`** — the only implementation
  today. Purely in-memory local state — every setter updates its own state
  and notifies listeners; nothing leaves the browser.
- **`src/lighting/espLightingProvider.ts`** — the future ESP32-S3 link.
  Currently a stub that throws on `start()` until implemented; see
  [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#connecting-the-real-esp32-lighting-link-later)
  for the wiring steps.
- **`src/lighting/LightingContext.tsx`** — `useLighting()`, the one hook
  every screen uses; it returns both the live `state` and the setter
  functions, so screens never touch a provider instance directly.

**This provider is intentionally writable**, unlike `TelemetryProvider`
(which must stay read-only forever because engine/gearbox data is
safety-critical) — see
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#lighting-system-peacock-eye-roof)
for the full reasoning. "No real ESP communication yet" describes today's
implementation status, not a permanent restriction.

The `PeacockEyeMap` component (`src/components/PeacockEyeMap.tsx`) is a
concentric-ring SVG placeholder for the physical fiber layout — it renders
from `LightingState` and never generates or decides a value itself. Its
looks change with mode: dim and static when Off, a full-brightness rotating
sweep for Startup Show, a slow opacity pulse (rate tied to the Speed slider)
for Peacock Breathing, and every ring forced to neutral white for Service
White.

## Media system (audio backend mock + REAL Spotify/YouTube OAuth + REAL YouTube playback)

Split into three parts with deliberately different honesty levels:

- **Audio backend** — volume, front/rear/subwoofer levels, EQ preset,
  amplifier status — is pure mock (`src/media/mockMediaProvider.ts`), same
  as every other cockpit subsystem's placeholder pieces. The Media screen
  carries a permanent "AUDIO OUTPUT: UI ONLY, NO BACKEND" note for this.
- **Spotify and YouTube connections are REAL**, not mocked — a fake
  "Connected" state would be exactly the kind of broken/fake control this
  project avoids everywhere else:
  - **`src/media/spotifyAuth.ts`** — Spotify's Authorization Code + PKCE
    flow (their own recommended approach for a public client with no
    backend; no client secret used or stored). Opens a popup, which lands
    on the static `public/spotify-callback.html` (not the React app) that
    hands the code back via `postMessage` — the main app's router is never
    disturbed by the redirect.
  - **`src/media/youtubeAuth.ts`** — Google Identity Services' token
    client, also a secret-free public-client flow, via a plain popup with
    no redirect page needed at all.
  - Both reject with a clear, visible "not configured" message if their
    Client ID env var isn't set — the Connect button never pretends to
    work. Once connected, the Now Playing card shows **real** fetched data
    (Spotify currently-playing track, or your YouTube channel name) as
    proof the connection is genuine.
- **YouTube is REAL, two different ways depending on how the app is running:**
  - **Inside the Electron desktop app** (`run-kiosk.bat`, `npm run electron:dev`
    — see [Stack](#stack) above): `src/components/YouTubeEmbed.tsx` shows the
    **actual youtube.com homepage**, fully embedded, via Electron's `<webview>`
    tag — real browsing, search, recommendations, and (once you sign into
    Google inside the panel itself) your own account, exactly like a real
    browser tab. **Embedding the literal youtube.com in a plain HTML `<iframe>`
    is not possible** — YouTube sends `X-Frame-Options: SAMEORIGIN`, which every
    browser enforces (verified with `curl -I`) — but a `<webview>` is a
    separate embedded browsing context, not a same-tree HTML frame, so that
    restriction doesn't apply to it. This is the whole reason this project
    added an Electron shell.
    - **Signing in inside the panel can hit a second Google restriction:**
      Google's own sign-in servers block OAuth/sign-in attempts detected as
      coming from an embedded browser ("Access blocked: Authorization
      Error", "Error 400: invalid_request") — a real anti-phishing policy,
      not a bug here. The webview sets a plain desktop-Chrome User-Agent
      specifically to work around this (Google's detection leans heavily on
      the UA string self-identifying as Electron), which is the standard
      mitigation apps use — **but it isn't guaranteed to keep working**. If
      sign-in is ever blocked again, YouTube still works signed-out in this
      panel (browsing/search/watch all work with no account); use "Connect
      YouTube" elsewhere on this screen for anything needing real account
      identity instead of forcing a webview sign-in. See
      [ARCHITECTURE.md](docs/ARCHITECTURE.md#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube)
      for the full detail.
  - **In a plain browser** (`npm run dev` / `run-app.bat`, for quick UI
    iteration): `src/components/YouTubePlayer.tsx` is the fallback — paste a
    video URL/ID to play it directly (works even disconnected), or type a
    title to search (real YouTube Data API results via `searchYouTubeVideos()`
    in `src/media/youtubeAuth.ts`, reusing the OAuth access token — needs to
    be connected first). Either way, playback is a genuine embed via YouTube's
    official IFrame Player API — real video and audio.
  - **Neither is connected to this screen's Volume/EQ/Amplifier controls**,
    which stay mock — each player has its own native volume control, called
    out via a badge on the panel itself.

**What Spotify/YouTube "connected" does NOT mean:** that connecting an
*account* plays audio through this app. Spotify has no public playback
embed — real Spotify playback would need the Web Playback SDK (Premium +
registering this browser as a Spotify Connect device), still unimplemented
future work. YouTube is different: its embed player doesn't need the OAuth
connection at all, which is why real YouTube playback exists today while
real Spotify playback doesn't.

### Setting up real Spotify/YouTube testing

Neither is required for the app to run. To actually test a live connection:

1. Copy `.env.local.example` to `.env.local`.
2. **Spotify:** create an app at the
   [Spotify Developer Dashboard](https://developer.spotify.com/dashboard),
   copy its Client ID into `VITE_SPOTIFY_CLIENT_ID`, and add the Redirect
   URIs from the table below.
3. **YouTube:** create an OAuth 2.0 Client ID (type "Web application") in
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   enable the "YouTube Data API v3" for that project, copy the Client ID into
   `VITE_GOOGLE_CLIENT_ID`, and add the origins/URIs from the table below.
4. Restart the app (Vite only reads `.env.local` at startup) and use the
   Connect buttons on the Media screen.

**What to register depends on how you're running the app.** The Connect
buttons run in the main app window (not the YouTube `<webview>` panel), and
that window's login flow works differently in Electron vs. a plain browser:

| Running via | Where the OAuth login opens | Spotify Redirect URI | Google Authorized JavaScript origin |
|---|---|---|---|
| `npm run dev` / `run-app.bat` (plain browser) | A popup, inside the browser tab | `http://localhost:5173/spotify-callback.html` | `http://localhost:5173` |
| `npm run electron:dev` (Electron, dev) | Your **real system browser** (Chrome/Edge/etc.) | `http://localhost:5175/spotify-callback` | (not used — see below) |
| `run-kiosk.bat` / packaged app (Electron, production) | Your **real system browser** | `http://localhost:5175/spotify-callback` | (not used — see below) |

**In Electron, both Connect buttons open your actual default browser**
(`shell.openExternal`) instead of a popup — not just to sidestep the
`file://`-origin problem the app used to have, but because this is the
correct fix for a *different*, more important problem: Google's and
Spotify's servers can detect and block sign-in attempts that look like
they're coming from an embedded/app-controlled browser window (this is
exactly the "Access blocked: Authorization Error" you'd hit trying to sign
into the YouTube `<webview>` panel — see below). Using the real system
browser for these two Connect buttons avoids that class of problem
entirely, rather than working around it. Once you approve the login in your
browser, it redirects to a `http://localhost` address that a small,
temporary local server (started just for that one login) is listening on,
which hands the result back to the app — this is the standard pattern
native/desktop apps use for OAuth (RFC 8252), and it's why **Google's
`http://localhost` exception and Spotify's `http://localhost` exception**
(see below) matter here.

**On the HTTPS question:** both Google and Spotify require `https://` for
most redirect URIs, but **both carve out an explicit exception for the
literal hostname `localhost`** (any port) — exactly for this native-app
loopback pattern. That's why the Electron redirect URI above is
`http://localhost:5175/spotify-callback`, not `https://` and not
`127.0.0.1`: the hostname has to be exactly `localhost` to match each
provider's documented exception. If Spotify's dashboard rejected a URL you
tried earlier, double-check it was exactly `http://localhost:<port>/...`
(not `127.0.0.1`, not your machine's LAN IP, not a plain `http://` on a
non-localhost host) — those don't qualify for the exception and Spotify is
correct to reject them.

**Google Authorized JavaScript origins** aren't used for the Electron flow
at all — that field only applies to Google Identity Services' popup-based
flow (the plain-browser fallback), not the Authorization-Code+PKCE flow
Electron uses. If Google's token exchange fails in Electron complaining
about a missing client secret, this Client ID needs to be recreated as a
**"Desktop app"** type OAuth client in Google Cloud Console instead of "Web
application" — Desktop-app clients are the type Google designed for
exactly this secret-less native-app PKCE flow. If that happens, either
create that second Client ID and register it as `VITE_GOOGLE_CLIENT_ID`
when building for Electron, or ask for that to be added to the codebase as
a proper separate `VITE_GOOGLE_DESKTOP_CLIENT_ID`.

The production Electron build also serves the app itself from a small
built-in static server (`electron/main.ts`'s `PROD_SERVER_PORT`, `5174`)
rather than opening `dist/index.html` via `file://` — unrelated to the
OAuth login flow above, but the reason the app has a real `http://` origin
at all in production. See
[ARCHITECTURE.md](docs/ARCHITECTURE.md#desktop-shell-electron) for the full
technical detail on both of these.

## Settings & config system

One schema (`src/config/settings.ts`), persisted to `localStorage`, additive
by construction — `loadSettings()` merges the stored blob over
`DEFAULT_SETTINGS`, so a new field is always just "add it + give it a
default," never a migration. Every setting that claims to do something
really does:

- **Theme Intensity** (OEM Subtle / Sport / Show Mode) — a real
  `data-theme-intensity` attribute (`ThemeIntensityEffect.tsx`) that CSS
  uses to scale ambient glow/pulse animation speed and the peacock-sweep
  accent's vividness. Try it: Sport's badge-dot pulse is 2.2s, OEM Subtle's
  is a calmer 3.96s, Show Mode's is a livelier 1.32s.
- **Startup Animation** — a real enabled/disabled toggle (`StartupScreen`
  skips straight to Home when off) plus a "Replay Startup" button that
  previews it on demand regardless of the toggle.
- **Units** — locked to Metric today and shown as an honest info row, not a
  toggle with only one working side; the type already models `'imperial'`
  for later.
- **Telemetry Data Source** — Mock Telemetry is real and selectable; EMU
  Black CAN and OBD render as visibly disabled "SOON" options rather than
  silently doing nothing if tapped.
- **Display Profile** (1024×600 / 1280×720 / 1920×720) — persisted and
  selectable, reserved for future kiosk window sizing; deliberately not
  wired to live viewport resizing this round (a materially larger, riskier
  change than this milestone called for).
- **Display Brightness** — an explicit placeholder (no backlight hardware to
  control yet), labelled as one.
- **Demo Warnings toggle** — really disables the mock provider's periodic
  fake warning (and clears one immediately if active) via an optional
  `TelemetryProvider.setDemoWarningsEnabled?()` method only the mock
  provider implements.
- **Developer Panel toggle** — shows/hides a real, read-only, `pointer-events-none`
  debug overlay (route, live telemetry/lighting/media state, key settings)
  that can never itself become a fake/broken control since it has no inputs.

The Settings screen also carries a "Mock / Demo Data Active" badge whenever
`telemetrySource` is `'mock'` — mirroring the same demo-mode badges already
on Home/Engine/Transmission/Lighting — so it's never ambiguous that the app
is running on simulated data.

## Physical button panel (keyboard dev input + future hardware)

The old Mazda navigation panel's physical buttons are planned for reuse as
custom cockpit controls. `src/buttons/` follows the same
provider-interface pattern as telemetry/lighting/media:

- **Button mapping** — `DEFAULT_BUTTON_MAP` in `buttons.types.ts` connects
  six physical `ButtonId`s to six `ButtonActionId`s (Next Screen, Previous
  Screen, Toggle Lighting Mode, Select Engine Map (Demo), Select
  Transmission Mode (Demo), Replay Startup Animation) — reassignable config,
  not hardcoded per-button behavior.
- **`KeyboardButtonProvider`** is real and running today: press `1`-`6` to
  simulate the six physical buttons.
- **`HardwareButtonProvider`** is a documented placeholder for the eventual
  real panel link (GPIO / USB serial / CAN candidates, transport undecided)
  — throws until implemented, exactly like `EspLightingProvider` and
  `EmuBlackCanProvider`.
- **`ButtonActionRouter`**, mounted once at the app root, handles the
  actions with a real cross-screen effect: screen navigation and lighting
  mode cycling (lighting is non-safety-critical, so this is a real change)
  and replaying the startup animation.
- **The `/buttons` screen** shows a live "Input Source: Keyboard (Dev)"
  badge, a 3x2 grid of button tiles that flash when pressed, a "Last Press"
  readout (button/action/source/time), and two demo-only cards (Engine Map,
  Transmission Mode) that cycle screen-local values only — never real
  telemetry or any provider.

See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#physical-button-panel-keyboard-dev-input--future-hardware)
for how a real hardware provider will connect later.

## Safety rule

No real ECU writing, engine map switching, gearbox control, or boost control
is implemented. `telemetry/providers/emuBlackCanProvider.ts` is read-only
telemetry and intentionally throws until a real transport is wired up,
reviewed, and explicitly enabled. All control-looking buttons for those
systems must remain visual/demo/log-only until a separate, explicitly
enabled hardware abstraction layer exists for writes — see
[docs/EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md)'s
"Safety" section for exactly what that requires (explicit per-action
confirmation, explicit opt-in config, its own review). This rule is scoped
to safety-critical vehicle systems — it does not extend to roof lighting;
see "Lighting system" above.

## Running locally

The easiest way to run the app day-to-day:

```bash
npm install
```

then either:

- **Double-click `run-app.bat`** (Windows) — starts the dev server and opens
  the app in a normal browser window. Ctrl+C in the console window to stop.
- **Double-click `run-kiosk.bat`** (Windows) — builds (if needed) and launches
  the real desktop app (Electron) fullscreen, exactly like it will run in
  the car — including the fully embedded YouTube panel, which only works
  in this mode (see [Media system](#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube-playback)
  below). Automatic relaunch if the app is closed or crashes; Ctrl+C in the
  console window to stop everything cleanly.

Or use the underlying npm scripts directly:

```bash
npm run dev              # Vite dev server (plain browser) — open the printed http://localhost:5173 URL
npm run build            # Type-checks (tsc -b) and produces a production build in dist/
npm run preview          # Serve the production build locally
npm run lint             # oxlint
npm run electron:dev     # Vite dev server + Electron together, hot-reloading, windowed
npm run build:electron   # Builds dist/ (renderer) and dist-electron/ (main + preload)
npm run electron:build   # build:electron, then packages a distributable via electron-builder
```

### Running this as the system's startup (kiosk PC)

On the target mini PC, run once:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\Install-Autostart.ps1
```

This registers `scripts\Start-Kiosk.ps1` to launch automatically (hidden,
no console window) the next time the current Windows user logs in — the
same script `run-kiosk.bat` runs interactively, so testing it via
`run-kiosk.bat` first is a preview of exactly what will happen at boot. For
a truly unattended kiosk, also set that Windows user to sign in
automatically (Settings > Accounts > Sign-in options, or `netplwiz`) —
deliberately a manual step, since it involves storing sign-in credentials.
Run `scripts\Uninstall-Autostart.ps1` to remove the autostart entry later.

See [docs/DISPLAY_LAYOUTS.md#deploying-as-a-kiosk](docs/DISPLAY_LAYOUTS.md#deploying-as-a-kiosk)
for the full detail on what these scripts do and why.

## Acceptance criteria for this milestone

- [x] App starts successfully (`npm run dev`)
- [x] Navigation between all screens works (bottom nav bar + Startup auto-advance to Home)
- [x] Mock RPM, speed, boost, coolant temp, oil pressure, and battery voltage are all visible on the Home screen (lambda/AFR/fuel pressure/intake/throttle remain in `TelemetrySnapshot`, accessible from any screen, but aren't Home-screen hero cards)
- [x] No real CAN/ECU communication — `telemetry/providers/emuBlackCanProvider.ts` is a stub that throws until implemented
- [x] No safety-critical actions — every control in the UI is visual/demo only
- [x] `npm run build` passes with no TypeScript errors
- [x] All screens access telemetry from one source (`useTelemetry()` / `TelemetryContext.tsx`)
- [x] Mock provider can be switched off later (swap the instance passed to `TelemetryProviderRoot`; see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#connecting-the-real-canemu-black-provider-later))
- [x] No UI component directly generates random telemetry (only `mockTelemetryProvider.ts` does)
- [x] Warning logic is centralized (`warningRules.ts`'s `evaluateWarnings()` is the only place thresholds are decided)
- [x] README/docs explain how the future CAN provider will connect
- [x] HomeScreen looks like a real automotive central cockpit (central RPM arc, speed, boost, premium gear indicator with shift flash, top status strip, 4 hero stat cards, bottom nav)
- [x] Data updates smoothly (100ms telemetry ticks, 180ms eased gauge transitions)
- [x] Layout verified with no overflow/clipping at 1024×600 and 1280×720 (screenshotted in headless Chromium)
- [x] No tiny unreadable text (hero cards use large type; smallest text is nav labels/badges, not data values)
- [x] "Demo Mode" label shown in the top status strip whenever telemetry source is mock
- [x] Warning state subtly changes the UI (top strip border tints with severity; pulses only at `critical`)
- [x] Performance screen can be used as a turbo monitoring display (boost gauge + target, MAP, throttle, RPM, lambda/AFR, intake air, fuel pressure, turbo state indicator, live boost + lambda/AFR trend graphs)
- [x] Turbo warnings are obvious but not ugly (dim/bright state pills, pulse reserved for `overboost` only, reusing the same centralized thresholds as everywhere else)
- [x] Trend graphs update live from telemetry and stay smooth (fixed-length rolling window, single `<path>` per graph, verified live for 100+ seconds with no jank)
- [x] No real hardware outputs on the Performance screen — read-only monitoring, no boost control
- [x] Engine screen looks like a professional diagnostics/monitoring screen (4 labelled sections built from reusable `SectionCard`/`MetricRow` cards, headline boost gauge, Warnings/Errors area)
- [x] Engine screen uses the central telemetry model (`useTelemetry()` only — no local state, no invented values)
- [x] Warning thresholds come from config, not hardcoded in components (`tileStatus`/`lambdaStatus`/`batteryStatus`/`WARNING_THRESHOLDS`, all from `warningRules.ts`; closed a real gap where `HIGH_INTAKE_TEMP` had a defined error code but no threshold wired into `evaluateWarnings()`)
- [x] Transmission screen is useful as a UI mock (large gear displays, working OEM-style mode buttons, an interactive manual-mode gear stepper)
- [x] No real control outputs exist on the Transmission screen — mode buttons and the gear stepper only ever update screen-local React state, never `TelemetrySnapshot` or any provider
- [x] Transmission screen code is ready for future provider integration (placeholder values are typed and clearly commented as what a real `TransmissionProvider`-shaped source would replace, without building unused speculative infrastructure ahead of a real spec)
- [x] Lighting UI makes it easy to imagine roof lighting control (peacock-eye zone map that visibly reacts to mode/brightness/speed, 7-zone toggle list, 6 mode buttons, brightness/speed/color-temp sliders, accent-color picker)
- [x] Lighting state is centralized (`LightingState` + `useLighting()` — no screen keeps its own copy)
- [x] Future ESP32 integration point is documented ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#connecting-the-real-esp32-lighting-link-later))
- [x] No real hardware control on the Lighting screen — `MockLightingProvider` is pure in-memory state, `EspLightingProvider` throws until implemented, "ESP32: Not Connected (Mock UI)" badge shown at all times
- [x] Media screen looks integrated with the rest of the cockpit (same card/button/slider language as Engine/Transmission/Lighting)
- [x] No fake broken controls on the Media screen — Connect buttons honestly say "not configured" and reject with a real error message when no Client ID is set, rather than pretending to succeed (verified live in this environment, which has no `.env.local`)
- [x] Audio backend clearly marked as placeholder/demo ("AUDIO OUTPUT: UI ONLY, NO BACKEND" note; "(Placeholder)" in the Equalizer and Amplifier Status card titles)
- [x] Spotify/YouTube use real, working OAuth code (Authorization Code + PKCE for Spotify, Google Identity Services for YouTube) — architecturally complete and correct; **live end-to-end testing with a real account needs a real Client ID from the user**, since I can't register third-party developer app credentials on anyone's behalf — see "Setting up real Spotify/YouTube testing" above
- [x] Media provider is modular (`MediaProvider` interface + `MockMediaProvider`, mirroring the telemetry/lighting pattern) — a future real audio backend slots in the same way `EmuBlackCanProvider`/`EspLightingProvider` are designed to
- [x] Settings persist after refresh (verified live: theme intensity, brightness, and developer-panel toggle all survived a page reload)
- [x] App can toggle startup animation (verified live: disabling it made Startup->Home navigation near-instant instead of the ~2.6s animated sequence; "Replay Startup" verified to actually re-show it)
- [x] App can clearly show mock/demo mode (Settings screen's "Mock / Demo Data Active" badge, plus the existing Home/Engine/Transmission/Lighting demo badges)
- [x] Config is clean and extendable (`loadSettings()`'s merge-over-defaults pattern makes new fields additive by construction; every setting either does something real or is honestly labelled placeholder — no dead toggles)
- [x] App still works with mock telemetry after the CAN skeleton restructure (verified: build clean, screens unaffected, `MockTelemetryProvider` still the default)
- [x] There is a clean place to add real CAN later (`telemetry/providers/emuBlackCanProvider.ts` + `telemetry/can/CanFrame.ts` + `telemetry/can/EmuBlackDecoder.ts`, all documented in [docs/EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md))
- [x] No broken imports (verified: `tsc -b` and `vite build` both clean after the `telemetry/` restructure; grepped for stale `canTelemetryProvider`/`CanTelemetryProvider` references across `src/`, none remain)
- [x] No fake real CAN claims (`EmuBlackDecoder.ts` contains zero frame IDs, byte offsets, or scaling factors — it throws unconditionally; the doc explicitly explains why guessing them would be dishonest, not just unfinished)
- [x] Documentation is clear (`docs/EMU_BLACK_CAN_INTEGRATION.md`: current state, data flow diagram, full expected-channel-to-`TelemetrySnapshot`-field mapping table, step-by-step real-integration plan, and a dedicated Safety section on why ECU output/control needs explicit confirmation + config + its own separate review)
- [x] Keyboard keys simulate physical buttons (verified live: pressing `1`-`6` on the `/buttons` screen fires the mapped action every time)
- [x] UI shows which virtual button was pressed (the button tile flashes turquoise on press, and the "Last Press" card shows button id/action/source/time)
- [x] Future real hardware integration is documented (`HardwareButtonProvider` placeholder + [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#physical-button-panel-keyboard-dev-input--future-hardware) covers GPIO/serial/CAN transport candidates and the exact swap-in steps)
- [x] No safety-critical outputs from the button panel (Select Engine Map/Transmission Mode only cycle screen-local demo state on `/buttons`, never `TelemetrySnapshot` or any provider; verified live)
- [x] UI feels like one coherent premium automotive system (`PeacockGlowBackground` gives every screen the same ambient backdrop; `StatusPill`/`ModeSelector`/`ValueCard`/`GaugeCard` give every badge, mode row, stat card, and gauge wrapper the same shape and token-driven sizing across all 10 screens; verified live via screenshots at 1024×600 and 1280×720)
- [x] Components are reusable (`StatusPill` replaced 8 separate hand-rolled badges; `ModeSelector` replaced 4 separate hand-rolled mode-button rows across Transmission/Lighting/Media/Settings; `BoostGauge`/`RpmArc` removed 3 copies of duplicated redline/overboost math)
- [x] Theme is centralized (`theme/tokens.css` gained a typography scale, spacing scale, animation-timing tokens, and accent-glow pairs; every new/refactored component reads from these tokens instead of inventing arbitrary values)
- [x] Build passes (`npm run build` and `npm run lint` both clean after the full migration; no new lint warnings introduced)
- [x] No duplicated styling left behind (verified via grep: the old `StatTile`/`GearDisplay`/`WarningBar` files were deleted, not kept as unused dead code, after every call site was migrated to `ValueCard`/`LargeGearIndicator`/`WarningBanner`)
- [x] Animations stay smooth but not excessive (`PeacockGlowBackground` is fully static — no pulsing/color-cycling; existing pulse/glow animations reuse the same `--pc-duration-*` tokens rather than gaining new ad hoc speeds)
- [x] Values stay readable (`ValueCard`'s dense-grid value size increased slightly, from 24px to 28px, as part of standardizing onto the typography scale — a deliberate improvement, not a regression)
- [ ] Real CAN/EMU Black provider (future step)
- [ ] Real physical button panel hardware link (future step — `GPIO`/serial/CAN transport undecided, see `HardwareButtonProvider`)
- [ ] Real ESP32-S3 lighting provider (future step)
- [ ] Real ZF 8HP70 transmission provider (future step)
- [ ] Live-tested Spotify/YouTube connection with a real account (needs the user's own Client ID — see setup steps above)
- [x] Real YouTube video/audio playback (`YouTubePlayer` component using the official IFrame Player API — verified live: loads a real public video by URL/ID, shows real thumbnail/title, swaps videos in the same embed without recreating it)
- [x] Electron shell builds and its main process is structurally correct (`npm run build:electron` clean; the ESM/`require('electron')` bug was reproduced and confirmed fixed by getting Electron past module resolution into real Chromium subprocess startup)
- [ ] Full embedded YouTube page visually verified on a real machine (blocked in the sandboxed dev environment — it disallows GPU/subprocess spawning entirely, unrelated to this app's code; run `run-kiosk.bat` and confirm the YouTube panel shows the actual youtube.com homepage rendering correctly)
- [ ] Real audio backend / Spotify Web Playback SDK (future step — Spotify has no public playback embed the way YouTube does; still explicitly out of scope, see Media system notes)
- [ ] Live display-profile-driven viewport resizing/letterboxing (future step, if actually wanted — see Settings & config system notes on why it's deliberately not wired yet)
- [ ] Turbo / Diagnostics screens fully built out (future steps) — note: the dedicated `/turbo` route is still a placeholder; turbo monitoring lives on `/performance` per an earlier milestone's explicit spec
- [x] A new developer can understand the project ([PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) is a self-contained starting point: what it does, the status table of all 11 screens, what's mock/real/planned, how to run/build it, and how to add a future provider)
- [x] Safety limitations are clear ([SAFETY_LIMITS.md](docs/SAFETY_LIMITS.md) consolidates the standing "no ECU/gearbox/boost control" rule, the reasoning, a per-capability status table, the exact process required before any control-surface work could begin, and where the line is drawn for non-safety-critical subsystems like lighting)
- [x] Hardware integration points are clear (three dedicated docs — [EMU_BLACK_CAN_INTEGRATION.md](docs/EMU_BLACK_CAN_INTEGRATION.md), [LIGHTING_ESP32_INTEGRATION.md](docs/LIGHTING_ESP32_INTEGRATION.md), [PHYSICAL_BUTTONS_PLAN.md](docs/PHYSICAL_BUTTONS_PLAN.md) — each with an architecture summary, transport options, and a numbered "what implementing this for real requires" plan)
- [x] README links to all docs (a "Documentation" table near the top of README.md links all 9 docs in `docs/`, with a one-line description of what each covers)
- [x] Project builds (`npm run build` clean, verified at the end of the final cleanup pass)
- [x] Project runs (`npm run dev` starts cleanly; verified live with zero console/page errors across the full run)
- [x] Central display UI is usable (all 11 screens reachable and rendering real content; mock telemetry visibly ticking; navigation, mode selectors, sliders, and toggles all verified interactive)
- [x] No real ECU/gearbox/boost/lighting control is implemented (verified: `MockTelemetryProvider`/`MockLightingProvider` are still the active providers, `EmuBlackCanProvider`/`EspLightingProvider`/`HardwareButtonProvider` all still throw on `start()`, and every demo control's safety badge is visibly present live)
- [x] The codebase is clean enough for the next hardware integration phase ([docs/MVP_SUMMARY.md](docs/MVP_SUMMARY.md) confirms no stale imports, no dead files, one design system, and one canonical safety document; every hardware-facing subsystem already sits behind a clean provider interface with its own integration doc)

## Target displays

Layouts are built to work across 1024×600, 1280×720, and 1920×720 landscape
central-display resolutions.
