import type { LightingZone } from '../lighting/lighting.types';
import { ToggleSwitch } from './ToggleSwitch';

interface ZoneToggleRowProps {
  zone: LightingZone;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

/** One row in the zone list: swatch + name, with a manual on/off override. */
export function ZoneToggleRow({ zone, enabled, onToggle }: ZoneToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5" title={zone.description}>
      <div className="flex min-w-0 items-center gap-2">
        <span
          className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
          style={{ background: zone.color, opacity: enabled ? 1 : 0.3 }}
        />
        <span className="truncate text-[13px] text-pc-text-secondary">
          Zone {zone.index}: {zone.name}
        </span>
      </div>
      <ToggleSwitch checked={enabled} onChange={onToggle} label={`Toggle ${zone.name}`} />
    </div>
  );
}
