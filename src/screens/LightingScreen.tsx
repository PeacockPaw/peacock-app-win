import { WifiOff } from 'lucide-react';
import { useLighting } from '../lighting/LightingContext';
import { ACCENT_COLORS, LIGHTING_MODES, LIGHTING_ZONES } from '../lighting/lighting.types';
import { PeacockEyeMap } from '../components/PeacockEyeMap';
import { SectionCard } from '../components/SectionCard';
import { ZoneToggleRow } from '../components/ZoneToggleRow';
import { SliderRow } from '../components/SliderRow';
import { ModeSelector } from '../components/ModeSelector';
import { StatusPill } from '../components/StatusPill';

export function LightingScreen() {
  const { state, setMode, setBrightness, setSpeed, setColorTemp, setAccentColor, setZoneEnabled } = useLighting();

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">
          Lighting — Peacock Roof
        </h1>
        <StatusPill
          label={`ESP32: ${state.connected ? 'Connected' : 'Not Connected (Mock UI)'}`}
          tone="neutral"
          icon={WifiOff}
        />
      </div>

      <div className="flex min-h-0 flex-1 gap-3">
        <div className="flex w-[260px] flex-shrink-0 flex-col gap-2">
          <div className="pc-panel flex flex-shrink-0 items-center justify-center py-2">
            <PeacockEyeMap
              mode={state.mode}
              brightnessPercent={state.brightnessPercent}
              speedPercent={state.speedPercent}
              zoneEnabled={state.zoneEnabled}
              size={150}
            />
          </div>
          <SectionCard title="Zones">
            {LIGHTING_ZONES.map((zone) => (
              <ZoneToggleRow
                key={zone.id}
                zone={zone}
                enabled={state.zoneEnabled[zone.id] ?? true}
                onToggle={(enabled) => setZoneEnabled(zone.id, enabled)}
              />
            ))}
          </SectionCard>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <ModeSelector
            options={LIGHTING_MODES.map((m) => ({ id: m.id, label: m.name, title: m.description }))}
            value={state.mode}
            onChange={setMode}
            columns={3}
          />

          <SectionCard title="Controls">
            <SliderRow label="Brightness" value={state.brightnessPercent} min={0} max={100} unit="%" onChange={setBrightness} />
            <SliderRow label="Speed" value={state.speedPercent} min={0} max={100} unit="%" onChange={setSpeed} />
            <SliderRow
              label="Color Temperature"
              value={state.colorTempK}
              min={2700}
              max={6500}
              step={100}
              unit="K"
              onChange={setColorTemp}
            />
          </SectionCard>

          <SectionCard title="Accent Color">
            <div className="flex items-center gap-3 py-1.5">
              {ACCENT_COLORS.map((accent) => {
                const active = accent.id === state.accentColor;
                return (
                  <button
                    key={accent.id}
                    onClick={() => setAccentColor(accent.id)}
                    title={accent.name}
                    aria-label={accent.name}
                    className="h-8 w-8 rounded-full transition-shadow duration-200"
                    style={{
                      background: accent.color,
                      boxShadow: active ? `0 0 0 3px var(--pc-bg), 0 0 0 5px ${accent.color}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
