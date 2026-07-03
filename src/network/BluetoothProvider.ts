import type { BluetoothState } from './network.types';

/**
 * Contract for Bluetooth control. Unlike WiFi, Windows has no equivalent
 * simple, scriptable CLI for scanning/pairing (no `netsh`-style tool) —
 * real support would need a native Node module or a WinRT bridge via
 * PowerShell, both fragile. So, like the CAN/EMU-Black telemetry and
 * ESP32 lighting link elsewhere in this app, this stays mock-only until
 * that's built as its own explicitly-scoped piece of work — see
 * `mockBluetoothProvider.ts`. The interface exists now so a future real
 * implementation slots in without the Settings screen changing.
 */
export interface BluetoothProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (state: BluetoothState) => void): () => void;
  getState(): BluetoothState;

  setPoweredOn(on: boolean): void;
  scan(): Promise<void>;
  pair(deviceId: string): Promise<void>;
  disconnect(deviceId: string): void;
  forget(deviceId: string): void;
}
