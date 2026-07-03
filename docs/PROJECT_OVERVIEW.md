# Project Overview

**Peacock Cockpit** is a custom central-display / infotainment / performance
dashboard for a Mazda RX-8 that has been fitted with a Toyota 2JZ turbo
engine and an ECUMASTER EMU Black standalone ECU. It replaces the car's
stock center stack with a touchscreen cockpit UI: live engine telemetry,
turbo/boost monitoring, transmission and lighting control surfaces, media,
and settings — running as a single-page web app on an in-car computer.

If you're new to this codebase, read this document first, then
[ARCHITECTURE.md](ARCHITECTURE.md) for how the code is organized.

## Who this is for

One person's real car build. The software is developed ahead of the
hardware install — every screen and data source is built and visually
verified against **simulated (mock) data** first, so the UI/UX can be
designed, reviewed, and polished before any wiring happens in the car. Real
hardware integration is added later, one subsystem at a time, into
interfaces that were already designed to receive it.

## Target hardware

- **Compute:** an Intel N150 mini PC today; a Raspberry Pi 5 is a considered
  future alternative. Either way, the app runs as a fullscreen kiosk browser
  window — see [DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md).
- **Display:** a central touchscreen sized for automotive dashboards.
  Layouts are built and tested at 1024×600, 1280×720, and 1920×720 landscape.
- **ECU:** ECUMASTER EMU Black, broadcasting engine data over CAN. See
  [TELEMETRY_MODEL.md](TELEMETRY_MODEL.md) and
  [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md).
- **Roof lighting:** a custom "peacock-eye" fiber-optic lighting rig,
  planned to be driven by an ESP32-S3. See
  [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md).
- **Physical controls:** the car's original Mazda navigation panel buttons,
  planned for reuse as cockpit controls (screen switching, lighting mode,
  engine map/transmission mode selection, service mode). See
  [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md).
- **Transmission:** a swap to a ZF 8HP70 automatic is a considered future
  step; the Transmission screen exists today as an interactive placeholder
  ahead of that decision (see [ROADMAP.md](ROADMAP.md)).

## Visual language

