import type { AccentColorId, LightingModeId, LightingState } from './lighting.types';

/**
 * Contract every lighting control source must implement: local/mock state
 * today, a real ESP32-S3 link (HTTP API, WebSocket, or USB Serial — the
 * transport isn't decided yet) later. Screens depend only on this interface,
 * never on a concrete provider.
 *
 * Unlike `TelemetryProvider` (deliberately read-only — engine/gearbox data is
 * safety-critical), this interface has write methods on purpose: roof
 * lighting is cosmetic, not safety-critical, so it's fine for it to become a
 * real control surface once ESP32 hardware exists. It just isn't one yet —
 * see `mockLightingProvider.ts` and `espLightingProvider.ts`.
 */
export interface LightingProvider {
  /** Begin producing state updates. Safe to call multiple times (idempotent). */
  start(): void;
  /** Stop and release any resources (timers, sockets). */
  stop(): void;
  /** Subscribe to state updates. Returns an unsubscribe function. */
  subscribe(listener: (state: LightingState) => void): () => void;
  /** Current state, synchronously available. */
  getState(): LightingState;

  setMode(mode: LightingModeId): void;
  setBrightness(percent: number): void;
  setSpeed(percent: number): void;
  setColorTemp(kelvin: number): void;
  setAccentColor(color: AccentColorId): void;
  setZoneEnabled(zoneId: string, enabled: boolean): void;
}
