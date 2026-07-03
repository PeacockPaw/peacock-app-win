import { useEffect, useRef, useState } from 'react';
import type { Gear } from '../telemetry/telemetry.types';

const SHIFT_FLASH_MS = 260;

interface LargeGearIndicatorProps {
  gear: Gear;
  label: string;
  size?: number;
  /** Dims the ring/flash accent — for placeholder or non-authoritative readouts (e.g. a requested-gear mock). */
  muted?: boolean;
}

/**
 * Large circular gear readout with a brief scale/glow flash on shift — the
 * project's one "premium HMI" gear display, reused wherever a gear needs to
 * be shown large (Home's cockpit cluster, the Transmission screen's hero row).
 */
export function LargeGearIndicator({ gear, label, size = 120, muted = false }: LargeGearIndicatorProps) {
  const [flash, setFlash] = useState(false);
  const prevGear = useRef(gear);

  useEffect(() => {
    if (prevGear.current === gear) return;
    prevGear.current = gear;
    setFlash(true);
    const id = setTimeout(() => setFlash(false), SHIFT_FLASH_MS);
    return () => clearTimeout(id);
  }, [gear]);

  const ringColor = muted ? 'var(--pc-panel-border-strong)' : 'var(--pc-red-700)';

  return (
    <div
      className="pc-panel relative flex flex-shrink-0 flex-col items-center justify-center rounded-full transition-transform duration-[var(--pc-duration-base)] ease-out"
      style={{
        width: size,
        height: size,
        transform: flash ? 'scale(1.06)' : 'scale(1)',
        boxShadow: flash && !muted ? '0 0 26px 4px var(--pc-red-glow), var(--pc-shadow-panel)' : undefined,
      }}
    >
      <div
        className="pointer-events-none absolute inset-1.5 rounded-full"
        style={{ border: `1px solid ${ringColor}`, opacity: 0.5 }}
      />
      <span className="font-bold tabular-nums text-pc-text-primary" style={{ fontSize: size * 0.33 }}>
        {gear}
      </span>
      <span className="uppercase tracking-[0.25em] text-pc-text-muted" style={{ fontSize: Math.max(9, size * 0.083) }}>
        {label}
      </span>
    </div>
  );
}
