# MVP Summary

A one-page snapshot of Peacock Cockpit at MVP completion. For depth, see
[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) and the rest of `docs/`.

## Status: builds, runs, usable

- `npm run build` — passes, no TypeScript errors.
- `npm run lint` — clean (only pre-existing, harmless `only-export-components`/
  `exhaustive-deps` warnings on Context files, unrelated to this pass).
- `npm run dev` — starts cleanly; verified live in headless Chromium with
  zero console/page errors.
- Startup screen auto-advances to Home; mock telemetry visibly ticks (RPM,
  speed, boost, temps all update continuously).
- All 11 screens (Startup + 10 nav routes: Home, Performance, Engine,
  Turbo, Transmission, Lighting, Media, Buttons, Diagnostics, Settings) are
  reachable and render real content — nothing is a blank route or crash.

## What this MVP actually is

A fully clickable, fully mock-data-backed cockpit UI for a Mazda RX-8 with
a 2JZ swap and ECUMASTER EMU Black ECU. Every screen, gauge, warning, and
control surface is real, working UI code — the only thing not real yet is
the connection to actual vehicle/ESP32/button hardware, which is why this
is an MVP rather than a finished product.

**Real today:** the entire UI/UX, the telemetry data model and warning
logic, the design system (shared components + tokens), Spotify/YouTube
OAuth connections, all app settings.

**Mock today:** engine/vehicle telemetry, roof lighting control, the
physical button panel (keyboard simulates it), transmission data beyond
current gear, the audio backend.

**Not implemented, and not an authorized next step without separate
review:** any real ECU write, engine map switch, gearbox command, or boost
control. See [SAFETY_LIMITS.md](SAFETY_LIMITS.md) — this is the one rule
that has not moved across any milestone of this project.

**Also not real yet, but allowed to become real without special review:**
roof lighting control (`LightingProvider` already has write methods; only
the ESP32 transport is missing) and the physical button panel's hardware
link. Neither one is safety-critical.

## Codebase health

- **No stale imports.** Verified via grep: no references remain to
  pre-rename names (`StatTile`, `GearDisplay`, `WarningBar`,
  `CanTelemetryProvider`, the local `PillGroup` helper) anywhere in `src/`
  or `docs/`.
- **No unused files.** Every component/provider/screen is either imported
  somewhere or is a deliberate, documented future-hardware stub
  (`hardwareButtonProvider.ts`, `espLightingProvider.ts`,
  `emuBlackCanProvider.ts`) — not dead code.
- **No dead dependencies.** `package.json` carries only what the running
  app needs; `playwright` (used for one-off live verification passes
  during development) is never left installed between sessions.
- **One design system.** `theme/tokens.css` + `src/components/` — every
  screen draws from the same colors, spacing, typography, radius, and
  animation-timing tokens. See
  [ARCHITECTURE.md#design-system](ARCHITECTURE.md#design-system).
- **One safety rule, stated once.** [SAFETY_LIMITS.md](SAFETY_LIMITS.md) is
  the canonical statement; every other doc that touches safety points to
  it rather than restating it with slightly different wording.

## Ready for the next phase

Every hardware-facing subsystem is already behind a clean provider
interface, with a mock/stub implementation in place and a dedicated
integration doc describing exactly what a real implementation needs:

| Subsystem | Interface | Mock (today) | Real (documented plan) |
|---|---|---|---|
| Vehicle telemetry | `TelemetryProvider` | `MockTelemetryProvider` | [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md) |
| Roof lighting | `LightingProvider` | `MockLightingProvider` | [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md) |
| Physical buttons | `ButtonInputProvider` | `KeyboardButtonProvider` | [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md) |

Swapping any of these to a real implementation is, by design, a one-line
change in `src/app/App.tsx` — no screen needs to change. The physical
installation plan for the RX-8 itself (mounting, power, CAN tap-in, ESP32
install, OEM button reuse) is in
[ROADMAP.md#adapting-this-to-the-rx-8-cockpit](ROADMAP.md#adapting-this-to-the-rx-8-cockpit).

## What's next

See [ROADMAP.md](ROADMAP.md) for the full ordering. In short: pick a
subsystem above, build its real provider against actual hardware, verify
it stationary before trusting it while driving, and ship it — the rest of
the app doesn't need to wait for any one of them to be ready first.
