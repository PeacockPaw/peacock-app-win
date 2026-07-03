# Roadmap

What's built, what's next, and how the finished software eventually gets
installed into the actual car. For what's built *today* in detail, see
[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md); this document is about what
comes after.

## Guiding order of operations

This project builds software ahead of hardware, deliberately: every
subsystem gets a full mock-backed UI and a clean provider interface first,
verified end-to-end against simulated data, before any real hardware work
begins. That order doesn't change going forward — nothing below skips
straight to physical installation without a bench-tested real provider
first.

## Near-term (next real hardware integrations)

Roughly in the order they're likely to happen, though nothing here is
scheduled — each is independent and can happen in any order once its
prerequisite hardware exists:

1. **Real EMU Black CAN telemetry** — implement `EmuBlackCanProvider`
   against this car's actual EmuCAN broadcast configuration. See
   [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md) for the
   full plan. This unblocks real (not mock) values on every telemetry
   screen at once, since they all already read from `useTelemetry()`.
2. **Real ESP32-S3 lighting link** — implement `EspLightingProvider` once
   the transport (HTTP/WebSocket/serial) and the physical fiber rig are
   ready. See [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md).
3. **Real physical button panel** — implement `HardwareButtonProvider` once
   the old Mazda nav panel's transport (GPIO/serial/CAN) is decided. See
   [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md).
