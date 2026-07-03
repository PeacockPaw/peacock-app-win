import type { WifiState } from './network.types';
import type { WifiProvider } from './WifiProvider';

function defaultState(): WifiState {
  return { supported: true, status: 'idle', networks: [], connectedSsid: null, error: null };
}

/**
 * Real WiFi scan/connect, backed by `netsh wlan` running in the Electron
 * main process (see electron/main.ts) via `window.electronAPI`. Only ever
 * constructed when `isElectron()` is true — see `NetworkContext.tsx`. A
 * plain browser has no OS network-adapter access to expose at all, which
 * is what `MockWifiProvider` communicates instead.
 */
export class WindowsWifiProvider implements WifiProvider {
  private state: WifiState = defaultState();
  private listeners = new Set<(state: WifiState) => void>();

  start(): void {
    this.emit();
    void this.scan();
  }

  stop(): void {}

  subscribe(listener: (state: WifiState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): WifiState {
    return this.state;
  }

  async scan(): Promise<void> {
    this.update({ status: 'scanning', error: null });
    try {
      const networks = await window.electronAPI!.wifiScan();
      const connected = networks.find((n) => n.connected);
      this.update({ status: 'idle', networks, connectedSsid: connected?.ssid ?? null });
    } catch (err) {
      this.update({ status: 'error', error: (err as Error).message });
    }
  }

  async connect(ssid: string, password?: string): Promise<void> {
    this.update({ status: 'connecting', error: null });
    try {
      await window.electronAPI!.wifiConnect(ssid, password);
      await this.scan();
    } catch (err) {
      this.update({ status: 'error', error: describeConnectError((err as Error).message) });
    }
  }

  async disconnect(): Promise<void> {
    try {
      await window.electronAPI!.wifiDisconnect();
    } finally {
      await this.scan();
    }
  }

  private update(patch: Partial<WifiState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}

/** `netsh`'s own error text is a raw CLI message — this maps the common case to something readable. */
function describeConnectError(raw: string): string {
  if (/incorrect|failed to connect|handshake/i.test(raw)) {
    return 'Could not connect — check the password and try again.';
  }
  return raw;
}
