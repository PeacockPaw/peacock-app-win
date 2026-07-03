import { useId } from 'react';

interface GaugeProps {
  value: number;
  min: number;
  max: number;
  label: string;
  unit?: string;
  size?: number;
  /** Value at which the gauge should start showing red (e.g. redline RPM). */
  dangerFrom?: number;
  /** Formats the big central number. Defaults to Math.round. */
  formatValue?: (value: number) => string;
}

const ARC_DEGREES = 270;
const GAP_DEGREES = 360 - ARC_DEGREES;
const ROTATION = 90 + GAP_DEGREES / 2;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * A 270-degree automotive-style arc gauge with a peacock gradient sweep
 * that turns red past `dangerFrom`.
 */
export function Gauge({ value, min, max, label, unit, size = 220, dangerFrom, formatValue }: GaugeProps) {
  const gradientId = useId();
  const strokeWidth = size * 0.07;
  const radius = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const trackLength = circumference * (ARC_DEGREES / 360);

  const fraction = clamp((value - min) / (max - min), 0, 1);
  const valueLength = trackLength * fraction;

  const isDanger = dangerFrom !== undefined && value >= dangerFrom;
  const center = size / 2;
  const display = formatValue ? formatValue(value) : Math.round(value).toString();

  // Gradient vector follows the arc's actual sweep (from its start point at
  // local angle 0 to its end point at local angle ARC_DEGREES, before the
  // group rotation is applied) so low values render emerald and only the
  // high end of the sweep renders red — a plain horizontal gradient would
  // point the wrong way once the arc is rotated into place.
  const arcEndRad = (ARC_DEGREES * Math.PI) / 180;
  const gradX1 = center + radius;
  const gradY1 = center;
  const gradX2 = center + radius * Math.cos(arcEndRad);
  const gradY2 = center + radius * Math.sin(arcEndRad);

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={gradX1} y1={gradY1} x2={gradX2} y2={gradY2}>
            <stop offset="0%" stopColor="var(--pc-emerald-bright)" />
            <stop offset="45%" stopColor="var(--pc-blue-bright)" />
            <stop offset="75%" stopColor="var(--pc-turquoise-bright)" />
            <stop offset="100%" stopColor="var(--pc-red-400)" />
          </linearGradient>
        </defs>
        <g transform={`rotate(${ROTATION} ${center} ${center})`}>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--pc-panel-border)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${trackLength} ${circumference}`}
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={isDanger ? 'var(--pc-red-400)' : `url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${valueLength} ${circumference}`}
            style={{ transition: 'stroke-dasharray 180ms ease-out' }}
          />
        </g>
        <text
          x={center}
          y={center - size * 0.02}
          textAnchor="middle"
          fontSize={size * 0.2}
          fontWeight={600}
          fill="var(--pc-text-primary)"
        >
          {display}
        </text>
        {unit && (
          <text x={center} y={center + size * 0.14} textAnchor="middle" fontSize={size * 0.07} fill="var(--pc-text-muted)">
            {unit}
          </text>
        )}
      </svg>
      <span className="-mt-2 text-xs font-medium uppercase tracking-[0.2em] text-pc-text-secondary">{label}</span>
    </div>
  );
}
