# Physical Buttons Plan

Status: **architecture, UI, and a real keyboard-based dev input exist —
no real physical button hardware communication exists in this codebase.**
This document describes what's built today, the context for why it exists,
and exactly what a real hardware link needs.

## Context

The RX-8's original center-stack navigation panel has a small cluster of
physical buttons. Rather than discard them, the plan is to reuse that
panel for custom cockpit functions once the new display/computer is
installed:

- Switching between screens (next/previous)
- Toggling the roof lighting mode
- Selecting an engine map (demo-only in software today — see
  [SAFETY_LIMITS.md](SAFETY_LIMITS.md))
- Selecting a transmission mode (demo-only in software today)
- A future "service mode" (not yet defined)
- Replaying the startup animation

The exact transport the panel will be wired through (GPIO, USB serial, or
CAN) depends on decisions not yet made about the physical install — see
"Transport options" below. This codebase builds the full software side
ahead of that decision, behind an interface that doesn't care which
transport wins.

## Architecture

```
src/buttons/
  buttons.types.ts           # ButtonId / ButtonActionId / DEFAULT_BUTTON_MAP — the data model
  ButtonInputProvider.ts      # Interface every input source implements (read-only)
  keyboardButtonProvider.ts    # REAL, running dev input — keys 1-6 simulate the 6 panel buttons
  hardwareButtonProvider.ts    # Placeholder for the real panel link — throws until implemented
  ButtonContext.tsx             # useButtonInput() — screens'/router's one access point
  ButtonActionRouter.tsx         # Dispatches actions with a real cross-screen effect
```

Mounted in `src/app/App.tsx`: `ButtonInputProviderRoot` wraps `HashRouter`,
and `ButtonActionRouter` is mounted once inside it (it needs router context
for `useNavigate`/`useLocation`).

## The data model — three deliberately separate layers

`buttons.types.ts` splits the model into three layers instead of one, so a
future remapping UI or hardware change never has to touch the others:

1. **`ButtonId`** — which physical button (hardware identity):
   `'btn-1' | 'btn-2' | 'btn-3' | 'btn-4' | 'btn-5' | 'btn-6'`. Six buttons
   is this project's current assumption about the old Mazda panel's layout.
2. **`ButtonActionId`** — what it does (behavior), independent of which
   button triggers it:
   ```ts
   type ButtonActionId =
     | 'next-screen'
     | 'previous-screen'
     | 'toggle-lighting-mode'
     | 'select-engine-map-demo'
     | 'select-transmission-mode-demo'
     | 'replay-startup-animation';
   ```
3. **`DEFAULT_BUTTON_MAP`** — the reassignable config connecting the two,
   plus each entry's `physicalLabel` (what's printed on the button) and
   `devKey` (which keyboard key simulates it in development):

   | buttonId | actionId | physicalLabel | devKey |
   |---|---|---|---|
   | `btn-1` | `previous-screen` | NAV ◀ | `1` |
   | `btn-2` | `next-screen` | NAV ▶ | `2` |
   | `btn-3` | `toggle-lighting-mode` | LIGHT | `3` |
   | `btn-4` | `select-engine-map-demo` | MAP | `4` |
   | `btn-5` | `select-transmission-mode-demo` | MODE | `5` |
   | `btn-6` | `replay-startup-animation` | START | `6` |

A future settings screen could let someone remap `ButtonId → ButtonActionId`
at runtime without touching any provider code, since nothing downstream
hardcodes which button does what — it all flows through this table.

## `ButtonInputProvider` — the interface

```ts
interface ButtonInputProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (state: ButtonInputState) => void): () => void;
  getState(): ButtonInputState;
}

interface ButtonPressEvent {
  buttonId: ButtonId;
  actionId: ButtonActionId | null;
  timestamp: number;
  source: 'keyboard' | 'hardware';
}

interface ButtonInputState {
  lastPress: ButtonPressEvent | null;
}
```

**Read-only by design**, exactly like `TelemetryProvider` — an input source
only ever reports "this button was pressed." What a press *does* is decided
entirely by consumers (`ButtonActionRouter`, `ButtonPanelScreen`), never by
the provider itself.

## `KeyboardButtonProvider` — today's real, running implementation

