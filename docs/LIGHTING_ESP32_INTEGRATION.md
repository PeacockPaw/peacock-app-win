# Lighting / ESP32 Integration

Status: **architecture and UI only — no real ESP32 or lighting hardware
communication exists in this codebase.** This document describes what's
built today, what a real integration needs, and exactly where it plugs in.
It mirrors [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md)'s
structure for the roof-lighting subsystem.

## Where things stand right now

The Lighting screen (`/lighting`) controls a peacock-eye fiber-optic roof
lighting concept entirely in the browser. `MockLightingProvider`
(`src/lighting/mockLightingProvider.ts`) holds all state in memory — no
Wi-Fi, serial, or CAN communication of any kind happens. The "ESP32: Not
Connected (Mock UI)" badge on the Lighting screen exists specifically so
this is never ambiguous.

**Important — this is not a safety-restricted subsystem the way engine/ECU
control is.** Roof lighting is cosmetic, not safety-critical. Its provider
interface (`LightingProvider`) already has real setter/write methods today
— unlike `TelemetryProvider`, which is read-only forever. "No real ESP32
communication yet" below is a statement of implementation status, not a
rule requiring separate sign-off the way CAN/EMU control does — see
[SAFETY_LIMITS.md](SAFETY_LIMITS.md) for the exact boundary between the two.

## Architecture

```
src/lighting/
  lighting.types.ts       # LightingState + LIGHTING_MODES/LIGHTING_ZONES/ACCENT_COLORS catalogs
  LightingProvider.ts      # Interface every lighting control source implements (HAS write methods)
  mockLightingProvider.ts   # The only implementation running today — pure in-memory state
  espLightingProvider.ts    # Placeholder for the real ESP32-S3 link — throws on start()
  LightingContext.tsx        # useLighting() — screens' one access point, unaffected by provider choice
```

Nothing outside `src/lighting/` needs to change for a real implementation
to exist: every screen already depends only on `useLighting()`, never on a
concrete provider.

## `LightingState` — the data model

```ts
interface LightingState {
  connected: boolean;              // ESP32 link state — always false until a real transport exists
  mode: LightingModeId;
  brightnessPercent: number;
  speedPercent: number;
  colorTempK: number;
  accentColor: AccentColorId;
  zoneEnabled: Record<string, boolean>;   // manual per-zone override, independent of mode
}
```

**`LIGHTING_MODES`** (fixed catalog, `lighting.types.ts`):

| id | name | description |
|---|---|---|
| `off` | Off | All zones dark |
| `door-welcome` | Door Welcome | Soft glow on entry as doors open |
| `subtle-drive` | Subtle Drive | Low, steady accent light while driving |
| `peacock-breathing` | Peacock Breathing | Slow ambient pulse across the peacock-eye rings |
| `startup-show` | Startup Show | Full-brightness sweep on ignition |
| `service-white` | Service White | Neutral white, full brightness, for maintenance |

**`LIGHTING_ZONES`** — the 7 physical fiber/zone groups the real rig is
expected to have (center eye, inner emerald ring, blue/turquoise ring,
red/bronze feather accents, outer feather glow, door-open soft light,
startup-animation sync fiber) — each with a fixed illustrative color used
by `PeacockEyeMap` and the Lighting screen's zone list, and independently
toggleable via `zoneEnabled`.

**`ACCENT_COLORS`** — 5 selectable accent swatches (emerald, blue,
turquoise, red/bronze, white).

## `LightingProvider` — the interface

```ts
interface LightingProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (state: LightingState) => void): () => void;
  getState(): LightingState;
  setMode(mode: LightingModeId): void;
  setBrightness(percent: number): void;
  setSpeed(percent: number): void;
  setColorTemp(kelvin: number): void;
  setAccentColor(id: AccentColorId): void;
  setZoneEnabled(zoneId: string, enabled: boolean): void;
}
```

`MockLightingProvider` implements every setter by just updating its own
in-memory state and notifying listeners — it never talks to anything
outside the browser tab.

## Transport options for the real ESP32-S3 link

