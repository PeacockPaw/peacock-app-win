import { ENGINE_MAPS, type EngineMap, type Gear, type TelemetrySnapshot } from '../telemetry.types';
import type { TelemetryProvider } from '../TelemetryProvider';
import { evaluateWarnings } from '../warningRules';

const TICK_MS = 100;

const GEAR_RATIOS: Record<Exclude<Gear, 'N' | 'R' | 'P'>, number> = {
  1: 4.71,
  2: 3.14,
  3: 2.11,
  4: 1.67,
  5: 1.29,
  6: 1.0,
  7: 0.84,
  8: 0.67,
};

const IDLE_RPM = 900;
/** How long a triggered demo warning stays active before clearing. */
const DEMO_WARNING_DURATION_MS = 4000;
/** First demo warning fires shortly after start so the feature is visible without waiting. */
const DEMO_WARNING_FIRST_DELAY_MS = 6000;
/** Mean time between subsequent demo warnings, in ms (probabilistic, not exact). */
const DEMO_WARNING_MEAN_INTERVAL_MS = 90_000;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(current: number, target: number, rate: number): number {
  return current + (target - current) * rate;
}

/**
 * Smoothly wanders a value toward randomly chosen targets, producing
 * plausible "driver input" style motion instead of pure noise.
 */
class WanderingSignal {
  private value: number;
  private target: number;
  private min: number;
  private max: number;
  private retargetChance: number;
  private smoothing: number;

  constructor(initial: number, min: number, max: number, retargetChance: number, smoothing: number) {
    this.value = initial;
    this.target = initial;
    this.min = min;
    this.max = max;
    this.retargetChance = retargetChance;
    this.smoothing = smoothing;
  }
  next(): number {
    if (Math.random() < this.retargetChance) {
      this.target = this.min + Math.random() * (this.max - this.min);
    }
    this.value = lerp(this.value, this.target, this.smoothing);
    return this.value;
  }
}

/**
 * Generates realistic-looking mock telemetry for development and demos.
 * Simulates a rolling drive cycle (idle -> accelerate -> cruise -> decelerate)
 * rather than pure random noise, so gauges move the way a real car would.
 *
 * Warning/fault decisions are never made here directly — every snapshot's
 * `warningLevel` / `errors` / `celActive` come from the centralized
 * `evaluateWarnings()` in `warningRules.ts`, the same function a future real
 * provider would use.
 */
export class MockTelemetryProvider implements TelemetryProvider {
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(snapshot: TelemetrySnapshot) => void>();
  private snapshot: TelemetrySnapshot | null = null;

  private engineMap: EngineMap = ENGINE_MAPS[1]; // Sport, fixed for now

  private throttle = new WanderingSignal(0, 0, 100, 0.03, 0.08);
  private speed = 0;
  private rpm = IDLE_RPM;
  private gear: Gear = 1;
  private coolantTempC = 78;
  private oilTempC = 82;
  private iat = new WanderingSignal(28, 18, 40, 0.02, 0.05);
  private batteryVoltage = new WanderingSignal(13.8, 13.4, 14.6, 0.02, 0.1);
  private shiftCooldown = 0;

