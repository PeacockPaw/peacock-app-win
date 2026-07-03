import type { ErrorCode, WarningLevel } from './telemetry.types';

/**
 * Single source of truth for every warning/fault threshold in the app.
 * Any provider (mock today, CAN/EMU later) must run its raw sensor readings
 * through `evaluateWarnings()` rather than deciding warnings itself — this
 * keeps the thresholds in one place and guarantees mock and real data behave
 * identically once a real provider exists.
 */
export const WARNING_THRESHOLDS = {
  coolantTempC: { caution: 100, warning: 105, critical: 112 },
  oilTempC: { caution: 115, warning: 122, critical: 132 },
  intakeTempC: { caution: 45, warning: 55, critical: 65 },
  oilPressureBarMin: { warning: 1.0, critical: 0.6 },
  fuelPressureBarMin: { warning: 2.5 },
  boostOverBar: { warning: 0.15, critical: 0.3 },
  batteryVoltage: { lowCaution: 12.6, lowWarning: 12.0, highCaution: 14.8 },
  lambda: { lean: 1.2, rich: 0.7 },
} as const;

const LEVEL_RANK: Record<WarningLevel, number> = { normal: 0, caution: 1, warning: 2, critical: 3 };

function maxLevel(a: WarningLevel, b: WarningLevel): WarningLevel {
  return LEVEL_RANK[b] > LEVEL_RANK[a] ? b : a;
}

/**
 * Human-readable label for each error code — the single place display text
 * for a fault is defined, so `WarningBanner`, the Engine screen's active-fault
 * list, and its warning log all agree on wording.
 */
export const ERROR_LABELS: Record<ErrorCode, string> = {
  LOW_OIL_PRESSURE: 'Low Oil Pressure',
  HIGH_COOLANT_TEMP: 'High Coolant Temp',
  HIGH_OIL_TEMP: 'High Oil Temp',
  LOW_FUEL_PRESSURE: 'Low Fuel Pressure',
  LAMBDA_FAULT: 'Lambda Fault',
  LOW_BATTERY: 'Low Battery',
  OVERBOOST: 'Overboost',
  HIGH_INTAKE_TEMP: 'High Intake Temp',
  DEMO_MOCK_WARNING: 'Demo Warning (Mock Data)',
};

/** Error codes that represent a genuine engine fault and should light the CEL. */
const CEL_TRIGGERING_ERRORS = new Set<ErrorCode>([
  'LOW_OIL_PRESSURE',
  'HIGH_COOLANT_TEMP',
  'HIGH_OIL_TEMP',
  'LAMBDA_FAULT',
  'OVERBOOST',
]);

export interface WarningInput {
  rpm: number;
  idleRpm: number;
  coolantTempC: number;
  oilTempC: number;
  intakeTempC: number;
  oilPressureBar: number;
  fuelPressureBar: number;
  boostBar: number;
  boostTargetBar: number;
  batteryVoltage: number;
  lambda: number;
  /** Whether the mock demo-warning window is currently active. Real providers always pass false. */
  demoWarningActive: boolean;
}

export interface WarningResult {
  warningLevel: WarningLevel;
  errors: ErrorCode[];
  celActive: boolean;
}

