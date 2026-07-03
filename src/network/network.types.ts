/**
 * Data model for Settings' WiFi and Bluetooth cards. Same split as
 * `media.types.ts`: WiFi is real where the platform genuinely supports it
 * (Windows' `netsh wlan` from the Electron main process — see
 * `windowsWifiProvider.ts`), Bluetooth stays mock (Windows has no
 * equivalent simple scriptable pairing API — see `mockBluetoothProvider.ts`
 * for why), exactly like the CAN/ESP32/button-panel precedent elsewhere in
 * this app: real where achievable in software today, honestly-labeled mock
 * where it would otherwise require hardware/bridging work not done yet.
 */

export type WifiSecurity = 'open' | 'secured';

export interface WifiNetwork {
  ssid: string;
  signalPercent: number;
  security: WifiSecurity;
  connected: boolean;
  /** True once this SSID has a saved profile on this machine — lets the UI skip asking for a password again. */
  known: boolean;
}

export type WifiConnectionStatus = 'idle' | 'scanning' | 'connecting' | 'connected' | 'error';

export interface WifiState {
  /** False in a plain browser (no real adapter access) or if scanning has never been triggered. */
  supported: boolean;
  status: WifiConnectionStatus;
  networks: WifiNetwork[];
  connectedSsid: string | null;
  error: string | null;
}

export type BluetoothDeviceKind = 'phone' | 'headset' | 'speaker' | 'other';

export interface BluetoothDevice {
  id: string;
  name: string;
  kind: BluetoothDeviceKind;
  paired: boolean;
  connected: boolean;
  signalPercent: number;
}

export type BluetoothConnectionStatus = 'idle' | 'scanning' | 'pairing' | 'error';

export interface BluetoothState {
  poweredOn: boolean;
  status: BluetoothConnectionStatus;
  devices: BluetoothDevice[];
  error: string | null;
}
