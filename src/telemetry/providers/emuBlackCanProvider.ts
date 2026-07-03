import type { TelemetrySnapshot } from '../telemetry.types';
import type { TelemetryProvider } from '../TelemetryProvider';
import type { CanFrame } from '../can/CanFrame';
import { decodeEmuBlackFrame } from '../can/EmuBlackDecoder';

/**
 * Placeholder for the future ECUMASTER EMU Black CAN adapter.
 *
 * Intentionally unimplemented: this app must not talk to real vehicle
 * hardware until a real CAN transport is wired up, reviewed, and explicitly
 * enabled via config — and no such transport dependency is installed in
 * this project today. This provider is read-only telemetry by design — it
 * must never gain write/control methods (engine map switching, gearbox
 * control, boost control, etc.) without a separate, explicitly enabled
 * hardware abstraction layer. See `docs/EMU_BLACK_CAN_INTEGRATION.md` for
 * the full architecture, expected channel list, and safety notes.
 */
export class EmuBlackCanProvider implements TelemetryProvider {
  start(): void {
    throw new Error('EmuBlackCanProvider is not implemented yet. Use MockTelemetryProvider for development.');
  }

  stop(): void {}

  subscribe(_listener: (snapshot: TelemetrySnapshot) => void): () => void {
    return () => {};
  }

  getSnapshot(): TelemetrySnapshot | null {
    return null;
  }

  /**
   * Intended shape for once a real CAN transport exists: each incoming
   * frame gets decoded and merged into a running `TelemetrySnapshot`, which
   * is then run through `evaluateWarnings()` from `warningRules.ts` (never
   * duplicate threshold logic here) before notifying subscribers — mirror
   * `mockTelemetryProvider.ts`'s tick()/emit() shape. Not called by
   * anything yet: `start()` throws before any transport could ever produce
   * a frame, so this is dead code until a transport is added on purpose.
   * (Public rather than private only so this placeholder compiles cleanly
   * under `noUnusedLocals` while unused — make it private once `start()`
   * actually calls it.)
   */
  handleFrame(frame: CanFrame): void {
    decodeEmuBlackFrame(frame);
  }
}
