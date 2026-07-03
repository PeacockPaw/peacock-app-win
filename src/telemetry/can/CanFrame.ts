/**
 * Raw CAN frame shape — transport-agnostic. Whatever real transport is used
 * later (SocketCAN on Linux, a USB-CAN adapter's serial protocol, etc.)
 * would normalize its incoming data into this shape before anything in
 * `EmuBlackDecoder.ts` ever sees it. Purely a data contract: no transport
 * or hardware code lives in this file.
 */
export interface CanFrame {
  /** Arbitration ID. */
  id: number;
  /** True for 29-bit extended IDs, false for standard 11-bit IDs. */
  extended: boolean;
  /** Up to 8 data bytes — this project targets classic CAN, not CAN FD. */
  data: Uint8Array;
  /** Data length code, 0-8. */
  dlc: number;
  /** ms since epoch when the frame was received. */
  timestamp: number;
}

/** Reads a big-endian unsigned 16-bit value from a frame's data at the given byte offset. */
export function readUint16BE(frame: CanFrame, offset: number): number {
  return (frame.data[offset] << 8) | frame.data[offset + 1];
}

/** Reads a little-endian unsigned 16-bit value from a frame's data at the given byte offset. */
export function readUint16LE(frame: CanFrame, offset: number): number {
  return (frame.data[offset + 1] << 8) | frame.data[offset];
}
