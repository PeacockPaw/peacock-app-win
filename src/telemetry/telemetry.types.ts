/**
 * Core telemetry data model shared by every provider (mock, CAN/EMU, etc.)
 * and every screen in the UI. Keep this the single source of truth for
 * "what a snapshot of the car looks like".
 */

export type Gear = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'N' | 'R' | 'P';

export type TransmissionMode = 'Comfort' | 'Sport' | 'Sport+' | 'Manual' | 'Winter';

export interface EngineMap {
  id: number;
  name: string;
  /** Rev limit for this map, in RPM. Feeds `TelemetrySnapshot.rpmLimit`. */
  rpmLimit: number;
}

/**
 * Fault/advisory codes a provider (or the centralized warning logic in
 * `warningRules.ts`) can raise. `DEMO_MOCK_WARNING` is never real — it exists
 * purely so the warning UI can be exercised without real hardware; screens
 * must render it visibly labelled as a demo, never as a genuine fault.
 */
export type ErrorCode =
  | 'LOW_OIL_PRESSURE'
  | 'HIGH_COOLANT_TEMP'
  | 'HIGH_OIL_TEMP'
  | 'LOW_FUEL_PRESSURE'
  | 'LAMBDA_FAULT'
  | 'LOW_BATTERY'
  | 'OVERBOOST'
  | 'HIGH_INTAKE_TEMP'
  | 'DEMO_MOCK_WARNING';

/** Overall severity computed by the centralized warning logic. */
export type WarningLevel = 'normal' | 'caution' | 'warning' | 'critical';

export interface TelemetrySnapshot {
  /** ms since epoch when this snapshot was produced */
  timestamp: number;

  rpm: number;
  /** Rev limit for the currently active engine map. */
  rpmLimit: number;
  speed: number;

  boostBar: number;
  boostTargetBar: number;
  mapKpa: number;
  throttlePercent: number;

  coolantTempC: number;
  intakeTempC: number;
  oilTempC: number;
  oilPressureBar: number;
  fuelPressureBar: number;

  lambda: number;
  afr: number;

  batteryVoltage: number;

  gear: Gear;
  transmissionMode: TransmissionMode;
  engineMap: EngineMap;

  /** Check-engine / MIL lamp state. */
  celActive: boolean;
  /** Aggregate severity across all active `errors`, computed centrally. */
  warningLevel: WarningLevel;
  errors: ErrorCode[];
}

export const ENGINE_MAPS: EngineMap[] = [
  { id: 1, name: 'Street', rpmLimit: 6800 },
  { id: 2, name: 'Sport', rpmLimit: 7200 },
  { id: 3, name: 'Track', rpmLimit: 7800 },
  { id: 4, name: 'Valet', rpmLimit: 4000 },
];
