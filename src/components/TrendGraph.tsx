import { useEffect, useState } from 'react';

export interface TrendReferenceLine {
  value: number;
  /** CSS color for the dashed reference line and its line-key (never the label text itself). */
  color: string;
  label: string;
}

interface TrendGraphProps {
  label: string;
  value: number;
  unit?: string;
  min: number;
  max: number;
  /** Single hue for the line + its 10%-opacity area wash. One series = one color, no legend needed. */
  color: string;
  /** How many recent samples to keep. At a 100ms tick this is roughly windowSize/10 seconds. */
  windowSize?: number;
  formatValue?: (value: number) => string;
  referenceLines?: TrendReferenceLine[];
}

const VIEW_W = 320;
const VIEW_H = 100;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Small live-updating trend sparkline for a single telemetry channel.
 * Keeps a fixed-length rolling window internally (never grows unbounded) and
 * renders a single <path> + optional reference lines — a handful of SVG
 * nodes re-rendered at the provider's tick rate, well within performance
 * budget even continuously live.
 */
export function TrendGraph({
  label,
  value,
  unit,
  min,
  max,
  color,
  windowSize = 150,
  formatValue,
  referenceLines = [],
}: TrendGraphProps) {
  const [history, setHistory] = useState<number[]>(() => Array(windowSize).fill(value));

  useEffect(() => {
    setHistory((prev) => {
      const next = prev.length >= windowSize ? prev.slice(prev.length - windowSize + 1) : prev.slice();
      next.push(value);
      return next;
    });
  }, [value, windowSize]);

  const toY = (v: number) => VIEW_H - clamp((v - min) / (max - min), 0, 1) * VIEW_H;
  const toX = (i: number) => (i / (history.length - 1)) * VIEW_W;

  const linePoints = history.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`);
  const linePath = `M${linePoints.join('L')}`;
  const areaPath = `${linePath}L${VIEW_W},${VIEW_H}L0,${VIEW_H}Z`;

  const lastY = toY(history[history.length - 1]);
  const display = formatValue ? formatValue(value) : value.toFixed(1);

  return (
    <div className="pc-panel flex h-full min-h-0 flex-col gap-1 px-3 py-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.15em] text-pc-text-muted">{label}</span>
        <span className="flex items-baseline gap-1">
          <span className="text-lg font-semibold tabular-nums text-pc-text-primary">{display}</span>
          {unit && <span className="text-[11px] text-pc-text-secondary">{unit}</span>}
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none">
          {referenceLines.map((ref) => {
            const y = toY(ref.value);
            return (
              <g key={ref.label}>
                <line
                  x1={0}
                  y1={y}
                  x2={VIEW_W}
                  y2={y}
                  stroke={ref.color}
                  strokeWidth={1}
                  strokeDasharray="4 3"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
          <path d={areaPath} fill={color} opacity={0.1} stroke="none" />
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={VIEW_W} cy={lastY} r={4} fill={color} stroke="var(--pc-panel)" strokeWidth={2} />
        </svg>
      </div>
      {referenceLines.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
          {referenceLines.map((ref) => (
            <span key={ref.label} className="flex items-center gap-1 text-[10px] text-pc-text-muted">
              <span className="h-[2px] w-3 flex-shrink-0" style={{ background: ref.color }} />
              {ref.label} {formatValue ? formatValue(ref.value) : ref.value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
