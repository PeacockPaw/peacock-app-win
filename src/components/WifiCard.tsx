import { useState } from 'react';
import { Check, Lock, RefreshCw, Loader2, Wifi, WifiOff, X } from 'lucide-react';
import { useWifi } from '../network/NetworkContext';
import type { WifiNetwork } from '../network/network.types';
import { StatusPill } from './StatusPill';

function SignalBars({ percent }: { percent: number }) {
  const bars = percent >= 75 ? 4 : percent >= 50 ? 3 : percent >= 25 ? 2 : 1;
  return (
    <div className="flex items-end gap-[2px]" aria-label={`Signal ${percent}%`}>
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className="w-[3px] rounded-sm"
          style={{
            height: `${bar * 3 + 2}px`,
            background: bar <= bars ? 'var(--pc-turquoise-bright)' : 'var(--pc-panel-border-strong)',
          }}
        />
      ))}
    </div>
  );
}

function NetworkRow({
  network,
  isPending,
  onStartConnect,
  onConnect,
  onCancel,
  onDisconnect,
  connecting,
}: {
  network: WifiNetwork;
  isPending: boolean;
  onStartConnect: () => void;
  onConnect: (password: string) => void;
  onCancel: () => void;
  onDisconnect: () => void;
  connecting: boolean;
}) {
  const [password, setPassword] = useState('');

  return (
    <div className="flex flex-col gap-1.5 py-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <SignalBars percent={network.signalPercent} />
          {network.security === 'secured' && <Lock size={11} className="flex-shrink-0 text-pc-text-muted" />}
          <span className="truncate text-[13px] text-pc-text-primary">{network.ssid}</span>
          {network.connected && <Check size={13} className="flex-shrink-0" color="var(--pc-status-ok)" />}
        </div>
        {network.connected ? (
          <button
            onClick={onDisconnect}
            className="flex-shrink-0 rounded-full border border-pc-panel-border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-text-muted transition-colors hover:border-pc-status-danger hover:text-pc-status-danger"
          >
            Disconnect
          </button>
        ) : !isPending ? (
          <button
            onClick={() => (network.security === 'secured' && !network.known ? onStartConnect() : onConnect(''))}
            disabled={connecting}
            className="flex-shrink-0 rounded-full border border-pc-turquoise-bright/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-turquoise-bright transition-colors hover:bg-pc-turquoise-bright/10 disabled:opacity-50"
          >
            Connect
          </button>
        ) : null}
      </div>

      {isPending && (
        <div className="flex items-center gap-1.5 pl-5">
          {network.security === 'secured' && !network.known && (
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onConnect(password)}
              placeholder="Network password"
              className="min-w-0 flex-1 rounded-[var(--pc-radius-sm)] border border-pc-panel-border bg-pc-bg-elevated px-2.5 py-1 text-[12px] text-pc-text-primary placeholder:text-pc-text-muted focus:border-pc-turquoise-bright focus:outline-none"
            />
          )}
          <button
            onClick={() => onConnect(password)}
            disabled={connecting || (network.security === 'secured' && !network.known && password.length === 0)}
            className="flex flex-shrink-0 items-center gap-1 rounded-full bg-pc-turquoise-bright/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-turquoise-bright disabled:opacity-40"
          >
            {connecting ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
            {network.known ? 'Reconnect' : 'Join'}
          </button>
          <button
            onClick={onCancel}
            className="flex-shrink-0 rounded-full p-1 text-pc-text-muted hover:text-pc-text-secondary"
            aria-label="Cancel"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Real WiFi scan/connect (Electron/Windows, via `netsh wlan` — see
 * `windowsWifiProvider.ts`) with an honest fallback when running in a plain
 * browser (`state.supported === false`), where there's no OS network
 * adapter to reach at all.
 */
export function WifiCard() {
  const { state, scan, connect, disconnect } = useWifi();
  const [pendingSsid, setPendingSsid] = useState<string | null>(null);

  async function handleConnect(ssid: string, password: string) {
    setPendingSsid(null);
    await connect(ssid, password || undefined);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          {state.connectedSsid ? <Wifi size={13} color="var(--pc-turquoise-bright)" /> : <WifiOff size={13} className="text-pc-text-muted" />}
          <span className="text-[13px] text-pc-text-secondary">
            {state.connectedSsid ? `Connected — ${state.connectedSsid}` : 'Not connected'}
          </span>
        </div>
        <button
          onClick={() => void scan()}
          disabled={state.status === 'scanning' || !state.supported}
          className="flex items-center gap-1.5 rounded-full border border-pc-panel-border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-pc-text-secondary transition-colors hover:border-pc-turquoise-bright hover:text-pc-turquoise-bright disabled:opacity-40"
        >
          <RefreshCw size={11} className={state.status === 'scanning' ? 'animate-spin' : ''} />
          {state.status === 'scanning' ? 'Scanning…' : 'Scan'}
        </button>
      </div>

      {!state.supported && (
        <StatusPill label="Real scanning needs the Electron kiosk build — not this browser preview" tone="warn" dashed />
      )}
      {state.error && <span className="text-[11px] text-pc-status-danger">{state.error}</span>}

      <div className="flex max-h-[168px] min-h-0 flex-col divide-y divide-pc-panel-border overflow-y-auto">
        {state.networks.length === 0 && state.supported && state.status !== 'scanning' && (
          <span className="py-1.5 text-[11px] text-pc-text-muted">No networks found yet — tap Scan.</span>
        )}
        {state.networks.map((network) => (
          <NetworkRow
            key={network.ssid}
            network={network}
            isPending={pendingSsid === network.ssid}
            connecting={state.status === 'connecting'}
            onStartConnect={() => setPendingSsid(network.ssid)}
            onCancel={() => setPendingSsid(null)}
            onConnect={(password) => void handleConnect(network.ssid, password)}
            onDisconnect={() => void disconnect()}
          />
        ))}
      </div>
    </div>
  );
}
