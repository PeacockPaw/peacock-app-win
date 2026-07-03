import { StatusPill } from './StatusPill';

export type TurboState = 'vacuum' | 'building' | 'target' | 'overboost';

const STATE_META: Record<TurboState, { label: string; color: string }> = {
  vacuum: { label: 'Vacuum', color: 'var(--pc-blue-bright)' },
  building: { label: 'Building', color: 'var(--pc-turquoise-bright)' },
  target: { label: 'On Target', color: 'var(--pc-emerald-bright)' },
  overboost: { label: 'Overboost', color: 'var(--pc-status-danger)' },
};

const STATE_ORDER: TurboState[] = ['vacuum', 'building', 'target', 'overboost'];

/**
 * Turbo load state ladder: vacuum/low load -> building boost -> on target ->
 * overboost. Only the active state lights up; the rest sit dim (`StatusPill`'s
 * `active` prop). Deliberately calm — a warning should be obvious without
 * being an alarm klaxon, so only `overboost` pulses.
 */
export function TurboStatusIndicator({ state }: { state: TurboState }) {
  return (
    <div className="flex items-center gap-1.5">
      {STATE_ORDER.map((key) => {
        const active = key === state;
        const meta = STATE_META[key];
        return (
          <div key={key} className={active && key === 'overboost' ? 'pc-strip-critical rounded-full' : undefined}>
            <StatusPill label={meta.label} color={meta.color} active={active} dot />
          </div>
        );
      })}
    </div>
  );
}
