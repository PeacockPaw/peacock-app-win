import { LIGHTING_ZONES, type AccentColorId, type LightingModeId, type LightingState } from './lighting.types';
import type { LightingProvider } from './LightingProvider';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function defaultState(): LightingState {
  return {
    connected: false,
    mode: 'off',
    brightnessPercent: 70,
    speedPercent: 50,
    colorTempK: 4500,
    accentColor: 'turquoise',
    zoneEnabled: Object.fromEntries(LIGHTING_ZONES.map((zone) => [zone.id, true])),
  };
}

/**
 * Local, in-memory lighting control — no ESP32 involved. Every setter here
 * only updates this provider's own state and notifies listeners; nothing
 * leaves the browser. Real ESP32 communication is a separate, explicitly
 * approved piece of work — see `espLightingProvider.ts`.
 */
export class MockLightingProvider implements LightingProvider {
  private state: LightingState = defaultState();
  private listeners = new Set<(state: LightingState) => void>();

  start(): void {
    this.emit();
  }

  stop(): void {}

  subscribe(listener: (state: LightingState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): LightingState {
    return this.state;
  }

  setMode(mode: LightingModeId): void {
    this.update({ mode });
  }

  setBrightness(percent: number): void {
    this.update({ brightnessPercent: clamp(percent, 0, 100) });
  }

  setSpeed(percent: number): void {
    this.update({ speedPercent: clamp(percent, 0, 100) });
  }

  setColorTemp(kelvin: number): void {
    this.update({ colorTempK: clamp(kelvin, 2700, 6500) });
  }

  setAccentColor(accentColor: AccentColorId): void {
    this.update({ accentColor });
  }

  setZoneEnabled(zoneId: string, enabled: boolean): void {
    this.update({ zoneEnabled: { ...this.state.zoneEnabled, [zoneId]: enabled } });
  }

  private update(patch: Partial<LightingState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}