Not yet decided; candidates, roughly in order of how much extra
infrastructure they need:

1. **HTTP API over Wi-Fi** — the ESP32 runs a small web server; the app
   sends each setter as an HTTP request. Simplest to implement and debug
   (can be tested with `curl`/a browser before writing any app code), but
   depends on Wi-Fi being reliably available between the mini PC and the
   ESP32 in the car.
2. **WebSocket over Wi-Fi** — same network dependency as HTTP, but keeps a
   persistent connection so `connected` can reflect the real link state
   continuously (an HTTP-only design would have to poll or infer
   connectivity from request success/failure).
3. **USB Serial** — the ESP32 is wired directly to the mini PC over USB.
   No network dependency, generally the most reliable option in a vehicle
   (no Wi-Fi drop-outs), but needs a serial framing protocol (e.g.
   newline-delimited JSON commands) and a way to open a serial port from
   the browser (the Web Serial API, if running as a website context that
   supports it) or from a small native bridge process if not.

Whichever is chosen, it only affects `espLightingProvider.ts`'s internals —
`LightingState`, `LightingProvider`'s method signatures, and every screen
stay exactly the same.

## What implementing this for real requires

None of this is done. In order:

1. **Decide the transport** (see above) based on how the ESP32-S3 actually
   ends up wired into the car.
2. **Implement `EspLightingProvider`** in `espLightingProvider.ts`: open the
   connection in `start()`, send each setter as a command to the ESP32,
   update local state from its confirmation (or optimistically, if the
   transport doesn't round-trip confirmations) before notifying listeners,
   and set `connected` from the real link state — mirror
   `mockLightingProvider.ts`'s shape exactly.
3. **Wire it in.** In `src/app/App.tsx`:
   `<LightingProviderRoot provider={new EspLightingProvider()}>`. Nothing
   else changes — every screen already only calls `useLighting()`.
4. **If a source-selection UI is wanted** (mirroring
   `AppSettings.telemetrySource`'s Mock/CAN/OBD picker), add an equivalent
   lighting-source setting rather than hardcoding the provider choice in
   `App.tsx`.
5. **Test incrementally**: verify each mode/brightness/speed/color-temp
   change against the physical rig with the car stationary before relying
   on it while driving. Since lighting isn't safety-critical, this is a
   normal integration-testing concern, not a formal safety review like
   ECU work requires.

## Hardware-side notes for the physical build

Not implemented in this codebase, but worth capturing here since this
document is the landing spot for the real integration:

- **Current/power limits**: fiber-optic LED drivers (whatever illuminates
  the actual peacock-eye fibers) have their own max-current/max-brightness
  specs — `brightnessPercent`/`setBrightness()` should be clamped in
  `EspLightingProvider` (or on the ESP32 firmware side) to whatever the
  physical driver hardware safely supports, not just the UI's 0-100 range.
- **Startup-show timing**: the `startup-show` mode's rotating sweep
  (`PeacockEyeMap`'s `pc-eye-rotate` animation) is purely illustrative in
  the mock UI today — the real fiber rig's actual sweep timing/pattern will
  be whatever the ESP32 firmware implements, and `setSpeed()`/`setMode()`
  are the only hooks this app exposes to influence it.
- **Zone count**: `LIGHTING_ZONES` assumes 7 zones based on this project's
  planned fiber layout. If the physical build ends up with a different zone
  count or grouping, update `LIGHTING_ZONES` (and `PeacockEyeMap`'s ring
  rendering, which currently hardcodes 5 concentric rings/accent positions
  for zones 1-5) to match — don't force a mismatched physical layout into
  the existing 7-zone model.

## Safety

Not safety-critical, but still worth being deliberate about: a real
`EspLightingProvider` should fail closed (report `connected: false` and
leave zones at their last-known-safe state, not attempt a risky retry loop)
if the ESP32 link drops mid-drive, so a lighting glitch never becomes a
driver distraction. This is a normal robustness concern, not the
same category of requirement as [SAFETY_LIMITS.md](SAFETY_LIMITS.md)'s
rules for engine/gearbox control, which this subsystem has no bearing on.
