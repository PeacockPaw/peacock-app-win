import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BluetoothState, WifiState } from './network.types';
import type { WifiProvider } from './WifiProvider';
import type { BluetoothProvider } from './BluetoothProvider';
import { MockWifiProvider } from './mockWifiProvider';
import { WindowsWifiProvider } from './windowsWifiProvider';
import { MockBluetoothProvider } from './mockBluetoothProvider';
import { isElectron } from '../app/electron';

const WifiProviderContext = createContext<WifiProvider | null>(null);
const BluetoothProviderContext = createContext<BluetoothProvider | null>(null);

const FALLBACK_WIFI_STATE: WifiState = { supported: false, status: 'idle', networks: [], connectedSsid: null, error: null };
const FALLBACK_BLUETOOTH_STATE: BluetoothState = { poweredOn: false, status: 'idle', devices: [], error: null };

interface NetworkProviderRootProps {
  wifiProvider?: WifiProvider;
  bluetoothProvider?: BluetoothProvider;
  children: ReactNode;
}

/**
 * Wires WiFi (real via `netsh` in Electron, mock in a plain browser — see
 * `windowsWifiProvider.ts`/`mockWifiProvider.ts`) and Bluetooth (mock only
 * for now — see `BluetoothProvider.ts`) into the React tree, same shape as
 * `MediaProviderRoot`/`LightingProviderRoot`.
 */
export function NetworkProviderRoot({ wifiProvider, bluetoothProvider, children }: NetworkProviderRootProps) {
  const wifi = useMemo(() => wifiProvider ?? (isElectron() ? new WindowsWifiProvider() : new MockWifiProvider()), [wifiProvider]);
  const bluetooth = useMemo(() => bluetoothProvider ?? new MockBluetoothProvider(), [bluetoothProvider]);

  useEffect(() => {
    wifi.start();
    return () => wifi.stop();
  }, [wifi]);

  useEffect(() => {
    bluetooth.start();
    return () => bluetooth.stop();
  }, [bluetooth]);

  return (
    <WifiProviderContext.Provider value={wifi}>
      <BluetoothProviderContext.Provider value={bluetooth}>{children}</BluetoothProviderContext.Provider>
    </WifiProviderContext.Provider>
  );
}

export interface UseWifiResult {
  state: WifiState;
  scan: () => Promise<void>;
  connect: (ssid: string, password?: string) => Promise<void>;
  disconnect: () => Promise<void>;
}

export function useWifi(): UseWifiResult {
  const provider = useContext(WifiProviderContext);
  const [state, setState] = useState<WifiState>(() => provider?.getState() ?? FALLBACK_WIFI_STATE);

  useEffect(() => {
    if (!provider) return;
    return provider.subscribe(setState);
  }, [provider]);

  if (!provider) {
    throw new Error('useWifi() must be used within a <NetworkProviderRoot>');
  }

  return {
    state,
    scan: () => provider.scan(),
    connect: (ssid, password) => provider.connect(ssid, password),
    disconnect: () => provider.disconnect(),
  };
}

export interface UseBluetoothResult {
  state: BluetoothState;
  setPoweredOn: (on: boolean) => void;
  scan: () => Promise<void>;
  pair: (deviceId: string) => Promise<void>;
  disconnect: (deviceId: string) => void;
  forget: (deviceId: string) => void;
}

export function useBluetooth(): UseBluetoothResult {
  const provider = useContext(BluetoothProviderContext);
  const [state, setState] = useState<BluetoothState>(() => provider?.getState() ?? FALLBACK_BLUETOOTH_STATE);

  useEffect(() => {
    if (!provider) return;
    return provider.subscribe(setState);
  }, [provider]);

  if (!provider) {
    throw new Error('useBluetooth() must be used within a <NetworkProviderRoot>');
  }

  return {
    state,
    setPoweredOn: (on) => provider.setPoweredOn(on),
    scan: () => provider.scan(),
    pair: (deviceId) => provider.pair(deviceId),
    disconnect: (deviceId) => provider.disconnect(deviceId),
    forget: (deviceId) => provider.forget(deviceId),
  };
}
