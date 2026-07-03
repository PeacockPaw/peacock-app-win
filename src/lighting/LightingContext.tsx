import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AccentColorId, LightingModeId, LightingState } from './lighting.types';
import { LIGHTING_ZONES } from './lighting.types';
import type { LightingProvider } from './LightingProvider';
import { MockLightingProvider } from './mockLightingProvider';

const LightingProviderContext = createContext<LightingProvider | null>(null);

interface LightingProviderRootProps {
  provider?: LightingProvider;
  children: ReactNode;
}

const FALLBACK_STATE: LightingState = {
  connected: false,
  mode: 'off',
  brightnessPercent: 0,
  speedPercent: 0,
  colorTempK: 4500,
  accentColor: 'white',
  zoneEnabled: Object.fromEntries(LIGHTING_ZONES.map((zone) => [zone.id, false])),
};

/** Wires a LightingProvider (mock today, ESP32 later) into the React tree. */
export function LightingProviderRoot({ provider, children }: LightingProviderRootProps) {
  const instance = useMemo(() => provider ?? new MockLightingProvider(), [provider]);

  useEffect(() => {
    instance.start();
    return () => instance.stop();
  }, [instance]);

  return <LightingProviderContext.Provider value={instance}>{children}</LightingProviderContext.Provider>;
}

export interface UseLightingResult {
  state: LightingState;
  setMode: (mode: LightingModeId) => void;
  setBrightness: (percent: number) => void;
  setSpeed: (percent: number) => void;
  setColorTemp: (kelvin: number) => void;
  setAccentColor: (color: AccentColorId) => void;
  setZoneEnabled: (zoneId: string, enabled: boolean) => void;
}

/** Live lighting state plus the setters every screen uses instead of touching a provider directly. */
export function useLighting(): UseLightingResult {
  const provider = useContext(LightingProviderContext);
  const [state, setState] = useState<LightingState>(() => provider?.getState() ?? FALLBACK_STATE);

  useEffect(() => {
    if (!provider) return;
    return provider.subscribe(setState);
  }, [provider]);

  if (!provider) {
    throw new Error('useLighting() must be used within a <LightingProviderRoot>');
  }

  return {
    state,
    setMode: (mode) => provider.setMode(mode),
    setBrightness: (percent) => provider.setBrightness(percent),
    setSpeed: (percent) => provider.setSpeed(percent),
    setColorTemp: (kelvin) => provider.setColorTemp(kelvin),
    setAccentColor: (color) => provider.setAccentColor(color),
    setZoneEnabled: (zoneId, enabled) => provider.setZoneEnabled(zoneId, enabled),
  };
}
