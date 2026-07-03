# Telemetry Model

The complete reference for `TelemetrySnapshot` — the single typed shape
every screen reads and every provider (mock today, EMU Black CAN later)
must produce. For the provider architecture and data-flow diagram, see
[ARCHITECTURE.md#telemetry-data-flow](ARCHITECTURE.md#telemetry-data-flow);
for the real-CAN integration plan specifically, see
[EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md).

All of this is defined in `src/telemetry/telemetry.types.ts` and
`src/telemetry/warningRules.ts` — this document explains it, it doesn't
replace reading the source for exact current values.

## `TelemetrySnapshot`

| Field | Type | Meaning |
|---|---|---|
| `timestamp` | `number` | ms since epoch when this snapshot was produced |
| `rpm` | `number` | Engine speed |
| `rpmLimit` | `number` | Rev limit for the **currently active** `engineMap` — the redline a gauge should show is data-driven, not a hardcoded UI constant |
| `speed` | `number` | Vehicle speed, km/h |
| `boostBar` | `number` | Manifold boost pressure, bar |
| `boostTargetBar` | `number` | Target boost for current conditions, bar — compared against `boostBar` for overboost detection |
| `mapKpa` | `number` | Manifold absolute pressure, kPa |
| `throttlePercent` | `number` | Throttle position, 0-100% |
| `coolantTempC` | `number` | Coolant temperature, °C |
| `intakeTempC` | `number` | Intake air temperature, °C |
| `oilTempC` | `number` | Oil temperature, °C |
| `oilPressureBar` | `number` | Oil pressure, bar |
| `fuelPressureBar` | `number` | Fuel pressure, bar |
| `lambda` | `number` | Lambda (stoichiometric ratio, 1.0 = stoich) |
| `afr` | `number` | Air-fuel ratio, derived from lambda (`lambda * 14.7` for gasoline) |
| `batteryVoltage` | `number` | Battery/electrical system voltage |
| `gear` | `Gear` | Current gear |
| `transmissionMode` | `TransmissionMode` | Current transmission mode |
| `engineMap` | `EngineMap` | The active engine map (id, name, and its own `rpmLimit`) |
| `celActive` | `boolean` | Check-engine / MIL lamp state |
| `warningLevel` | `WarningLevel` | Aggregate severity across all active `errors` — computed centrally, never per-screen |
| `errors` | `ErrorCode[]` | All currently-active fault/advisory codes |

### Supporting types

```ts
type Gear = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'N' | 'R' | 'P';
type TransmissionMode = 'Comfort' | 'Sport' | 'Sport+' | 'Manual' | 'Winter';

interface EngineMap {
  id: number;
  name: string;
  rpmLimit: number;   // this map's rev limit — feeds TelemetrySnapshot.rpmLimit
}
```

`ENGINE_MAPS` (`telemetry.types.ts`) is the fixed catalog of engine maps:

| id | name | rpmLimit |
|---|---|---|
| 1 | Street | 6800 |
| 2 | Sport | 7200 |
| 3 | Track | 7800 |
| 4 | Valet | 4000 |

This catalog is also reused by the Physical Buttons screen's demo
"Select Engine Map" cycling — for display naming consistency only; that
demo cycling is screen-local state and never writes back to
`telemetry.engineMap`. See [PHYSICAL_BUTTONS_PLAN.md](PHYSICAL_BUTTONS_PLAN.md).

### `ErrorCode`

```ts
type ErrorCode =
  | 'LOW_OIL_PRESSURE'
  | 'HIGH_COOLANT_TEMP'
  | 'HIGH_OIL_TEMP'
  | 'LOW_FUEL_PRESSURE'
  | 'LAMBDA_FAULT'
  | 'LOW_BATTERY'
  | 'OVERBOOST'
  | 'HIGH_INTAKE_TEMP'
  | 'DEMO_MOCK_WARNING';
```

`DEMO_MOCK_WARNING` is never a real fault — it exists purely so the warning
UI can be exercised without real hardware. Any screen that renders it must
render it visibly labelled as a demo (dashed border, flask icon, "DEMO"
tag — see `WarningBanner`), never indistinguishable from a genuine fault.
It can be disabled entirely via `AppSettings.demoWarningsEnabled`.

### `WarningLevel`

```ts
type WarningLevel = 'normal' | 'caution' | 'warning' | 'critical';
```

Ranked in that order; the UI only lets severity color/pulse the chrome
subtly (e.g. `TopStatusBar`'s border tint, which pulses only at `critical`)
— never a full-screen alarm.

## Warning thresholds — the single source of truth

`src/telemetry/warningRules.ts` is the **only** place in the codebase
allowed to decide `warningLevel`, `errors`, or `celActive`. A provider
computes raw sensor values, then calls `evaluateWarnings(input)` — it must
never decide warnings itself. This guarantees mock and real (CAN) data
produce identical warning behavior for identical readings.

```ts
export const WARNING_THRESHOLDS = {
  coolantTempC: { caution: 100, warning: 105, critical: 112 },
  oilTempC: { caution: 115, warning: 122, critical: 132 },
  intakeTempC: { caution: 45, warning: 55, critical: 65 },
  oilPressureBarMin: { warning: 1.0, critical: 0.6 },
  fuelPressureBarMin: { warning: 2.5 },
  boostOverBar: { warning: 0.15, critical: 0.3 },   // margin ABOVE boostTargetBar
  batteryVoltage: { lowCaution: 12.6, lowWarning: 12.0, highCaution: 14.8 },
  lambda: { lean: 1.2, rich: 0.7 },
} as const;
```

`evaluateWarnings(input: WarningInput): WarningResult` takes the raw values
(`rpm`, `idleRpm`, all the temps/pressures above, `boostBar`,
`boostTargetBar`, `batteryVoltage`, `lambda`, and `demoWarningActive`) and
returns `{ warningLevel, errors, celActive }`. Not every error triggers the
CEL — only a fixed set representing genuine engine faults
(`LOW_OIL_PRESSURE`, `HIGH_COOLANT_TEMP`, `HIGH_OIL_TEMP`, `LAMBDA_FAULT`,
`OVERBOOST`); the rest (`LOW_BATTERY`, `HIGH_INTAKE_TEMP`,
`DEMO_MOCK_WARNING`) raise a warning without lighting the MIL.

`overboostThresholdBar(boostTargetBar)` (also in `warningRules.ts`) returns
the boost level at which a given target starts reading as overboost — used
by `BoostGauge`, the Performance screen's trend-graph reference line, and
the turbo-state ladder, so all three agree on the exact same line.

`ERROR_LABELS: Record<ErrorCode, string>` is the single place display text
for a fault is defined — every screen that shows a fault (the Engine
screen's active-fault list, its warning log, `WarningBanner`) pulls text
from here rather than hardcoding a label.

### Per-value UI status helpers

Also exported from `warningRules.ts`, for coloring a single stat
consistently everywhere it appears:

- **`tileStatus(value, warnAt, dangerAt, lowerIsWorse?)`** — generic
  single-direction threshold (e.g. temperature: higher is worse; oil
  pressure: lower is worse, via `lowerIsWorse = true`).
- **`lambdaStatus(lambda)`** — reads "warn" outside the lean/rich band.
- **`batteryStatus(voltage)`** — two-sided: too low **or** too high both
  flag.

No screen or component is allowed to hand-roll its own threshold
comparison — even a single number on a diagnostics card calls one of these.

## `TelemetryProvider` — the interface

```ts
interface TelemetryProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (snapshot: TelemetrySnapshot) => void): () => void;
  getSnapshot(): TelemetrySnapshot;
  /** Optional — only the mock provider implements this. */
  setDemoWarningsEnabled?(enabled: boolean): void;
}
```

**Deliberately read-only forever.** There is no setter for any engine
value, gear, or engine map on this interface, and there must never be one —
see [SAFETY_LIMITS.md](SAFETY_LIMITS.md). Screens depend only on this
interface via `useTelemetry()` (`TelemetryContext.tsx`), never on a
concrete provider, so swapping `MockTelemetryProvider` for a real
`EmuBlackCanProvider` is a one-line change in `src/app/App.tsx`.

## `MockTelemetryProvider` — today's only implementation

Simulates a plausible rolling drive cycle, ticking every 100ms:

- RPM and speed move smoothly (not jumpy random noise) and are tied
  together through gear ratios.
- Boost correlates with RPM and throttle, and additionally simulates an
  occasional wastegate-overshoot excursion (ramps up fast, decays slowly
  over ~1-2s) so the overboost warning state is actually reachable while
  watching it live, not just theoretically coded.
- Oil pressure rises with RPM; coolant/oil temps warm up slowly toward
  load-dependent targets; lambda/AFR shift with throttle.
- Fires an occasional demo warning (`DEMO_MOCK_WARNING`) — first around 6s
  after start, then probabilistically every ~90s mean interval — purely to
  prove the warning system works without real hardware. Can be disabled via
  `AppSettings.demoWarningsEnabled`.

No UI component generates or decides a telemetry value — `Math.random()` (or
any signal generation) is only allowed to appear inside this file.

## Building a real provider

See [EMU_BLACK_CAN_INTEGRATION.md](EMU_BLACK_CAN_INTEGRATION.md) for the
complete, EMU-Black-specific walkthrough (expected CAN channel mapping,
transport options, step-by-step plan, safety requirements). In short: a new
provider implements `TelemetryProvider`, produces the exact same
`TelemetrySnapshot` shape (no new fields, no renamed fields, no
provider-specific parallel model), runs its computed values through
`evaluateWarnings()` rather than deciding warnings itself, and gets swapped
into `TelemetryProviderRoot` in `src/app/App.tsx` — no screen changes
required.
