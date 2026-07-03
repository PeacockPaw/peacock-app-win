import { AlertTriangle, FlaskConical, ShieldCheck } from 'lucide-react';
import type { ErrorCode, WarningLevel } from '../telemetry/telemetry.types';
import { ERROR_LABELS } from '../telemetry/warningRules';

/** Color for a real (non-demo) error, based on overall severity. */
const LEVEL_COLOR: Record<WarningLevel, string> = {
  normal: 'var(--pc-status-ok)',
  caution: 'var(--pc-status-warn)',
  warning: 'var(--pc-status-warn)',
  critical: 'var(--pc-status-danger)',
};

interface WarningBannerProps {
  warningLevel: WarningLevel;
  errors: ErrorCode[];
}

/**
 * Row of active warnings, or a calm "all systems normal" state.
 * `DEMO_MOCK_WARNING` is always rendered distinctly (flask icon, "DEMO" tag)
 * so it can never be mistaken for a real fault — it only exists to prove the
 * warning UI works without real hardware.
 */
export function WarningBanner({ warningLevel, errors }: WarningBannerProps) {
  if (errors.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-pc-panel-border bg-pc-panel px-4 py-2 text-[length:var(--pc-text-sm)] text-pc-text-secondary">
        <ShieldCheck size={16} color="var(--pc-status-ok)" />
        All systems normal
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {errors.map((error) => {
        const isDemo = error === 'DEMO_MOCK_WARNING';
        return (
          <div
            key={error}
            className="flex items-center gap-2 rounded-full border px-4 py-2 text-[length:var(--pc-text-sm)] font-medium"
            style={{
              borderColor: isDemo ? 'var(--pc-status-warn)' : LEVEL_COLOR[warningLevel],
              color: isDemo ? 'var(--pc-status-warn)' : LEVEL_COLOR[warningLevel],
              borderStyle: isDemo ? 'dashed' : 'solid',
            }}
          >
            {isDemo ? <FlaskConical size={16} /> : <AlertTriangle size={16} />}
            {ERROR_LABELS[error]}
            {isDemo && (
              <span className="rounded-full bg-pc-status-warn/20 px-2 py-0.5 text-[length:var(--pc-text-2xs)] font-bold tracking-wider">
                DEMO
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
