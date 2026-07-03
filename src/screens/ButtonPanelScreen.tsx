import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Keyboard } from 'lucide-react';
import { useButtonInput } from '../buttons/ButtonContext';
import { BUTTON_ACTIONS, DEFAULT_BUTTON_MAP, type ButtonId } from '../buttons/buttons.types';
import { ENGINE_MAPS } from '../telemetry/telemetry.types';
import { SectionCard } from '../components/SectionCard';
import { MetricRow } from '../components/MetricRow';
import { StatusPill } from '../components/StatusPill';

/**
 * Purely local demo cycling for engine map / transmission mode — reuses the
 * real `ENGINE_MAPS` catalog for realistic names, but this state lives only
 * on this screen and is never read by or written to `TelemetrySnapshot`,
 * `TransmissionScreen`, or any provider. Pressing these buttons must never
 * look like it's touching a real ECU or gearbox.
 */
const DEMO_TRANSMISSION_MODES = ['Comfort', 'Sport', 'Manual', 'Track'] as const;

const FLASH_DURATION_MS = 260;

function actionLabel(actionId: string | null): string {
  if (!actionId) return 'Unmapped';
  return BUTTON_ACTIONS.find((action) => action.id === actionId)?.label ?? actionId;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

export function ButtonPanelScreen() {
  const { lastPress } = useButtonInput();
  const [flashButtonId, setFlashButtonId] = useState<ButtonId | null>(null);
  const [demoEngineMapIndex, setDemoEngineMapIndex] = useState(0);
  const [demoTransmissionIndex, setDemoTransmissionIndex] = useState(0);

  useEffect(() => {
    if (!lastPress) return;
    setFlashButtonId(lastPress.buttonId);
    const timer = setTimeout(() => setFlashButtonId(null), FLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [lastPress]);

  const prevPressRef = useRef<number | null>(null);
  useEffect(() => {
    if (!lastPress || lastPress.timestamp === prevPressRef.current) return;
    prevPressRef.current = lastPress.timestamp;
    if (lastPress.actionId === 'select-engine-map-demo') {
      setDemoEngineMapIndex((i) => (i + 1) % ENGINE_MAPS.length);
    } else if (lastPress.actionId === 'select-transmission-mode-demo') {
      setDemoTransmissionIndex((i) => (i + 1) % DEMO_TRANSMISSION_MODES.length);
    }
  }, [lastPress]);

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">
          Physical Buttons (Demo)
        </h1>
        <div className="flex items-center gap-2">
          <StatusPill label="Input Source: Keyboard (Dev)" tone="ok" icon={Keyboard} />
          <StatusPill label="No real ECU/gearbox output" tone="warn" icon={AlertTriangle} dashed />
        </div>
      </div>

      <div className="grid flex-1 grid-cols-3 gap-3">
        {DEFAULT_BUTTON_MAP.map((entry) => {
          const active = flashButtonId === entry.buttonId;
          return (
            <div
              key={entry.buttonId}
              className="pc-panel flex flex-col items-center justify-center gap-1.5 py-4 transition-all duration-200"
              style={{
                borderColor: active ? 'var(--pc-turquoise-bright)' : undefined,
                boxShadow: active ? '0 0 20px 2px rgba(23, 184, 196, 0.4)' : undefined,
                transform: active ? 'scale(1.03)' : 'scale(1)',
              }}
            >
              <span className="text-lg font-bold tracking-widest text-pc-text-primary">{entry.physicalLabel}</span>
              <span className="text-center text-[11px] text-pc-text-secondary">{actionLabel(entry.actionId)}</span>
              <span className="rounded-full border border-pc-panel-border px-2 py-0.5 text-[10px] text-pc-text-muted">
                Press {entry.devKey}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid h-[156px] flex-shrink-0 grid-cols-3 gap-3">
        <SectionCard title="Last Press">
          {lastPress ? (
            <>
              <MetricRow label="Button" value={lastPress.buttonId} />
              <MetricRow label="Action" value={actionLabel(lastPress.actionId)} />
              <MetricRow label="Time" value={formatTime(lastPress.timestamp)} />
            </>
          ) : (
            <p className="text-[13px] text-pc-text-muted">No button pressed yet — try keys 1-6.</p>
          )}
        </SectionCard>

        <SectionCard title="Engine Map (Demo)">
          <p className="text-2xl font-semibold text-pc-text-primary">{ENGINE_MAPS[demoEngineMapIndex].name}</p>
          <span className="text-[11px] text-pc-text-muted">Local display only — no real ECU map switching.</span>
        </SectionCard>

        <SectionCard title="Transmission Mode (Demo)">
          <p className="text-2xl font-semibold text-pc-text-primary">{DEMO_TRANSMISSION_MODES[demoTransmissionIndex]}</p>
          <span className="text-[11px] text-pc-text-muted">Local display only — no real gearbox control.</span>
        </SectionCard>
      </div>
    </div>
  );
}
