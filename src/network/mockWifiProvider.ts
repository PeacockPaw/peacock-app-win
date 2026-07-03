import type { WifiState } from './network.types';
import type { WifiProvider } from './WifiProvider';

const FAKE_NETWORKS = [
  { ssid: 'Garage-5G', signalPercent: 92, security: 'secured' as const },
  { ssid: 'Garage-2.4', signalPercent: 78, security: 'secured' as const },
  { ssid: 'Neighbor-WiFi', signalPercent: 41, security: 'secured' as const },
  { ssid: 'Free Airport WiFi', signalPercent: 25, security: 'open' as const },
];

function defaultState(): WifiState {
  return { supported: false, status: 'idle', networks: [], connectedSsid: null, error: null };
}

/**
 * Stands in for real WiFi access when this app runs in a plain browser
 * (dev mode, `npm run dev`) — a browser tab has no OS network-adapter
 * access at all, so there's nothing real to call here. `supported: false`
 * lets the Settings screen say so plainly rather than pretending. The
 * Electron build uses `WindowsWifiProvider` instead, which is real.
 */
export class MockWifiProvider implements WifiProvider {
  private state: WifiState = defaultState();
  private listeners = new Set<(state: WifiState) => void>();

  start(): void {
    this.emit();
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
    await new Promise((resolve) => setTimeout(resolve, 700));
    this.update({
      status: 'idle',
      networks: FAKE_NETWORKS.map((network) => ({
        ...network,
        connected: network.ssid === this.state.connectedSsid,
        known: false,
      })),
    });
  }

  async connect(ssid: string): Promise<void> {
    this.update({ status: 'connecting', error: null });
    await new Promise((resolve) => setTimeout(resolve, 600));
    this.update({
      status: 'connected',
      connectedSsid: ssid,
      networks: this.state.networks.map((network) => ({ ...network, connected: network.ssid === ssid })),
    });
  }

  async disconnect(): Promise<void> {
    this.update({
      status: 'idle',
      connectedSsid: null,
      networks: this.state.networks.map((network) => ({ ...network, connected: false })),
    });
  }

  private update(patch: Partial<WifiState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}
