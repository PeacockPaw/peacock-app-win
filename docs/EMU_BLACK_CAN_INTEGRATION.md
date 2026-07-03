# EMU Black CAN Integration

See [TELEMETRY_MODEL.md](TELEMETRY_MODEL.md) for the full
`TelemetrySnapshot`/warning-threshold reference this integration must
produce, and [SAFETY_LIMITS.md](SAFETY_LIMITS.md) for the project-wide
safety rule this document's "Safety" section below is scoped under.

Status: **architecture and documentation only — no real CAN hardware
communication exists in this codebase.** This document describes what's
built today, what a real integration needs, and exactly where it plugs in.

## Where things stand right now

The app currently runs entirely on **mock telemetry**. Every screen reads
live-looking data from `MockTelemetryProvider`
(`src/telemetry/providers/mockTelemetryProvider.ts`), which simulates a
plausible drive cycle in the browser — no vehicle, no CAN bus, no hardware
of any kind is involved. The Settings screen's "Mock / Demo Data Active"
badge and the "Demo Mode" badges elsewhere in the UI exist specifically so
this is never ambiguous to whoever is looking at the screen.

Future telemetry from the car's ECUMASTER EMU Black ECU will arrive over
CAN. This document — and the `EmuBlackCanProvider` skeleton it describes —
is the planned landing spot for that, once real hardware work begins. As of
this writing, that landing spot is intentionally a stub that throws on
`start()`. Nothing here talks to a CAN bus, a serial port, or any other
piece of hardware.

## Architecture

```
src/telemetry/
  telemetry.types.ts              # TelemetrySnapshot — the central data model (unchanged by this work)
  TelemetryProvider.ts             # Interface every data source implements
  warningRules.ts                   # evaluateWarnings() — the ONLY place thresholds/fault logic live
  TelemetryContext.tsx               # useTelemetry() — screens' one access point, unaffected by provider choice
  providers/
    mockTelemetryProvider.ts         # MockTelemetryProvider — the only implementation running today
    emuBlackCanProvider.ts            # EmuBlackCanProvider — placeholder, throws on start()
  can/
    CanFrame.ts                       # Transport-agnostic raw CAN frame shape + generic byte-read helpers
    EmuBlackDecoder.ts                 # decodeEmuBlackFrame() — placeholder, throws, no fabricated frame IDs
```

Nothing outside `src/telemetry/` needed to change for this skeleton to
exist: every screen already depends only on `useTelemetry()`
(`TelemetryContext.tsx`), never on a concrete provider, so adding
`EmuBlackCanProvider` alongside `MockTelemetryProvider` is purely additive.

### Data flow (once real, today entirely inert)

```
 real CAN transport (not implemented)
        │  raw CAN frames
        ▼
   CanFrame  (can/CanFrame.ts — transport-agnostic shape)
        │
        ▼
   decodeEmuBlackFrame()  (can/EmuBlackDecoder.ts — placeholder, throws)
        │  Partial<TelemetrySnapshot> per frame
        ▼
   EmuBlackCanProvider  (providers/emuBlackCanProvider.ts — merges partials
        │                across frames into one running snapshot)
        ▼
   evaluateWarnings()  (warningRules.ts — same thresholds mock data uses)
        │  TelemetrySnapshot (with warningLevel/errors/celActive)
        ▼
   TelemetryContext.tsx  →  useTelemetry()
        │
        ▼
   Screens (read-only, unchanged)
```

**The provider's job is to map decoded CAN values into the central
telemetry model — nothing else.** It must not invent its own warning
thresholds, its own field names, or its own snapshot shape; it produces
exactly a `TelemetrySnapshot`, the same type `MockTelemetryProvider`
produces, so every screen behaves identically regardless of data source.

## Expected channels

Every channel below already exists on `TelemetrySnapshot`
(`src/telemetry/telemetry.types.ts`) — the central model doesn't need new
fields to support real EMU Black data, only a real decoder to fill them in.

| EMU Black channel | `TelemetrySnapshot` field | Notes |
|---|---|---|
| RPM | `rpm` | |
| MAP (manifold absolute pressure) | `mapKpa` | kPa |
| Boost | `boostBar` | bar; compared against `boostTargetBar` for overboost detection |
| TPS (throttle position) | `throttlePercent` | 0-100% |
| IAT (intake air temperature) | `intakeTempC` | °C |
| CLT (coolant temperature) | `coolantTempC` | °C |
| Oil temperature | `oilTempC` | °C |
| Oil pressure | `oilPressureBar` | bar |
| Fuel pressure | `fuelPressureBar` | bar |
| Lambda / AFR | `lambda`, `afr` | EMU Black broadcasts lambda; `afr` is derived (`lambda * 14.7` for gasoline stoich — same formula `mockTelemetryProvider.ts` uses) |
| Gear | `gear` | If EMU Black doesn't compute gear itself, this may need to come from the transmission side instead — out of scope for this document |
| Error flags | `errors`, `celActive`, `warningLevel` | Decoded per-channel values feed `evaluateWarnings()` (`warningRules.ts`), which is the only place that turns raw values into `errors`/`warningLevel`/`celActive`. Any EMU Black-reported fault codes would be an *additional* input to that same function, not a separate parallel warning system. |

