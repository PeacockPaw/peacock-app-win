import { Bluetooth, BluetoothConnected, Headphones, RefreshCw, Smartphone, Speaker, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useBluetooth } from '../network/NetworkContext';
import type { BluetoothDeviceKind } from '../network/network.types';
import { ToggleSwitch } from './ToggleSwitch';
import { StatusPill } from './StatusPill';

const KIND_ICONS: Record<BluetoothDeviceKind, LucideIcon> = {
  phone: Smartphone,
  headset: Headphones,
  speaker: Speaker,
  other: Bluetooth,
};

/**
 * Scan/pair UI built to the same interaction quality as `WifiCard`, but
 * backed by a mock provider only — see `BluetoothProvider.ts` for why real
 * Bluetooth control isn't wired up yet (Windows has no `netsh`-equivalent
 * scriptable API for it). Swapping in a real adapter later only touches
 * `NetworkContext.tsx`'s provider choice, not this component.
 */
export function BluetoothCard() {
  const { state, setPoweredOn, scan, pair, disconnect, forget } = useBluetooth();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <ToggleSwitch checked={state.poweredOn} onChange={setPoweredOn} label="Bluetooth" />
          <span className="text-[13px] text-pc-text-secondary">{state.poweredOn ? 'On' : 'Off'}</span>
        </div>
        <button
          onClick={() => void scan()}
          disabled={!state.poweredOn || state.status === 'scanning'}
          className="flex items-center gap-1.5 rounded-full border border-pc-panel-border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-text-secondary transition-colors hover:border-pc-turquoise-bright hover:text-pc-turquoise-bright disabled:opacity-40"
        >
          <RefreshCw size={11} className={state.status === 'scanning' ? 'animate-spin' : ''} />
          {state.status === 'scanning' ? 'Scanning…' : 'Scan'}
        </button>
      </div>

      <StatusPill label="Mock devices — no real Bluetooth adapter bridge yet" tone="warn" dashed />

      <div className="flex max-h-[168px] min-h-0 flex-col divide-y divide-pc-panel-border overflow-y-auto">
        {state.poweredOn && state.devices.length === 0 && state.status !== 'scanning' && (
          <span className="py-1.5 text-[11px] text-pc-text-muted">No devices found yet — tap Scan.</span>
        )}
        {state.devices.map((device) => {
          const Icon = KIND_ICONS[device.kind];
          return (
            <div key={device.id} className="flex items-center justify-between gap-2 py-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <Icon size={14} className={device.connected ? 'text-pc-turquoise-bright' : 'text-pc-text-muted'} />
                <span className="truncate text-[13px] text-pc-text-primary">{device.name}</span>
                {device.connected && <BluetoothConnected size={12} color="var(--pc-status-ok)" />}
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5">
                {device.connected ? (
                  <button
                    onClick={() => disconnect(device.id)}
                    className="rounded-full border border-pc-panel-border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-text-muted transition-colors hover:border-pc-status-danger hover:text-pc-status-danger"
                  >
                    Disconnect
                  </button>
                ) : device.paired ? (
                  <button
                    onClick={() => void pair(device.id)}
                    disabled={state.status === 'pairing'}
                    className="rounded-full border border-pc-turquoise-bright/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-turquoise-bright transition-colors hover:bg-pc-turquoise-bright/10 disabled:opacity-50"
                  >
                    Connect
                  </button>
                ) : (
                  <button
                    onClick={() => void pair(device.id)}
                    disabled={state.status === 'pairing'}
                    className="rounded-full border border-pc-turquoise-bright/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-turquoise-bright transition-colors hover:bg-pc-turquoise-bright/10 disabled:opacity-50"
                  >
                    Pair
                  </button>
                )}
                {device.paired && (
                  <button
                    onClick={() => forget(device.id)}
                    className="rounded-full p-1 text-pc-text-muted hover:text-pc-status-danger"
                    aria-label={`Forget ${device.name}`}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
