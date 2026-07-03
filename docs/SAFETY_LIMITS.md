# Safety Limits

The single consolidated statement of what this project will not do, why,
and what would have to be true before that could ever change. If you read
only one document before touching telemetry, engine map, transmission, or
button code, read this one.

## The rule

**No real ECU writing, engine map switching, gearbox control, or boost
control is implemented anywhere in this codebase — and none of it is an
authorized extension of the current architecture.** This has been a
standing rule since the project's first prompt and has not changed across
any milestone.

Concretely:

- `TelemetryProvider` (`src/telemetry/TelemetryProvider.ts`) is a read-only
  interface — `start`/`stop`/`subscribe`/`getSnapshot`, no setters — and
  must stay that way. `EmuBlackCanProvider` implements it and is a stub
  that throws until a real transport is wired up; it has no write path to
  add to.
- Every control-*looking* button in the UI (engine map selection,
  transmission mode selection, boost-adjacent controls) is
  visual/demo/log-only. Selecting "Track" on the Transmission screen or
  "Sport" via the Buttons screen's demo cycling changes only local React
  state on that screen — never `TelemetrySnapshot`, never any provider,
  never anything that reaches the vehicle.
- No CAN frame is ever sent by this codebase. `EmuBlackDecoder.ts` only
  *decodes* incoming frames (and currently doesn't even do that — it
  throws, since no real frame IDs exist yet); nothing in `src/` constructs
  or transmits an outgoing CAN message.

## Why

This is a real car. Engine map switching, gearbox control, and boost
control are the categories of action that can immediately affect how the
car behaves while someone is driving it or working on it. Building that
kind of control surface casually — as a natural-seeming extension of a UI
that already displays the same data — is exactly how a "just a demo button"
turns into a real, untested, unreviewed write path. This project keeps
reading and writing structurally separate so that boundary can never be
crossed by accident.

## What is explicitly not implemented, and where the line is

| Capability | Status | Where the line is |
|---|---|---|
| Reading engine telemetry (RPM, boost, temps, pressures, gear, faults) | Mock only; real CAN read path is a documented stub | Reading is fine to build out — see [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md) |
| Writing/switching the engine map | **Not implemented, not planned as an extension of current code** | Would require a wholly separate interface — never added to `TelemetryProvider` |
| Gearbox control (real shift commands) | **Not implemented, not planned** | Same as above — a real `TransmissionProvider` doesn't exist yet even for reading (see [ROADMAP.md](ROADMAP.md)), and control was never in scope for one if/when it's built |
| Boost control (wastegate, electronic boost control) | **Not implemented, not planned** | Same as above |
| Roof lighting control | **Real, allowed** | Not safety-critical — see "What this rule does NOT cover" below |
| Physical button → screen navigation, lighting toggle, replay animation | **Real, allowed** | Changes only this app's own UI, never the vehicle |
| Physical button → engine map / transmission mode "selection" | **Demo only** | Changes only screen-local state, see [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md) |
| Spotify/YouTube OAuth connection | **Real, allowed** | Not safety-critical, no vehicle interaction at all |

## What this rule does NOT cover

This rule is scoped to **safety-critical vehicle systems** specifically —
it does not extend to subsystems that can't affect how the car drives:

- **Roof lighting** (`LightingProvider`) is allowed to have real write
  methods today, and a real ESP32 link is a normal, un-gated next step —
  see [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md).
  "No real ESP32 communication yet" there is purely a statement of current
  implementation status, not a restriction requiring the process below.
- **Physical button actions with a real effect** (screen navigation,
  lighting mode cycling, replaying the startup animation) are allowed
  because they only ever change this app's own UI, never the vehicle.
- **Spotify/YouTube's real OAuth connection** is allowed because it has no
  path to the vehicle at all.

## What would have to be true before any ECU/gearbox/boost *output* work begins

None of this exists in the codebase today. If it is ever built, at minimum
all of the following must be true first — this is not a checklist to speed
through, it's the actual bar:

1. **A separate interface and provider**, not an extension of
   `TelemetryProvider` or any existing read-only interface. Reading and
   writing to safety-critical systems are different problems with
   different review requirements, and they must stay structurally separate
   in the code, not just logically separate in someone's head.
2. **Explicit user confirmation for every write** — not a single "enabled"
   setting flipped once in Settings, but a confirmation shown at the moment
   of the action, naming exactly what's about to change (e.g. "Switch to
   Track map now?"), every time.
3. **Explicit opt-in configuration to enable the capability at all**,
   defaulting to off, and separate from the per-action confirmation in
   point 2 — both gates must be passed, not either/or.
4. **Its own documented design review** before any code ships — a document
   in this same `docs/` folder describing exactly what will be written,
   when, under what safeguards, and what happens if the write fails or the
   link drops mid-write. [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md)'s
   "Safety" section is the template this future document should follow.

Building any of this is a separate, explicitly-approved piece of future
work — not something to infer permission for from an existing UI element
that merely displays or demos the same data.

## How this shows up in the UI today

Every screen that could otherwise look like it's controlling something
carries an honest marker so nobody — developer or driver — mistakes a demo
for a real control:

- Transmission screen: a permanent "Demo only — no gearbox output" pill.
- Buttons screen: a permanent "No real ECU/gearbox output" pill, plus
  per-badge language ("Select Engine Map (Demo)") on every action that
  might otherwise sound like a real command.
- Home/Engine/Settings: a "Demo Mode" / "Mock / Demo Data Active" badge
  whenever `telemetrySource` is `'mock'`, so it's never ambiguous the data
  on screen isn't coming from the real car.

If you add a new screen or control, keep this pattern: if it could be
mistaken for a real vehicle control and isn't one, label it as clearly as
the examples above — don't rely on a reader inferring it from context.