Deep black gloss panels, dark metallic red highlights, and a
peacock-inspired accent sweep (emerald → deep blue → turquoise → red). The
explicit design bar is **premium OEM/concept-car**, not gamer aesthetics —
no rainbow RGB, no cycling hues, no breathing/pulsing backgrounds. See
[ARCHITECTURE.md#design-system](ARCHITECTURE.md#design-system) for the
tokens and shared components that enforce this consistently across every
screen.

## What the project does right now

All 11 screens run and are reachable via the bottom nav bar:

| Screen | Route | State |
|---|---|---|
| Startup | `/` | Fully built — peacock-sweep boot animation, skippable, toggleable in Settings |
| Home | `/home` | Fully built — central RPM arc, speed, boost, gear, top status strip, 4 hero stat cards |
| Performance | `/performance` | Fully built — turbo/boost monitoring, live trend graphs |
| Engine | `/engine` | Fully built — full diagnostics grid (temps/pressures/combustion/electrical), warning log |
| Turbo | `/turbo` | Styled placeholder — turbo monitoring currently lives on Performance instead |
| Transmission | `/transmission` | Interactive placeholder for a future ZF 8HP70 — real current gear, demo-only drive modes |
| Lighting | `/lighting` | Fully built — peacock-eye zone map, mode/brightness/speed/color controls |
| Media | `/media` | Fully built — 8-source selector; Spotify/YouTube use **real** OAuth; YouTube Volume is real; playback survives navigating to other screens; EQ/fader stay mock |
| Buttons | `/buttons` | Fully built skeleton — keyboard simulates the future physical button panel |
| Diagnostics | `/diagnostics` | Styled placeholder — fault/history view not yet built |
| Settings | `/settings` | Fully built — every setting either does something real or is honestly labelled placeholder; WiFi scan/connect is real (Electron), Bluetooth is mock |

**Everything currently runs on mock/simulated data.** There is no real
vehicle, CAN bus, ESP32, or button hardware connected anywhere in this
codebase. See the next section for exactly what's mock vs. real.

## What's mock, what's real, what's planned

| Subsystem | Right now | Real when |
|---|---|---|
| Engine/vehicle telemetry (RPM, boost, temps, pressures, gear, warnings) | **Mock** — `MockTelemetryProvider` simulates a plausible drive cycle in the browser | A real `EmuBlackCanProvider` is implemented against this car's actual EMU Black CAN configuration — see [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md) |
| Roof lighting control | **Mock** — `MockLightingProvider` holds state in memory, nothing leaves the browser | A real `EspLightingProvider` talks to the ESP32-S3 over Wi-Fi/serial — see [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md) |
| Physical button panel | **Mock (dev-only)** — keyboard keys `1`-`6` simulate the 6 panel buttons | A real `HardwareButtonProvider` reads the actual panel over GPIO/serial/CAN — see [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md) |
| Transmission data/control | **Mock/placeholder** — shows real `telemetry.gear`, everything else is fixed placeholder text; drive-mode buttons only change local screen state | Depends on whether/when the ZF 8HP70 swap happens — no protocol is defined yet, so no provider interface has been built ahead of a real spec (see [ROADMAP.md](ROADMAP.md)) |
| Audio backend (volume, EQ, amplifier) | **Volume is real for YouTube** (real IFrame/`<webview>` control — see [ARCHITECTURE.md](ARCHITECTURE.md#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube)); Front/Rear/Subwoofer/EQ/amplifier stay **mock** — no source exposes an audio signal this app can filter | Real band EQ needs either a from-scratch amp/DSP path or a locally-decoded source this app can route through Web Audio itself — not currently scoped |
| WiFi scan/connect | **Real, inside the Electron desktop app** — `netsh wlan` from the main process (see `src/network/windowsWifiProvider.ts`); mock (`supported: false`) in a plain browser, which has no OS network-adapter access | Already real; needs `run-kiosk.bat`/`npm run electron:dev` |
| Bluetooth scan/pair | **Mock** — Windows has no `netsh`-equivalent scriptable CLI for Bluetooth | A real implementation needs a native Node module or a WinRT/PowerShell bridge — not currently scoped |
| Spotify / YouTube "connection" | **Real** — genuine OAuth against each service's own API, real fetched data (currently-playing track, channel name) | Already real; needs the user's own Client ID to test live (see [ARCHITECTURE.md](ARCHITECTURE.md#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube)) |
| YouTube — full embedded browsing | **Real, inside the Electron desktop app only** — `YouTubeEmbed` hosts the actual youtube.com homepage via Electron's `<webview>` (a plain browser `<iframe>` can't embed youtube.com at all — verified with `curl -I`) | Already real; needs `run-kiosk.bat`/`npm run electron:dev`, not the plain browser |
| YouTube video/audio playback (plain browser) | **Real** — `YouTubePlayer` embeds YouTube's official IFrame Player API; paste a public video URL/ID and it actually plays, independent of the OAuth connection above | Already real |
| YouTube search (browse by title, plain browser) | **Real** — real YouTube Data API results via `searchYouTubeVideos()`, reusing the OAuth access token; needs "Connect YouTube" first (shows a clear prompt if not connected) | Already real |
| Spotify audio playback | **Not implemented** | Would need the Spotify Web Playback SDK (Premium + registering this browser as a Connect device) — separate future work, not currently scoped |
| Engine map / gearbox / boost **control** | **Not implemented, and not planned as an extension of current code** | Requires a wholly separate, explicitly-approved hardware abstraction layer — see [SAFETY_LIMITS.md](SAFETY_LIMITS.md) |

## What is explicitly not implemented, for safety

This project has a standing rule, unchanged since its first prompt: **no
real ECU writing, engine map switching, gearbox control, or boost control**
anywhere in this codebase. Every data path from the car is read-only. Full
detail, reasoning, and the process required before that could ever change:
[SAFETY_LIMITS.md](SAFETY_LIMITS.md).

## How to run it

```bash
npm install
npm run dev      # Vite dev server — open the printed http://localhost:5173 URL
```

Or on Windows, just double-click **`run-app.bat`** — it does the same thing
and opens the browser for you.

No hardware, API keys, or configuration are required to run the app —
it boots straight into mock/demo mode.

## How to build it

```bash
npm run build            # tsc -b (type-check) && vite build → static output in dist/
npm run preview          # Serve the production build locally, to sanity-check the built bundle
npm run lint             # oxlint
npm run build:electron   # Also builds dist-electron/ (main + preload) for the desktop app
npm run electron:build   # build:electron, then packages a portable .exe via electron-builder
```

## How to run it as a kiosk (and at system startup)

Double-click **`run-kiosk.bat`** to build (if needed) and launch the real
desktop app (Electron) fullscreen — this is what it will actually look
like running in the car, including the fully embedded YouTube panel (see
the mock-vs-real table above) and auto-relaunch if the app closes or
crashes. To make that happen automatically every time the target PC boots,
run `scripts\Install-Autostart.ps1` once. See
[DISPLAY_LAYOUTS.md#deploying-as-a-kiosk](DISPLAY_LAYOUTS.md#deploying-as-a-kiosk)
for exactly what these scripts do, and
[ARCHITECTURE.md#desktop-shell-electron](ARCHITECTURE.md#desktop-shell-electron)
for why the app needs Electron at all.

`npm run build` produces a static `dist/` folder (HTML/CSS/JS, no server
required) — see [DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md) for how that gets
deployed as a fullscreen kiosk on the target mini PC.

## How to add a future real provider

Every hardware-facing subsystem (telemetry, lighting, buttons, media's
OAuth) follows the same interface-based pattern, so adding a real
implementation never requires touching screens:

1. Find the subsystem's `*Provider.ts` interface (e.g. `TelemetryProvider`,
   `LightingProvider`, `ButtonInputProvider`) and implement it in a new
   class, mirroring the shape of the existing mock/stub implementation in
   the same folder.
2. Swap the instance passed to that subsystem's `*ProviderRoot` component in
   `src/app/App.tsx`. Nothing else changes — every screen only ever calls
   the subsystem's `use*()` hook, never a concrete provider.
3. If the subsystem is safety-critical (reads from or writes to the
   vehicle's engine/gearbox/boost systems), read
   [SAFETY_LIMITS.md](SAFETY_LIMITS.md) first — read-only telemetry is fine
   to extend; any new *write* capability is explicitly out of scope for this
   pattern and requires a separate, reviewed design.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full pattern and each
subsystem's specific "connecting the real X" walkthrough, and the dedicated
integration docs
([EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md),
[LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md),
[PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md)) for the hardware side
of each one.

## How to adapt this to the Mazda RX-8 cockpit

This is a software-first project — the physical installation happens after
a subsystem's real provider is built and bench-tested. See
[ROADMAP.md](ROADMAP.md#adapting-this-to-the-rx-8-cockpit) for the
step-by-step physical adaptation plan (mounting the display and mini PC,
wiring into the EMU Black's CAN broadcast, installing the ESP32 lighting
controller, reusing the OEM nav panel buttons, and power/thermal
considerations specific to an RX-8's dash).

## Where to go next

| Question | Doc |
|---|---|
| How is the code organized, and why? | [ARCHITECTURE.md](ARCHITECTURE.md) |
| What resolutions/layouts does it support, and how do I add one? | [DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md) |
| What's the exact shape of the telemetry data model? | [TELEMETRY_MODEL.md](TELEMETRY_MODEL.md) |
| How does real EMU Black CAN data plug in? | [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md) |
| How does the real ESP32 lighting link plug in? | [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md) |
| How does the real physical button panel plug in? | [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md) |
| What's off-limits, and why? | [SAFETY_LIMITS.md](SAFETY_LIMITS.md) |
| What's built vs. planned, and in what order? | [ROADMAP.md](ROADMAP.md) |
