import { useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useSettings } from '../config/SettingsContext';
import type { DisplayProfileId, TelemetrySourceId, ThemeIntensity } from '../config/settings';
import { SectionCard } from '../components/SectionCard';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { SliderRow } from '../components/SliderRow';
import { ModeSelector, type ModeSelectorOption } from '../components/ModeSelector';
import { StatusPill } from '../components/StatusPill';
import { WifiCard } from '../components/WifiCard';
import { BluetoothCard } from '../components/BluetoothCard';

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <div className="text-[13px] text-pc-text-secondary">{label}</div>
        <div className="truncate text-[11px] text-pc-text-muted">{description}</div>
      </div>
      <ToggleSwitch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

const THEME_INTENSITY_OPTIONS: ModeSelectorOption<ThemeIntensity>[] = [
  { id: 'oem-subtle', label: 'OEM Subtle' },
  { id: 'sport', label: 'Sport' },
  { id: 'show', label: 'Show Mode' },
];

const TELEMETRY_SOURCE_OPTIONS: ModeSelectorOption<TelemetrySourceId>[] = [
  { id: 'mock', label: 'Mock Telemetry' },
  { id: 'can-emu-black', label: 'EMU Black CAN', disabled: true, badge: 'SOON' },
  { id: 'obd', label: 'OBD', disabled: true, badge: 'SOON' },
];

const DISPLAY_PROFILE_OPTIONS: ModeSelectorOption<DisplayProfileId>[] = [
  { id: '1024x600', label: '1024 × 600' },
  { id: '1280x720', label: '1280 × 720' },
  { id: '1920x720', label: '1920 × 720' },
];

export function SettingsScreen() {
  const { settings, updateSettings } = useSettings();
  const navigate = useNavigate();

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">Settings</h1>
        {settings.telemetrySource === 'mock' && <StatusPill label="Mock / Demo Data Active" tone="info" dot pulse />}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <SectionCard title="Theme Intensity">
          <div className="py-1">
            <ModeSelector
              options={THEME_INTENSITY_OPTIONS}
              value={settings.themeIntensity}
              onChange={(themeIntensity) => updateSettings({ themeIntensity })}
              variant="pill"
            />
          </div>
        </SectionCard>

        <SectionCard title="Startup Animation">
          <ToggleRow
            label="Enabled"
            description="Plays the peacock-sweep boot animation"
            checked={settings.startupAnimationEnabled}
            onChange={(startupAnimationEnabled) => updateSettings({ startupAnimationEnabled })}
          />
          <div className="flex items-center justify-between gap-3 py-1.5">
            <div className="text-[13px] text-pc-text-secondary">Preview it now</div>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 rounded-full border border-pc-panel-border px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-pc-text-secondary transition-colors hover:border-pc-turquoise-bright hover:text-pc-turquoise-bright"
            >
              <RotateCcw size={12} />
              Replay Startup
            </button>
          </div>
        </SectionCard>

        <SectionCard title="Data &amp; Units">
          <div className="flex items-center justify-between py-1.5">
            <span className="text-[13px] text-pc-text-secondary">Units</span>
            <span className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-pc-text-primary">Metric (km/h, °C)</span>
              <span className="rounded-full border border-pc-panel-border px-2.5 py-0.5 text-[10px] text-pc-text-muted">
                Imperial later
              </span>
            </span>
          </div>
          <div className="flex flex-col gap-1.5 py-1.5">
            <span className="text-[13px] text-pc-text-secondary">Telemetry Source</span>
            <ModeSelector
              options={TELEMETRY_SOURCE_OPTIONS}
              value={settings.telemetrySource}
              onChange={(telemetrySource) => updateSettings({ telemetrySource })}
              variant="pill"
            />
            <span className="text-[11px] text-pc-text-muted">
              CAN/EMU Black and OBD are future hardware adapters — not implemented yet.
            </span>
          </div>
        </SectionCard>

        <SectionCard title="Display">
          <div className="flex flex-col gap-1.5 py-1.5">
            <span className="text-[13px] text-pc-text-secondary">Profile</span>
            <ModeSelector
              options={DISPLAY_PROFILE_OPTIONS}
              value={settings.displayProfile}
              onChange={(displayProfile) => updateSettings({ displayProfile })}
              variant="pill"
            />
            <span className="text-[11px] text-pc-text-muted">Reserved for future kiosk window sizing.</span>
          </div>
          <div className="py-1.5">
            <SliderRow
              label="Brightness (Placeholder)"
              value={settings.brightnessPercent}
              min={5}
              max={100}
              unit="%"
              onChange={(brightnessPercent) => updateSettings({ brightnessPercent })}
            />
            <span className="text-[11px] text-pc-text-muted">No display hardware/backlight control connected yet.</span>
          </div>
        </SectionCard>

        <SectionCard title="Demo &amp; Developer Tools">
          <ToggleRow
            label="Periodic Demo Warning"
            description="Occasionally shows a fake warning to prove the alert system works"
            checked={settings.demoWarningsEnabled}
            onChange={(demoWarningsEnabled) => updateSettings({ demoWarningsEnabled })}
          />
          <ToggleRow
            label="Developer Panel"
            description="Shows a small debug overlay with live app state"
            checked={settings.developerPanelEnabled}
            onChange={(developerPanelEnabled) => updateSettings({ developerPanelEnabled })}
          />
        </SectionCard>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <SectionCard title="WiFi">
          <WifiCard />
        </SectionCard>

        <SectionCard title="Bluetooth">
          <BluetoothCard />
        </SectionCard>
      </div>
    </div>
  );
}
