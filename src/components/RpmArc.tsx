import { Gauge } from './Gauge';

interface RpmArcProps {
  rpm: number;
  rpmLimit: number;
  size?: number;
  /** Fraction of rpmLimit at which the arc turns danger-red. This project's standard redline margin is 92% of the active engine map's limit. */
  dangerFraction?: number;
}

/**
 * RPM-specific `Gauge` — centralizes the redline-margin constant that used
 * to be computed inline wherever a big RPM arc appeared, so any future
 * screen that wants one doesn't have to re-derive `dangerFrom` itself.
 */
export function RpmArc({ rpm, rpmLimit, size = 250, dangerFraction = 0.92 }: RpmArcProps) {
  return <Gauge label="RPM" value={rpm} min={0} max={rpmLimit} dangerFrom={Math.round(rpmLimit * dangerFraction)} size={size} />;
}
