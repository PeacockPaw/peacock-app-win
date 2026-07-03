import { Gauge } from './Gauge';
import { overboostThresholdBar } from '../telemetry/warningRules';

interface BoostGaugeProps {
  boostBar: number;
  boostTargetBar: number;
  size?: number;
  /** Shows a "Target X bar" caption below the gauge. Default true. */
  showTarget?: boolean;
}

/**
 * Boost-specific `Gauge` — centralizes the overboost-threshold calculation
 * (see `overboostThresholdBar` in `warningRules.ts`) that used to be
 * duplicated in both the Performance and Engine screens, and standardizes
 * the "Target X bar" caption that only Performance used to show.
 */
export function BoostGauge({ boostBar, boostTargetBar, size = 150, showTarget = true }: BoostGaugeProps) {
  const overboostFrom = overboostThresholdBar(boostTargetBar);

  return (
    <div className="flex flex-col items-center gap-1">
      <Gauge
        label="Boost"
        value={boostBar}
        min={0}
        max={2}
        unit="bar"
        size={size}
        dangerFrom={overboostFrom}
        formatValue={(v) => v.toFixed(2)}
      />
      {showTarget && (
        <span className="text-[length:var(--pc-text-xs)] text-pc-text-muted">
          Target <span className="font-semibold text-pc-text-primary">{boostTargetBar.toFixed(1)} bar</span>
        </span>
      )}
    </div>
  );
}
