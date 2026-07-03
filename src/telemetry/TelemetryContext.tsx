import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { TelemetrySnapshot } from './telemetry.types';
import type { TelemetryProvider } from './TelemetryProvider';
import { MockTelemetryProvider } from './providers/mockTelemetryProvider';
import { useSettings } from '../config/SettingsContext';

const TelemetryProviderContext = createContext<TelemetryProvider | null>(null);

interface TelemetryProviderRootProps {
  provider?: TelemetryProvider;
  children: ReactNode;
}

/**
 * Wires a TelemetryProvider (mock today, CAN/EMU later) into the React tree.
 * Screens should use `useTelemetry()` rather than importing a provider directly.
 */
export function TelemetryProviderRoot({ provider, children }: TelemetryProviderRootProps) {
  const instance = useMemo(() => provider ?? new MockTelemetryProvider(), [provider]);
  const { settings } = useSettings();

  useEffect(() => {
    instance.start();
    return () => instance.stop();
  }, [instance]);

  useEffect(() => {
    instance.setDemoWarningsEnabled?.(settings.demoWarningsEnabled);
  }, [instance, settings.demoWarningsEnabled]);

  return <TelemetryProviderContext.Provider value={instance}>{children}</TelemetryProviderContext.Provider>;
}

/** Subscribes to live telemetry snapshots. Returns null until the first snapshot arrives. */
export function useTelemetry(): TelemetrySnapshot | null {
  const provider = useContext(TelemetryProviderContext);
  const [snapshot, setSnapshot] = useState<TelemetrySnapshot | null>(provider?.getSnapshot() ?? null);

  useEffect(() => {
    if (!provider) return;
    return provider.subscribe(setSnapshot);
  }, [provider]);

  if (!provider) {
    throw new Error('useTelemetry() must be used within a <TelemetryProviderRoot>');
  }

  return snapshot;
}
