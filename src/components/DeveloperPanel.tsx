import { useLocation } from 'react-router-dom';
import { useTelemetry } from '../telemetry/TelemetryContext';
import { useLighting } from '../lighting/LightingContext';
import { useMedia } from '../media/MediaContext';
import { useSettings } from '../config/SettingsContext';

/**
 * Read-only debug overlay toggled from Settings -> Developer Panel. Purely
 * observational — it never mutates any provider or setting, and
 * `pointer-events-none` keeps it from ever intercepting a real touch/click.
 */
export function DeveloperPanel() {
  const location = useLocation();
  const telemetry = useTelemetry();
  const { state: lighting } = useLighting();
  const { state: media } = useMedia();
  const { settings } = useSettings();

  const rows: [string, string][] = [
    ['route', location.pathname],
    ['telemetry.rpm', telemetry ? String(telemetry.rpm) : '—'],
    ['telemetry.speed', telemetry ? `${telemetry.speed} km/h` : '—'],
    ['telemetry.gear', telemetry ? String(telemetry.gear) : '—'],
    ['telemetry.warningLevel', telemetry ? telemetry.warningLevel : '—'],
    ['lighting.mode', lighting.mode],
    ['media.source', media.source],
    ['settings.telemetrySource', settings.telemetrySource],
    ['settings.themeIntensity', settings.themeIntensity],
    ['settings.displayProfile', settings.displayProfile],
  ];

  return (
    <div className="pointer-events-none fixed bottom-[84px] right-3 z-50 w-64 rounded-lg border border-pc-panel-border-strong bg-black/80 p-2 font-mono text-[10px] backdrop-blur-sm">
      <div className="mb-1 text-[9px] font-bold uppercase tracking-widest text-pc-status-warn">Developer Panel</div>
      {rows.map(([key, value]) => (
        <div key={key} className="flex items-center justify-between gap-2">
          <span className="text-pc-text-muted">{key}</span>
          <span className="truncate text-pc-text-primary">{value}</span>
        </div>
      ))}
    </div>
  );
}
