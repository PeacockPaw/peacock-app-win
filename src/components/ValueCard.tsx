type ValueStatus = 'ok' | 'warn' | 'danger';

interface ValueCardProps {
  label: string;
  value: string | number;
  unit?: string;
  status?: ValueStatus;
  /** Larger type for hero cards (e.g. Home screen's 4 primary cards) vs. dense grids. */
  large?: boolean;
}

const STATUS_COLOR: Record<ValueStatus, string> = {
  ok: 'var(--pc-text-primary)',
  warn: 'var(--pc-status-warn)',
  danger: 'var(--pc-status-danger)',
};

/** Compact card for a single telemetry value, used in dense screen grids. */
export function ValueCard({ label, value, unit, status = 'ok', large = false }: ValueCardProps) {
  return (
    <div className={['pc-panel flex flex-col justify-between gap-1.5', large ? 'px-5 py-4' : 'px-4 py-3'].join(' ')}>
      <span
        className={[
          'font-medium uppercase tracking-[0.15em] text-pc-text-muted',
          large ? 'text-[length:var(--pc-text-xs)]' : 'text-[length:var(--pc-text-2xs)]',
        ].join(' ')}
      >
        {label}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span
          className={['font-semibold tabular-nums', large ? 'text-[length:var(--pc-text-3xl)]' : 'text-[length:var(--pc-text-2xl)]'].join(' ')}
          style={{ color: STATUS_COLOR[status] }}
        >
          {value}
        </span>
        {unit && (
          <span className={large ? 'text-[length:var(--pc-text-sm)] text-pc-text-secondary' : 'text-[length:var(--pc-text-xs)] text-pc-text-secondary'}>
            {unit}
          </span>
        )}
      </span>
    </div>
  );
}
