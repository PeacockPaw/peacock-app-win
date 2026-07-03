import { useEffect, useState } from 'react';
import { Cloud, Flag, Hand, Minus, Plus, Zap } from 'lucide-react';
import { useTelemetry } from '../telemetry/TelemetryContext';
import { useSettings } from '../config/SettingsContext';
import type { Gear } from '../telemetry/telemetry.types';
import { LargeGearIndicator } from '../components/LargeGearIndicator';
import { SectionCard } from '../components/SectionCard';
import { MetricRow } from '../components/MetricRow';
import { ModeSelector, type ModeSelectorOption } from '../components/ModeSelector';
import { StatusPill } from '../components/StatusPill';

/**
 * Demo-only drive mode set for this screen's mode buttons. Deliberately NOT
 * the same as `TelemetrySnapshot.transmissionMode` — selecting one of these
 * only updates this screen's local state (see `demoMode` below) and never
 * touches the central telemetry model or any real hardware. A future real
 * transmission provider will define its own authoritative mode set; this is
 * just UI/interaction scaffolding until then.
 */
type DemoTransmissionMode = 'Comfort' | 'Sport' | 'Manual' | 'Track';

const DEMO_MODES: ModeSelectorOption<DemoTransmissionMode>[] = [
  { id: 'Comfort', label: 'Comfort', icon: Cloud },
  { id: 'Sport', label: 'Sport', icon: Zap },
  { id: 'Manual', label: 'Manual', icon: Hand },
  { id: 'Track', label: 'Track', icon: Flag },
];

/**
 * Placeholder ZF 8HP70 status until a real transmission provider exists.
 * Fixed demo values, not simulated — this screen is about layout and
 * interaction today, not data realism. When a real provider ships (mirroring
 * `TelemetryProvider`'s shape), these constants are what it should replace.
 */
const PLACEHOLDER_STATUS = {
  torqueReductionPercent: 0,
  oilTempC: 82,
  lockupEngaged: true,
  shiftStatus: 'Idle',
};

function clampGear(value: number): Gear {
  return Math.max(1, Math.min(8, value)) as Gear;
}

export function TransmissionScreen() {
  const telemetry = useTelemetry();
  const { settings } = useSettings();
  // Local-only demo state: picking a mode here never touches the central
  // telemetry model or any real hardware.
  const [demoMode, setDemoMode] = useState<DemoTransmissionMode>('Sport');
  const [requestedGear, setRequestedGear] = useState<Gear>(1);
  const currentGear = telemetry?.gear;

  useEffect(() => {
    if (currentGear !== undefined && demoMode !== 'Manual') setRequestedGear(currentGear);
  }, [currentGear, demoMode]);

  if (!telemetry) {
    return (
      <div className="flex h-full w-full items-center justify-center text-pc-text-muted">Connecting to telemetry…</div>
    );
  }

  const canLabel = settings.telemetrySource === 'mock' ? 'Simulated' : 'Connected';
  const manualControlsEnabled = demoMode === 'Manual';

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">Transmission</h1>
        <StatusPill label="Demo only — no gearbox output" tone="warn" dashed />
      </div>

      <div className="flex flex-1 items-center justify-center gap-10">
        <LargeGearIndicator gear={telemetry.gear} label="Current Gear" size={170} />

        <div className="flex flex-col items-center gap-2">
          <LargeGearIndicator gear={requestedGear} label="Requested Gear" size={130} muted />
          {manualControlsEnabled && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setRequestedGear((g) => clampGear((typeof g === 'number' ? g : 1) - 1))}
                className="pc-panel flex h-7 w-7 items-center justify-center rounded-full text-pc-text-secondary transition-colors hover:text-pc-text-primary"
                aria-label="Decrease requested gear (demo only)"
              >
                <Minus size={14} />
              </button>
              <button
                onClick={() => setRequestedGear((g) => clampGear((typeof g === 'number' ? g : 1) + 1))}
                className="pc-panel flex h-7 w-7 items-center justify-center rounded-full text-pc-text-secondary transition-colors hover:text-pc-text-primary"
                aria-label="Increase requested gear (demo only)"
              >
                <Plus size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-shrink-0 justify-center">
        <div className="w-full max-w-md">
          <ModeSelector
            options={DEMO_MODES}
            value={demoMode}
            onChange={setDemoMode}
            accent="var(--pc-red-400)"
            glow="var(--pc-red-glow)"
            columns={4}
          />
        </div>
      </div>

      <div className="grid h-[110px] flex-shrink-0 grid-cols-3 gap-3">
        <SectionCard title="Torque & Thermal">
          <MetricRow label="Torque Reduction" value={PLACEHOLDER_STATUS.torqueReductionPercent} unit="%" />
          <MetricRow label="Oil Temperature" value={PLACEHOLDER_STATUS.oilTempC} unit="°C" />
        </SectionCard>
        <SectionCard title="Clutch & Shift">
          <MetricRow label="Lockup" value={PLACEHOLDER_STATUS.lockupEngaged ? 'Engaged' : 'Open'} />
          <MetricRow label="Shift Status" value={PLACEHOLDER_STATUS.shiftStatus} />
        </SectionCard>
        <SectionCard title="Connectivity">
          <MetricRow label="CAN Connection" value={canLabel} />
        </SectionCard>
      </div>
    </div>
  );
}
