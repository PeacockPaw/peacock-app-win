import type { CanFrame } from './CanFrame';
import type { TelemetrySnapshot } from '../telemetry.types';

/**
 * Placeholder decoder for ECUMASTER EMU Black's CAN broadcast protocol.
 *
 * Deliberately unimplemented — and deliberately contains no frame IDs,
 * byte offsets, or scaling factors. EMU Black's CAN broadcast map (which
 * signal goes out on which frame ID, at what byte offset/scale) is
 * configured per-installation in ECUMASTER's EmuCAN tool; there is no
 * single fixed layout that applies to every EMU Black. Writing plausible
 * looking numbers here before reading this car's actual configuration
 * would be a guess dressed up as a fact — exactly what this file must
 * never do.
 *
 * When implementing for real:
 *   1. Read this car's actual EmuCAN broadcast configuration (which frame
 *      IDs carry which channels, at what byte offset, with what scale and
 *      offset) from ECUMASTER's documentation and the EMU Black's own
 *      config export — not from assumption.
 *   2. Replace `decodeEmuBlackFrame` below with real per-frame decode
 *      logic built from that configuration. `CanFrame.ts` has generic
 *      `readUint16BE`/`readUint16LE` byte helpers to build on.
 *   3. Return a `Partial<TelemetrySnapshot>` per frame — a single CAN frame
 *      typically carries several channels, and `EmuBlackCanProvider` merges
 *      partials from multiple frames into one running snapshot before
 *      handing it to `evaluateWarnings()` (see `warningRules.ts`). This
 *      file must never decide warnings/thresholds itself.
 *   4. See `docs/EMU_BLACK_CAN_INTEGRATION.md` for the full expected
 *      channel list and the `TelemetrySnapshot` field each one maps to.
 */
export function decodeEmuBlackFrame(_frame: CanFrame): Partial<TelemetrySnapshot> {
  throw new Error(
    'decodeEmuBlackFrame is a placeholder — EMU Black CAN decoding is not implemented yet. See docs/EMU_BLACK_CAN_INTEGRATION.md.',
  );
}
