import type { LucideIcon } from 'lucide-react';

export type PillTone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral';

interface StatusPillProps {
  label: string;
  /** Semantic color. Ignored if `color` is given. */
  tone?: PillTone;
  /** Raw CSS color, for states that don't fit the ok/warn/danger/info/neutral set (e.g. a boost-ladder's "vacuum" blue). */
  color?: string;
  icon?: LucideIcon;
  /** Small solid dot instead of/alongside the icon — used for "live"/pulsing indicators. */
  dot?: boolean;
  /** Pulses the dot via the shared glow animation (respects theme-intensity motion scale). */
  pulse?: boolean;
  /** Dashed border — reserved for demo/simulated states, so they read differently from real ones at a glance. */
  dashed?: boolean;
  /** Renders dim/muted regardless of tone/color — for a state-ladder where only one item is "current" (see TurboStatusIndicator). */
  active?: boolean;
  /** Small inline sub-badge, e.g. "DEMO" or "SOON". */
  badge?: string;
}

const TONE_COLOR: Record<PillTone, string> = {
  ok: 'var(--pc-status-ok)',
  warn: 'var(--pc-status-warn)',
  danger: 'var(--pc-status-danger)',
  info: 'var(--pc-status-info)',
  neutral: 'var(--pc-status-neutral)',
};

/**
 * One badge/chip component for every "state at a glance" indicator in the
 * app — Demo Mode, Live, ESP32 connection, audio-backend disclaimers, CEL,
 * per-item state ladders. Replaces the ~8 near-identical hand-rolled
 * `rounded-full border px-3 py-1 text-[11px] uppercase` badges that were
 * scattered one-per-screen before this design system pass.
 */
export function StatusPill({ label, tone = 'neutral', color, icon: Icon, dot, pulse, dashed, active = true, badge }: StatusPillProps) {
  const resolvedColor = color ?? TONE_COLOR[tone];
  const displayColor = active ? resolvedColor : 'var(--pc-text-muted)';
  const borderColor = active ? resolvedColor : 'var(--pc-panel-border)';

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[length:var(--pc-text-xs)] font-semibold uppercase tracking-wider transition-colors duration-[var(--pc-duration-base)]"
      style={{
        borderColor,
        color: displayColor,
        borderStyle: dashed ? 'dashed' : 'solid',
        opacity: active ? 1 : 0.55,
      }}
    >
      {dot && (
        <span
          className={['h-1.5 w-1.5 flex-shrink-0 rounded-full', pulse && active ? 'pc-anim-glow' : ''].join(' ')}
          style={{ background: active ? resolvedColor : 'var(--pc-panel-border-strong)' }}
        />
      )}
      {Icon && <Icon size={12} />}
      {label}
      {badge && (
        <span
          className="rounded-full px-1.5 py-0.5 text-[length:var(--pc-text-2xs)] font-bold tracking-wider"
          style={{ background: 'var(--pc-status-warn-soft)', color: 'var(--pc-status-warn)' }}
        >
          {badge}
        </span>
      )}
    </span>
  );
}
