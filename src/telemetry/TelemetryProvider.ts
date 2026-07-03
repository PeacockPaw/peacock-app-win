import type { TelemetrySnapshot } from './telemetry.types';

/**
 * Contract every telemetry source must implement: mock generator today,
 * CAN/EMU Black adapter later. UI code should only ever depend on this
 * interface, never on a concrete provider.
 */
export interface TelemetryProvider {
  /** Begin producing snapshots. Safe to call multiple times (idempotent). */
  start(): void;
  /** Stop producing snapshots and release any resources (timers, sockets). */
  stop(): void;
  /** Subscribe to snapshot updates. Returns an unsubscribe function. */
  subscribe(listener: (snapshot: TelemetrySnapshot) => void): () => void;
  /** Latest known snapshot, if any have been produced yet. */
  getSnapshot(): TelemetrySnapshot | null;
  /**
   * Optional: only meaningful for mock/demo providers, which is why it's
   * optional rather than a required part of the contract — a real CAN/EMU
   * provider has no notion of a fabricated demo warning and can omit this.
   */
  setDemoWarningsEnabled?(enabled: boolean): void;
}
