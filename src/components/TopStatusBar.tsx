import { AlertOctagon, Radio } from 'lucide-react';
import type { ErrorCode, WarningLevel } from '../telemetry/telemetry.types';
import { WarningBanner } from './WarningBanner';
import { StatusPill } from './StatusPill';
import { Clock } from './Clock';

interface TopStatusBarProps {
  warningLevel: WarningLevel;
  errors: ErrorCode[];
  celActive: boolean;
  engineMapName: string;
  transmissionMode: string;
  /** True when telemetry is coming from the mock provider, not real hardware. */
  isDemoMode: boolean;
}

const LEVEL_BORDER: Record<WarningLevel, string> = {
  normal: 'var(--pc-panel-border)',
  caution: 'var(--pc-status-warn)',
  warning: 'var(--pc-status-warn)',
  critical: 'var(--pc-status-danger)',
};

/**
 * Top status strip: connection/demo-mode state, active warnings, CEL, engine
 * map + transmission mode, and a live clock. Its border subtly tints and (at
 * critical severity) pulses with `warningLevel` — the one place the global
 * warning state is allowed to visibly color the chrome, per the "warning
 * state should subtly change the UI" requirement without being alarming.
 */
export function TopStatusBar({
  warningLevel,
  errors,
  celActive,
  engineMapName,
  transmissionMode,
  isDemoMode,
}: TopStatusBarProps) {
  return (
    <div
      className={[
        'pc-panel flex items-center justify-between rounded-2xl px-4 py-2.5 transition-colors duration-[var(--pc-duration-slow)]',
        warningLevel === 'critical' ? 'pc-strip-critical' : '',
      ].join(' ')}
      style={{ borderColor: LEVEL_BORDER[warningLevel] }}
    >
      <div className="flex flex-wrap items-center gap-3">
        {isDemoMode ? (
          <StatusPill label="Demo Mode" tone="info" dot pulse />
        ) : (
          <StatusPill label="Live" tone="ok" icon={Radio} />
        )}
        <WarningBanner warningLevel={warningLevel} errors={errors} />
      </div>
      <div className="flex items-center gap-4 text-[length:var(--pc-text-sm)] text-pc-text-secondary">
        <span
          className="flex items-center gap-1.5 font-medium"
          style={{ color: celActive ? 'var(--pc-status-danger)' : 'var(--pc-text-muted)' }}
          title="Check Engine Light"
        >
          <AlertOctagon size={16} />
          CEL
        </span>
        <span>
          Map: <span className="font-semibold text-pc-text-primary">{engineMapName}</span>
        </span>
        <span>
          Mode: <span className="font-semibold text-pc-text-primary">{transmissionMode}</span>
        </span>
        <Clock />
      </div>
    </div>
  );
}