  private tickCount = 0;
  private demoWarningUntil = 0;
  private demoWarningShownOnce = false;
  private overshootBar = 0;
  private demoWarningsEnabled = true;

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  /** Lets Settings turn off the periodic fake demo warning without stopping the rest of the simulation. */
  setDemoWarningsEnabled(enabled: boolean): void {
    this.demoWarningsEnabled = enabled;
    if (!enabled) this.demoWarningUntil = 0;
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  subscribe(listener: (snapshot: TelemetrySnapshot) => void): () => void {
    this.listeners.add(listener);
    if (this.snapshot) listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  getSnapshot(): TelemetrySnapshot | null {
    return this.snapshot;
  }

  private tick(): void {
    this.tickCount += 1;
    const rpmLimit = this.engineMap.rpmLimit;
    const throttlePercent = clamp(this.throttle.next(), 0, 100);

    // Drivetrain: throttle drives acceleration/deceleration of road speed.
    const dtSeconds = TICK_MS / 1000;
    const accel = (throttlePercent - 22) * 0.06; // coasting deceleration when off-throttle
    this.speed = clamp(this.speed + accel * dtSeconds * 10, 0, 290);

    // Automatic-style gear selection from an 8HP70-like ratio spread.
    if (this.shiftCooldown > 0) {
      this.shiftCooldown -= dtSeconds;
    } else if (typeof this.gear === 'number') {
      const upshiftSpeed = this.gear * 32;
      const downshiftSpeed = (this.gear - 1) * 26;
      if (this.speed > upshiftSpeed && this.gear < 8) {
        this.gear = (this.gear + 1) as Gear;
        this.shiftCooldown = 0.6;
      } else if (this.speed < downshiftSpeed && this.gear > 1) {
        this.gear = (this.gear - 1) as Gear;
        this.shiftCooldown = 0.6;
      }
    }

    const ratio = typeof this.gear === 'number' ? GEAR_RATIOS[this.gear] : 1;
    // Tuned so RPM sits solidly above idle mid-gear and comfortably below
    // redline in top gear at max speed — a too-small constant here previously
    // meant the computed target stayed below idle and got floored, so RPM
    // never moved off idle regardless of throttle/speed.
    const RPM_PER_MPS_PER_RATIO = 90;
    const wheelRpmEquivalent = IDLE_RPM + (this.speed / 3.6) * RPM_PER_MPS_PER_RATIO * ratio;
    this.rpm = clamp(lerp(this.rpm, Math.max(IDLE_RPM, wheelRpmEquivalent), 0.25), IDLE_RPM, rpmLimit);

    // Boost builds with RPM + throttle, target set by the active engine map.
    const boostTargetBar = 1.6;
    const spool = clamp((this.rpm - 2200) / 3000, 0, 1) * clamp(throttlePercent / 100, 0, 1);
    // Occasional wastegate overshoot when fully spooled at high load, so the
    // simulation can actually demonstrate the overboost warning state rather
    // than asymptotically approach (and never cross) the target. Ramps up
    // fast and decays slowly (like a real wastegate flutter event) so the
    // excursion is visible for a couple of seconds, not a single 100ms tick.
    const overshootTarget = spool >= 0.85 && Math.random() < 0.06 ? 0.2 + Math.random() * 0.2 : 0;
    this.overshootBar = lerp(this.overshootBar, overshootTarget, overshootTarget > this.overshootBar ? 0.3 : 0.05);
    const boostBar = clamp(
      spool * boostTargetBar + this.overshootBar + (Math.random() - 0.5) * 0.03,
      0,
      boostTargetBar + 0.4,
    );
    const mapKpa = 30 + (throttlePercent / 100) * 70 + boostBar * 30;

    // Thermals drift slowly toward load-dependent targets (slow warm-up from a cold start).
    const coolantTarget = 88 + throttlePercent * 0.04;
    const oilTarget = 95 + throttlePercent * 0.08;
    this.coolantTempC = lerp(this.coolantTempC, coolantTarget, 0.01);
    this.oilTempC = lerp(this.oilTempC, oilTarget, 0.008);

    const oilPressureBar = clamp(1.0 + (this.rpm / rpmLimit) * 4.2, 0.8, 5.5);
    const fuelPressureBar = clamp(3.0 + boostBar * 1.0 + (Math.random() - 0.5) * 0.05, 2.8, 5.0);

    const lambda = clamp(0.98 - (throttlePercent / 100) * 0.15 + (Math.random() - 0.5) * 0.02, 0.72, 1.05);
    const afr = lambda * 14.7;

    const batteryVoltage = this.batteryVoltage.next();
    const intakeTempC = this.iat.next();

    // Demo warning: fires once shortly after startup (so the feature is visible
    // without waiting), then occasionally at random. Purely cosmetic — see
    // ErrorCode.DEMO_MOCK_WARNING and warningRules.ts for how it's labelled.
    const now = Date.now();
    const elapsedMs = this.tickCount * TICK_MS;
    if (this.demoWarningsEnabled && now >= this.demoWarningUntil) {
      if (!this.demoWarningShownOnce && elapsedMs >= DEMO_WARNING_FIRST_DELAY_MS) {
        this.demoWarningShownOnce = true;
        this.demoWarningUntil = now + DEMO_WARNING_DURATION_MS;
      } else if (this.demoWarningShownOnce && Math.random() < TICK_MS / DEMO_WARNING_MEAN_INTERVAL_MS) {
        this.demoWarningUntil = now + DEMO_WARNING_DURATION_MS;
      }
    }
    const demoWarningActive = this.demoWarningsEnabled && now < this.demoWarningUntil;

    const { warningLevel, errors, celActive } = evaluateWarnings({
      rpm: this.rpm,
      idleRpm: IDLE_RPM,
      coolantTempC: this.coolantTempC,
      oilTempC: this.oilTempC,
      intakeTempC,
      oilPressureBar,
      fuelPressureBar,
      boostBar,
      boostTargetBar,
      batteryVoltage,
      lambda,
      demoWarningActive,
    });

    this.snapshot = {
      timestamp: now,
      rpm: Math.round(this.rpm),
      rpmLimit,
      speed: Math.round(this.speed * 10) / 10,
      boostBar: Math.round(boostBar * 100) / 100,
      boostTargetBar,
      mapKpa: Math.round(mapKpa * 10) / 10,
      throttlePercent: Math.round(throttlePercent),
      coolantTempC: Math.round(this.coolantTempC * 10) / 10,
      intakeTempC: Math.round(intakeTempC * 10) / 10,
      oilTempC: Math.round(this.oilTempC * 10) / 10,
      oilPressureBar: Math.round(oilPressureBar * 100) / 100,
      fuelPressureBar: Math.round(fuelPressureBar * 100) / 100,
      lambda: Math.round(lambda * 1000) / 1000,
      afr: Math.round(afr * 10) / 10,
      batteryVoltage: Math.round(batteryVoltage * 100) / 100,
      gear: this.gear,
      transmissionMode: 'Sport',
      engineMap: this.engineMap,
      celActive,
      warningLevel,
      errors,
    };

    for (const listener of this.listeners) listener(this.snapshot);
  }
}