/** Centralized threshold evaluation. The only place warning/fault decisions are made. */
export function evaluateWarnings(input: WarningInput): WarningResult {
  const t = WARNING_THRESHOLDS;
  let level: WarningLevel = 'normal';
  const errors: ErrorCode[] = [];

  if (input.coolantTempC >= t.coolantTempC.critical) {
    level = maxLevel(level, 'critical');
    errors.push('HIGH_COOLANT_TEMP');
  } else if (input.coolantTempC >= t.coolantTempC.warning) {
    level = maxLevel(level, 'warning');
    errors.push('HIGH_COOLANT_TEMP');
  } else if (input.coolantTempC >= t.coolantTempC.caution) {
    level = maxLevel(level, 'caution');
  }

  if (input.oilTempC >= t.oilTempC.critical) {
    level = maxLevel(level, 'critical');
    errors.push('HIGH_OIL_TEMP');
  } else if (input.oilTempC >= t.oilTempC.warning) {
    level = maxLevel(level, 'warning');
    errors.push('HIGH_OIL_TEMP');
  } else if (input.oilTempC >= t.oilTempC.caution) {
    level = maxLevel(level, 'caution');
  }

  if (input.rpm > input.idleRpm * 1.2) {
    if (input.oilPressureBar <= t.oilPressureBarMin.critical) {
      level = maxLevel(level, 'critical');
      errors.push('LOW_OIL_PRESSURE');
    } else if (input.oilPressureBar <= t.oilPressureBarMin.warning) {
      level = maxLevel(level, 'warning');
      errors.push('LOW_OIL_PRESSURE');
    }
  }

  if (input.intakeTempC >= t.intakeTempC.critical) {
    level = maxLevel(level, 'critical');
    errors.push('HIGH_INTAKE_TEMP');
  } else if (input.intakeTempC >= t.intakeTempC.warning) {
    level = maxLevel(level, 'warning');
    errors.push('HIGH_INTAKE_TEMP');
  } else if (input.intakeTempC >= t.intakeTempC.caution) {
    level = maxLevel(level, 'caution');
  }

  if (input.fuelPressureBar <= t.fuelPressureBarMin.warning) {
    level = maxLevel(level, 'warning');
    errors.push('LOW_FUEL_PRESSURE');
  }

  const boostOver = input.boostBar - input.boostTargetBar;
  if (boostOver >= t.boostOverBar.critical) {
    level = maxLevel(level, 'critical');
    errors.push('OVERBOOST');
  } else if (boostOver >= t.boostOverBar.warning) {
    level = maxLevel(level, 'warning');
    errors.push('OVERBOOST');
  }

  if (input.batteryVoltage <= t.batteryVoltage.lowWarning) {
    level = maxLevel(level, 'warning');
    errors.push('LOW_BATTERY');
  } else if (
    input.batteryVoltage <= t.batteryVoltage.lowCaution ||
    input.batteryVoltage >= t.batteryVoltage.highCaution
  ) {
    level = maxLevel(level, 'caution');
  }

  if (input.lambda >= t.lambda.lean || input.lambda <= t.lambda.rich) {
    level = maxLevel(level, 'warning');
    errors.push('LAMBDA_FAULT');
  }

  if (input.demoWarningActive) {
    level = maxLevel(level, 'caution');
    errors.push('DEMO_MOCK_WARNING');
  }

  const celActive = errors.some((e) => CEL_TRIGGERING_ERRORS.has(e));

  return { warningLevel: level, errors, celActive };
}

/**
 * Per-value UI status (for coloring a single stat tile/row), derived from the
 * same `WARNING_THRESHOLDS` config `evaluateWarnings()` uses. Screens must
 * call these rather than hand-rolling their own comparisons, so every screen
 * agrees on what counts as "warn" or "danger" for a given channel.
 */
export type TileStatus = 'ok' | 'warn' | 'danger';

/** Generic single-direction threshold check (e.g. temperature: higher is worse). */
export function tileStatus(value: number, warnAt: number, dangerAt: number, lowerIsWorse = false): TileStatus {
  if (lowerIsWorse) {
    if (value <= dangerAt) return 'danger';
    if (value <= warnAt) return 'warn';
    return 'ok';
  }
  if (value >= dangerAt) return 'danger';
  if (value >= warnAt) return 'warn';
  return 'ok';
}

/** Lambda (and, by extension, its derived AFR) reads "warn" outside the lean/rich band. */
export function lambdaStatus(lambda: number): TileStatus {
  const { lean, rich } = WARNING_THRESHOLDS.lambda;
  return lambda >= lean || lambda <= rich ? 'warn' : 'ok';
}

/** Battery voltage is two-sided: too low OR too high both read as a state worth flagging. */
export function batteryStatus(voltage: number): TileStatus {
  const { lowWarning, lowCaution, highCaution } = WARNING_THRESHOLDS.batteryVoltage;
  if (voltage <= lowWarning) return 'danger';
  if (voltage <= lowCaution || voltage >= highCaution) return 'warn';
  return 'ok';
}

/** The boost level (in bar) at which a given target starts reading as overboost — one place for `BoostGauge`, trend graphs, and turbo-state logic to agree on the line. */
export function overboostThresholdBar(boostTargetBar: number): number {
  return boostTargetBar + WARNING_THRESHOLDS.boostOverBar.warning;
}
