import type { TileStatus } from '../telemetry/warningRules';

interface MetricRowProps {
  label: string;
  value: string | number;
  unit?: string;
  status?: TileStatus;
}

const STATUS_COLOR: Record<TileStatus, string> = {
  ok: 'var(--pc-text-primary)',
  warn: 'var(--pc-status-warn)',
  danger: 'var(--pc-status-danger)',
};

/** One label/value line inside a `SectionCard` — the compact diagnostic-list row. */
export function MetricRow({ label, value, unit, status = 'ok' }: MetricRowProps) {
  return (
    <div className="flex items-center justify-between py-1.5 first:pt-0.5 last:pb-0.5">
      <span className="text-[13px] text-pc-text-secondary">{label}</span>
      <span className="flex items-baseline gap-1">
        <span className="text-base font-semibold tabular-nums" style={{ color: STATUS_COLOR[status] }}>
          {value}
        </span>
        {unit && <span className="text-[11px] text-pc-text-muted">{unit}</span>}
      </span>
    </div>
  );
}
