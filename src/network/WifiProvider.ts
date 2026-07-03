import type { WifiState } from './network.types';

/**
 * Contract every WiFi control source must implement: a Windows `netsh`-backed
 * real adapter inside Electron (`windowsWifiProvider.ts`), a mock elsewhere
 * (plain browser dev mode has no OS network adapter access at all — see
 * `mockWifiProvider.ts`). Screens depend only on this interface.
 */
export interface WifiProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (state: WifiState) => void): () => void;
  getState(): WifiState;

  /** Trigger a fresh scan for nearby networks. */
  scan(): Promise<void>;
  /** Connect to `ssid`; omit `password` for an open network. */
  connect(ssid: string, password?: string): Promise<void>;
  disconnect(): Promise<void>;
}