Fields not listed here (`rpmLimit`, `speed`, `gear`, `transmissionMode`,
`engineMap`, `batteryVoltage`) either come from elsewhere in the vehicle,
are configuration rather than sensor data, or are out of scope for the CAN
channel list given in this task — they're called out so a future
implementer isn't surprised `TelemetrySnapshot` has more fields than this
table.

## What implementing this for real requires

None of this is done. In order:

1. **Confirm this car's actual EmuCAN broadcast configuration.**
   ECUMASTER's CAN broadcast map is configured per-installation in their
   EmuCAN tool — there is no single fixed frame-ID/byte-offset layout that
   applies to every EMU Black. `EmuBlackDecoder.ts` deliberately contains no
   frame IDs or scaling factors for exactly this reason: writing them in
   before reading this car's real configuration would be a guess dressed up
   as a fact, and this project treats that as a defect, not a shortcut.
2. **Pick and add a real CAN transport dependency.** Options depend on the
   deployment target (the Intel N150 mini PC, per this project's target
   hardware): a SocketCAN interface on Linux, a USB-CAN adapter's serial/USB
   protocol on Windows, etc. No such dependency is installed in
   `package.json` today — adding one is an explicit, separate decision, not
   part of this skeleton.
3. **Implement `decodeEmuBlackFrame()`** in `can/EmuBlackDecoder.ts` using
   the confirmed configuration from step 1 and the byte-read helpers in
   `can/CanFrame.ts`. Return a `Partial<TelemetrySnapshot>` per frame.
4. **Implement `EmuBlackCanProvider`** in `providers/emuBlackCanProvider.ts`:
   open the transport in `start()`, feed incoming frames to
   `handleFrame()` (already stubbed out, calling the not-yet-implemented
   decoder), merge decoded partials into a running snapshot, run it through
   `evaluateWarnings()`, and notify subscribers — mirror
   `mockTelemetryProvider.ts`'s tick()/emit() shape.
5. **Wire it in.** In `src/app/App.tsx`, pass the new provider to
   `TelemetryProviderRoot`: `<TelemetryProviderRoot provider={new EmuBlackCanProvider()}>`.
   Nothing else in the app changes — every screen already only calls
   `useTelemetry()`. Then remove the `disabled` flag from the "EMU Black
   CAN" option in the Settings screen's Telemetry Data Source picker
   (`src/screens/SettingsScreen.tsx`) so it becomes real and selectable
   instead of a "SOON"-badged placeholder.
6. **Test against real hardware carefully**, ideally with the car
   stationary and the engine off first, confirming decoded values against
   a known-good reference (e.g. ECUMASTER's own EmuStudio software) before
   ever trusting this app's readout while driving.

## Safety

**No ECU writing is implemented anywhere in this codebase, and this
skeleton adds none.** `EmuBlackCanProvider` implements `TelemetryProvider`,
which is a read-only interface (`start`/`stop`/`subscribe`/`getSnapshot` —
no setters). This is the same safety posture as every other telemetry
provider in this project (see `docs/ARCHITECTURE.md`'s "Safety rule").

Any future ECU output or control (engine map switching, gearbox control,
boost control, or anything else that writes to the car rather than reads
from it) is explicitly out of scope for `TelemetryProvider` and must not be
added to it. If that work ever happens, it requires, at minimum:

- A **separate interface and provider**, not an extension of
  `TelemetryProvider` — reading and writing to safety-critical systems are
  different problems with different review requirements, and this project
  keeps them structurally separate on purpose.
- **Explicit user confirmation for every write**, not just an "enabled"
  setting flipped once — e.g. a confirmation dialog naming exactly what's
  about to change, shown at the moment of the action, not just at setup.
- **Explicit configuration to enable the capability at all**, defaulting
  to off, separate from the confirmation in the point above.
- Its own documented review, following the same pattern as this document —
  a design doc describing exactly what's being written, when, and under
  what safeguards, before any code ships.

Nothing in the current codebase implements or partially implements any of
this. Building it is a separate, explicitly-approved piece of future work.
