import type { ReactNode } from 'react';

interface GaugeCardProps {
  children: ReactNode;
  /** 'card' = bordered pc-panel container, for gauges sitting among other cards. 'hero' = bare/floating, for a central instrument-cluster row where borders would compete with the gauges themselves. */
  variant?: 'card' | 'hero';
  /** Optional line below the gauge, e.g. a "Target 1.20 bar" readout. */
  caption?: ReactNode;
}

/**
 * Consistent wrapper for any gauge (Gauge/RpmArc/BoostGauge) plus an
 * optional caption line — replaces the two different hand-rolled wrapper
 * markups Performance (pc-panel + flex column) and Engine (bare gauge, no
 * wrapper at all) used to have.
 */
export function GaugeCard({ children, variant = 'card', caption }: GaugeCardProps) {
  if (variant === 'hero') {
    return (
      <div className="flex flex-col items-center gap-1">
        {children}
        {caption}
      </div>
    );
  }

  return (
    <div className="pc-panel flex flex-shrink-0 flex-col items-center justify-center gap-1 px-5 py-3">
      {children}
      {caption}
    </div>
  );
}