Press `1`-`6` anywhere in the app (except while focus is inside a text
input/textarea/contenteditable element, so it doesn't hijack normal typing)
to simulate the six physical buttons per `DEFAULT_BUTTON_MAP`. This is not
a mock in the "fake data" sense — it's a genuine, working input source; it
just happens to be a keyboard instead of the eventual panel hardware.

## Action routing — global vs. screen-local

Two different places handle button presses, deliberately:

- **`ButtonActionRouter`** (mounted once at the app root) handles only the
  actions with a real, global, cross-screen effect: `next-screen` /
  `previous-screen` (cycles `SCREEN_ROUTES` filtered to `inNav`),
  `toggle-lighting-mode` (a real change via `useLighting().setMode()` —
  lighting is non-safety-critical, see [SAFETY_LIMITS.md](SAFETY_LIMITS.md)),
  and `replay-startup-animation` (navigates to `/`).
- **`ButtonPanelScreen`** (`/buttons`) handles the two demo-only actions —
  `select-engine-map-demo` and `select-transmission-mode-demo` — entirely
  locally, via its own `useEffect` watching `lastPress`. They only cycle
  screen-local state (reusing `ENGINE_MAPS`' names for display, plus a
  small local transmission-mode list) while that screen happens to be
  mounted. This split means a "demo" action can never look like it has a
  real, global effect the way navigation/lighting do — see
  [SAFETY_LIMITS.md](SAFETY_LIMITS.md) for why that distinction matters.

## The `/buttons` screen

Shows a live "Input Source: Keyboard (Dev)" badge, a 3×2 grid of button
tiles (physical label, mapped action, dev-key hint) that flash on press, a
"Last Press" card (button/action/source/timestamp), and two demo-state
cards (Engine Map, Transmission Mode) that only update while this screen is
mounted.

## Transport options for the real panel link

Not yet decided; depends on how the old nav panel physically ends up wired
into the new hardware:

1. **GPIO** — if the panel's button matrix is read directly by the target
   mini PC (or a Raspberry Pi, this project's noted future platform) via
   its GPIO pins. Simplest wiring, but ties the button reading logic to
   whatever compute platform is chosen.
2. **USB Serial** — if a small microcontroller (e.g. an ESP32, matching the
   lighting system's) scans the button matrix and reports presses over a
   serial/USB link. Decouples button reading from the main compute
   platform; reuses lighting's existing MCU-over-serial pattern if that
   transport is also chosen there.
3. **CAN** — if the panel ends up wired through a CAN-connected controller
   alongside the EMU Black integration, sharing that bus.

Whichever is chosen only affects `hardwareButtonProvider.ts`'s internals —
`ButtonId`, `ButtonActionId`, `DEFAULT_BUTTON_MAP`, and every consumer stay
exactly the same.

## What implementing this for real requires

None of this is done. In order:

1. **Decide the transport** (see above) once the panel's physical wiring
   into the new hardware is settled.
2. **Implement `HardwareButtonProvider`** in `hardwareButtonProvider.ts`:
   open the chosen transport in `start()`, translate whatever raw signal it
   produces into a `ButtonId`, look up the mapped `ButtonActionId` from
   `DEFAULT_BUTTON_MAP` (or a future configurable mapping), and notify
   listeners — mirror `keyboardButtonProvider.ts`'s shape.
3. **Wire it in.** In `src/app/App.tsx`:
   `<ButtonInputProviderRoot provider={new HardwareButtonProvider()}>`.
   Nothing else changes — every consumer already only calls
   `useButtonInput()`.
4. **Test with the car stationary first**, confirming each physical button
   press maps to the expected `ButtonId`/action before relying on it while
   driving — a mis-mapped button that unexpectedly changes screens or
   lighting mid-drive would be a real distraction even though it's not a
   safety-critical output in the ECU sense.

## Safety

No `ButtonActionId` writes to the vehicle. Every action either changes this
app's own UI (screen navigation, lighting mode, replaying an animation) or
a screen-local demo value that never reaches `TelemetrySnapshot` or any real
provider. A future button action that actually writes to the ECU or
gearbox (a *real* "Select Engine Map" or "Select Transmission Mode") would
be new, separately-reviewed scope under a real hardware abstraction layer —
not an extension of `ButtonActionRouter`/`ButtonPanelScreen` as they exist
today. See [SAFETY_LIMITS.md](SAFETY_LIMITS.md) for the full rule.
