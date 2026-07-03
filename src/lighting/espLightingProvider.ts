import { LIGHTING_ZONES, type LightingState } from './lighting.types';
import type { LightingProvider } from './LightingProvider';

const DISCONNECTED_STATE: LightingState = {
  connected: false,
  mode: 'off',
  brightnessPercent: 0,
  speedPercent: 0,
  colorTempK: 4500,
  accentColor: 'white',
  zoneEnabled: Object.fromEntries(LIGHTING_ZONES.map((zone) => [zone.id, false])),
};

/**
 * Placeholder for the future ESP32-S3 lighting link. Intentionally
 * unimplemented — the physical transport (HTTP API over Wi-Fi, WebSocket, or
 * USB Serial) hasn't been decided yet.
 *
 * Note the difference from `emuBlackCanProvider.ts`: that one must stay
 * read-only forever (engine/gearbox control is safety-critical and requires
 * a separate, explicitly-approved hardware abstraction layer). Roof lighting
 * is cosmetic, not safety-critical, so THIS provider is free to gain real
 * write behavior once ESP32 hardware exists — it just doesn't have any yet.
 *
 * When implemented: open the chosen transport in `start()`, send each setter
 * as a command to the ESP32, update local state from its confirmation (or
 * optimistically) before notifying listeners, and set `connected` based on
 * the actual link state — mirror `mockLightingProvider.ts`'s shape. See
 * `docs/ARCHITECTURE.md` for the full wiring steps.
 */
export class EspLightingProvider implements LightingProvider {
  start(): void {
    throw new Error('EspLightingProvider is not implemented yet. Use MockLightingProvider for development.');
  }

  stop(): void {}

  subscribe(_listener: (state: LightingState) => void): () => void {
    return () => {};
  }

  getState(): LightingState {
    return DISCONNECTED_STATE;
  }

  setMode(): void {}
  setBrightness(): void {}
  setSpeed(): void {}
  setColorTemp(): void {}
  setAccentColor(): void {}
  setZoneEnabled(): void {}
}
