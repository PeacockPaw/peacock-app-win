import type { ButtonInputState } from './buttons.types';
import type { ButtonInputProvider } from './ButtonInputProvider';

/**
 * Placeholder for the future real physical button panel link. Intentionally
 * unimplemented — the transport hasn't been decided yet. Candidates for the
 * old Mazda nav panel, depending on how it ends up wired into the new
 * hardware:
 *   - GPIO, if the panel's button matrix is read directly by the target
 *     mini PC or a Raspberry Pi (this project's noted future platform).
 *   - USB Serial, if a small microcontroller (e.g. an ESP32, matching the
 *     lighting system's) scans the button matrix and reports presses over
 *     serial/USB.
 *   - CAN, if the panel ends up wired through a CAN-connected controller
 *     alongside the EMU Black integration.
 *
 * None of these is chosen yet, and no transport dependency is installed in
 * this project. This provider only ever reports button presses — it must
 * never gain a write/output capability; see `ButtonInputProvider.ts` and
 * `docs/ARCHITECTURE.md`'s physical buttons section for the safety
 * reasoning shared with every other hardware placeholder in this project.
 *
 * When implemented: open the chosen transport in `start()`, translate
 * whatever raw signal it produces into a `ButtonId`, look up the mapped
 * `ButtonActionId` from `DEFAULT_BUTTON_MAP` (or a future configurable
 * mapping), and notify listeners — mirror `keyboardButtonProvider.ts`'s
 * shape.
 */
export class HardwareButtonProvider implements ButtonInputProvider {
  start(): void {
    throw new Error('HardwareButtonProvider is not implemented yet. Use KeyboardButtonProvider for development.');
  }

  stop(): void {}

  subscribe(_listener: (state: ButtonInputState) => void): () => void {
    return () => {};
  }

  getState(): ButtonInputState {
    return { lastPress: null };
  }
}
