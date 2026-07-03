import type { LucideIcon } from 'lucide-react';

export interface ModeSelectorOption<T extends string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  /** Small inline sub-badge, e.g. "SOON" for an unimplemented option. */
  badge?: string;
  /** Tooltip shown on hover. */
  title?: string;
}

interface ModeSelectorProps<T extends string> {
  options: ModeSelectorOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Border/text color for the active option. Default turquoise. */
  accent?: string;
  /** box-shadow glow color for the active option. Default turquoise glow. */
  glow?: string;
  /** 'tile' = larger boxed button with room for an icon (drive modes, lighting modes). 'pill' = compact rounded-full chip (EQ presets, settings options). */
  variant?: 'tile' | 'pill';
  /** Grid column count for 'tile' variant. Omit to flex-wrap instead of grid. */
  columns?: number;
}

/**
 * One selectable-option row/grid component for every "pick one of N modes"
 * control in the app — drive modes, lighting modes, EQ presets, and
 * Settings' option pills all used to hand-roll near-identical active/inactive
 * button styling per screen. `accent`/`glow` let each caller keep its own
 * brand color (e.g. red for drive modes, turquoise for lighting) without
 * duplicating the button markup itself.
 */
export function ModeSelector<T extends string>({
  options,
  value,
  onChange,
  accent = 'var(--pc-turquoise-bright)',
  glow = 'var(--pc-turquoise-glow)',
  variant = 'tile',
  columns,
}: ModeSelectorProps<T>) {
  const containerClass = columns && variant === 'tile' ? 'grid gap-2' : 'flex flex-wrap gap-2';

  return (
    <div className={containerClass} style={columns && variant === 'tile' ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
      {options.map((opt) => {
        const active = opt.id === value;
        const Icon = opt.icon;
        const color = active ? accent : 'var(--pc-text-muted)';

        if (variant === 'pill') {
          return (
            <button
              key={opt.id}
              disabled={opt.disabled}
              title={opt.title}
              onClick={() => onChange(opt.id)}
              className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[length:var(--pc-text-xs)] font-semibold uppercase tracking-wide transition-all duration-[var(--pc-duration-base)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{ borderColor: active ? accent : 'var(--pc-panel-border)', color }}
            >
              {Icon && <Icon size={14} />}
              {opt.label}
              {opt.badge && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[length:var(--pc-text-2xs)] font-bold tracking-wider"
                  style={{ background: 'var(--pc-status-warn-soft)', color: 'var(--pc-status-warn)' }}
                >
                  {opt.badge}
                </span>
              )}
            </button>
          );
        }

        return (
          <button
            key={opt.id}
            disabled={opt.disabled}
            title={opt.title}
            onClick={() => onChange(opt.id)}
            className="flex flex-col items-center gap-1.5 rounded-[var(--pc-radius-md)] border px-3 py-3 transition-all duration-[var(--pc-duration-base)] disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              borderColor: active ? accent : 'var(--pc-panel-border)',
              background: active ? 'var(--pc-panel-gloss)' : 'var(--pc-bg-elevated)',
              boxShadow: active ? `0 0 20px 2px ${glow}` : undefined,
            }}
          >
            {Icon && <Icon size={18} color={color} />}
            <span className="text-[length:var(--pc-text-xs)] font-semibold uppercase tracking-wider" style={{ color }}>
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
