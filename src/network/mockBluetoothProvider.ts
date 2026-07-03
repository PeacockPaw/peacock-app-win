import type { BluetoothState } from './network.types';
import type { BluetoothProvider } from './BluetoothProvider';

const FAKE_DEVICES: Array<{ id: string; name: string; kind: BluetoothState['devices'][number]['kind'] }> = [
  { id: 'bt-phone-1', name: "Driver's Phone", kind: 'phone' },
  { id: 'bt-headset-1', name: 'Shop Headset', kind: 'headset' },
  { id: 'bt-speaker-1', name: 'Garage Speaker', kind: 'speaker' },
];

function defaultState(): BluetoothState {
  return { poweredOn: true, status: 'idle', devices: [], error: null };
}

/**
 * No real Bluetooth hardware bridge exists yet — see `BluetoothProvider.ts`
 * for why this stays mock (Windows has no `netsh`-equivalent CLI for BT,
 * unlike WiFi). Built to the same visual/interaction quality as the real
 * WiFi card intentionally, so swapping this for a real adapter later is a
 * drop-in provider change, not a UI rewrite.
 */
export class MockBluetoothProvider implements BluetoothProvider {
  private state: BluetoothState = defaultState();
  private listeners = new Set<(state: BluetoothState) => void>();

  start(): void {
    this.emit();
  }

  stop(): void {}

  subscribe(listener: (state: BluetoothState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): BluetoothState {
    return this.state;
  }

  setPoweredOn(on: boolean): void {
    this.update({ poweredOn: on, devices: on ? this.state.devices : [] });
  }

  async scan(): Promise<void> {
    if (!this.state.poweredOn) return;
    this.update({ status: 'scanning', error: null });
    await new Promise((resolve) => setTimeout(resolve, 900));
    const previous = new Map(this.state.devices.map((d) => [d.id, d]));
    this.update({
      status: 'idle',
      devices: FAKE_DEVICES.map((device) => ({
        ...device,
        paired: previous.get(device.id)?.paired ?? false,
        connected: previous.get(device.id)?.connected ?? false,
        signalPercent: 50 + Math.round(Math.random() * 45),
      })),
    });
  }

  async pair(deviceId: string): Promise<void> {
    this.update({ status: 'pairing', error: null });
    await new Promise((resolve) => setTimeout(resolve, 700));
    this.update({
      status: 'idle',
      devices: this.state.devices.map((d) => (d.id === deviceId ? { ...d, paired: true, connected: true } : d)),
    });
  }

  disconnect(deviceId: string): void {
    this.update({
      devices: this.state.devices.map((d) => (d.id === deviceId ? { ...d, connected: false } : d)),
    });
  }

  forget(deviceId: string): void {
    this.update({
      devices: this.state.devices.map((d) => (d.id === deviceId ? { ...d, paired: false, connected: false } : d)),
    });
  }

  private update(patch: Partial<BluetoothState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}