4. **Live Spotify/YouTube testing** — already real code; just needs the
   user's own Spotify/Google Developer Client IDs to test end-to-end (see
   [ARCHITECTURE.md](ARCHITECTURE.md#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube)).

## Mid-term (larger, less-defined pieces)

- **ZF 8HP70 transmission decision.** Whether/when this swap happens is
  still open. The Transmission screen exists today as a UI mock ahead of
  that decision — it reads real `telemetry.gear` but everything else
  (torque reduction, oil temp, lockup, shift status) is fixed placeholder
  data, and its drive-mode buttons only change local state. No
  `TransmissionProvider` interface has been built yet, on purpose: that
  would be speculative infrastructure for a protocol that doesn't have a
  confirmed spec yet. Once the swap (or a decision not to swap) happens and
  a real CAN/data spec exists, build the provider then, following the same
  pattern as `TelemetryProvider`/`LightingProvider`.
- **Real audio backend.** Volume is now wired to real YouTube playback (the
  IFrame Player API's `setVolume()` in a plain browser, `<webview>`
  mute-at-zero in Electron — see
  [ARCHITECTURE.md](ARCHITECTURE.md#media-system-audio-backend-mock--real-spotifyyoutube-oauth--real-youtube)).
  Front/Rear/Subwoofer and EQ presets stay mock — no source in this app
  exposes a Web Audio-accessible signal to filter (YouTube's audio lives in
  a cross-origin IFrame/webview), so real band EQ needs either a from-scratch
  amplifier/DSP control path, or a locally-decoded audio source this app
  can route through a `BiquadFilterNode` graph itself. Spotify playback
  specifically would need the Web Playback SDK, a separate and materially
  larger piece of work since Spotify has no public embed the way YouTube
  does.
- **Real Bluetooth pairing.** WiFi settings are real (Windows `netsh wlan`
  scan/connect from the Electron main process — see `src/network/`).
  Bluetooth has no equivalent simple scriptable CLI on Windows, so it stays
  mock-only for now — same precedent as CAN/ESP32/button-panel above. A
  real implementation would need a native Node module or a WinRT/PowerShell
  bridge; the provider interface (`BluetoothProvider.ts`) is already shaped
  so a real implementation slots in without touching the Settings UI.
- **Live display-profile-driven resizing.** `AppSettings.displayProfile` is
  persisted but not wired to any live viewport scaling/letterboxing today
  (see [DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md)) — worth revisiting only if
  a real deployment target's screen doesn't match one of the three tested
  resolutions closely enough for the current flex/grid layouts to look
  right as-is.
- **Turbo and Diagnostics screens.** `/turbo` is a styled placeholder
  (turbo monitoring currently lives on `/performance`); `/diagnostics` is a
  styled placeholder with no fault-history view built yet. Both render real
  UI, not blank routes, so there's no urgency, but they're the two
  remaining "not yet built out" screens.

## Explicitly out of scope until a separate, approved design exists

Real ECU writing, engine map switching, gearbox control, and boost control.
This isn't a roadmap item with a "later" — see
[SAFETY_LIMITS.md](SAFETY_LIMITS.md) for why it's structurally excluded
from the provider pattern the rest of this roadmap follows, and what would
have to happen before it could ever be added.

## Adapting this to the RX-8 cockpit

The physical installation steps, once a given subsystem's real provider is
built and bench-tested. None of this has happened yet — it's captured here
so the plan exists in writing before it's needed.

### Compute and display

- Mount the Intel N150 mini PC (or a Raspberry Pi 5, if that path is taken
  instead) somewhere with airflow — a dash/center-console cavity in an RX-8
  runs warm, especially in summer with the car parked in sun, and a fanless
  mini PC's thermal budget should be checked against realistic in-cabin
  temperatures, not just an office desk.
- Mount the touchscreen in place of the stock center stack. Confirm which
  of the three tested resolutions (1024×600 / 1280×720 / 1920×720 — see
  [DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md)) actually fits the RX-8's dash
  opening before ordering a panel; the ultrawide 1920×720 profile exists
  specifically because a bar-shaped opening is more realistic for this
  chassis than a standard 16:9 rectangle.
- Power the mini PC and display from an ignition-switched 12V feed (so the
  system boots with the car, not staying on and draining the battery) via
  an appropriately-rated buck converter/automotive power supply sized for
  the mini PC's actual draw, with enough hold-up capacitance or a soft
  shutdown signal to avoid corrupting storage on a hard ignition-off.
- Run `scripts\Install-Autostart.ps1` (see
  [DISPLAY_LAYOUTS.md](DISPLAY_LAYOUTS.md#deploying-as-a-kiosk)) so the
  kiosk browser launches automatically at logon, and set that Windows user
  to sign in automatically at boot so it comes up with no visible OS
  desktop/taskbar/login prompt.

### EMU Black CAN wiring

- Confirm the EMU Black's EmuCAN broadcast configuration in ECUMASTER's own
  EmuStudio software *before* writing `EmuBlackDecoder.ts`'s real frame
  decoding — see [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md).
  Tap the CAN bus with a proper CAN transceiver/interface appropriate to
  the mini PC's available ports (there is no CAN transport dependency
  installed in this project yet — that's a separate, explicit decision).
- Bench-test the real provider against EmuStudio's own live readout with
  the engine off, then idling, before trusting this app's display while
  driving.

### ESP32 lighting install

- Install the ESP32-S3 near the fiber-optic driver hardware for the
  peacock-eye roof rig, wired to whichever transport is chosen (see
  [LIGHTING_ESP32_INTEGRATION.md](LIGHTING_ESP32_INTEGRATION.md)).
- Confirm the driver hardware's real current/brightness limits and clamp
  `EspLightingProvider`'s brightness range to match — the mock UI's 0-100%
  scale doesn't know about physical hardware limits.

### Reusing the OEM navigation panel

- Extract the button panel from the stock nav unit and identify its
  connector/pinout before deciding GPIO vs. serial vs. CAN (see
  [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md)) — the physical
  connector often constrains the transport choice more than software
  preference does.
- Re-label or overlay the panel's printed button legends to match their
  new `DEFAULT_BUTTON_MAP` functions, since they'll no longer do what the
  factory printing says.

### General

- Every real-hardware step above should be validated with the car
  stationary (ideally on a lift or with wheels chocked, engine off or at
  idle) before relying on any of it while driving — this applies doubly to
  anything touching the EMU Black CAN bus, per
  [SAFETY_LIMITS.md](SAFETY_LIMITS.md).
- Keep the mock providers intact and selectable (via
  `AppSettings.telemetrySource` and equivalent future settings for
  lighting/buttons) even after real hardware exists — they remain useful
  for UI development and demoing the cockpit without the car present.
