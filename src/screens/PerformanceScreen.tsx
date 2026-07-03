import { useTelemetry } from '../telemetry/TelemetryContext';
import { WARNING_THRESHOLDS, lambdaStatus, overboostThresholdBar } from '../telemetry/warningRules';
import { BoostGauge } from '../components/BoostGauge';
import { GaugeCard } from '../components/GaugeCard';
import { ValueCard } from '../components/ValueCard';
import { TrendGraph } from '../components/TrendGraph';
import { TurboStatusIndicator, type TurboState } from '../components/TurboStatusIndicator';

const VACUUM_THRESHOLD_BAR = 0.05;
const APPROACHING_TARGET_MARGIN_BAR = 0.15;

function computeTurboState(boostBar: number, boostTargetBar: number, isOverboost: boolean): TurboState {
  if (isOverboost) return 'overboost';
  if (boostBar <= VACUUM_THRESHOLD_BAR) return 'vacuum';
  if (boostBar >= boostTargetBar - APPROACHING_TARGET_MARGIN_BAR) return 'target';
  return 'building';
}

export function PerformanceScreen() {
  const telemetry = useTelemetry();

  if (!telemetry) {
    return (
      <div className="flex h-full w-full items-center justify-center text-pc-text-muted">Connecting to telemetry…</div>
    );
  }

  const {
    rpm,
    boostBar,
    boostTargetBar,
    mapKpa,
    throttlePercent,
    lambda,
    afr,
    intakeTempC,
    fuelPressureBar,
    errors,
  } = telemetry;

  const t = WARNING_THRESHOLDS;
  const isOverboost = errors.includes('OVERBOOST');
  const overboostFrom = overboostThresholdBar(boostTargetBar);
  const turboState = computeTurboState(boostBar, boostTargetBar, isOverboost);

  return (
    <div className="flex h-full w-full flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">
          Turbo &amp; Engine Load
        </h1>
        <TurboStatusIndicator state={turboState} />
      </div>

      <div className="flex min-h-0 flex-1 items-stretch gap-3">
        <GaugeCard>
          <BoostGauge boostBar={boostBar} boostTargetBar={boostTargetBar} size={150} />
        </GaugeCard>

        <div className="grid flex-1 grid-cols-4 grid-rows-2 gap-2">
          <ValueCard label="MAP" value={mapKpa.toFixed(0)} unit="kPa" />
          <ValueCard label="Throttle" value={throttlePercent.toFixed(0)} unit="%" />
          <ValueCard label="RPM" value={rpm.toLocaleString()} />
          <ValueCard
            label="Fuel Pressure"
            value={fuelPressureBar.toFixed(1)}
            unit="bar"
            status={fuelPressureBar <= t.fuelPressureBarMin.warning ? 'warn' : 'ok'}
          />
          <ValueCard label="Lambda" value={lambda.toFixed(2)} status={lambdaStatus(lambda)} />
          <ValueCard label="AFR" value={afr.toFixed(1)} />
          <ValueCard label="Intake Air" value={intakeTempC.toFixed(0)} unit="°C" />
        </div>
      </div>

      <div className="grid h-[130px] flex-shrink-0 grid-cols-2 gap-3">
        <TrendGraph
          label="Boost Trend"
          value={boostBar}
          unit="bar"
          min={0}
          max={2}
          color="var(--pc-turquoise-bright)"
          formatValue={(v) => v.toFixed(2)}
          referenceLines={[
            { value: boostTargetBar, color: 'var(--pc-status-warn)', label: 'Target' },
            { value: overboostFrom, color: 'var(--pc-status-danger)', label: 'Overboost' },
          ]}
        />
        <TrendGraph
          label="Lambda / AFR Trend"
          value={lambda}
          unit="λ"
          min={0.7}
          max={1.2}
          color="var(--pc-emerald-bright)"
          formatValue={(v) => v.toFixed(2)}
          referenceLines={[{ value: 1.0, color: 'var(--pc-panel-border-strong)', label: 'Stoich' }]}
        />
      </div>
    </div>
  );
}
