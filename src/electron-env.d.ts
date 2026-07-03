import type { DetailedHTMLProps, HTMLAttributes } from 'react';

export {};

declare global {
  interface Window {
    /** Set by electron/preload.ts via contextBridge — absent entirely when running in a plain browser. */
    electronAPI?: {
      isElectron: true;
      /**
       * Opens `authUrl` in the user's real default system browser (not an
       * Electron-controlled window) and resolves with the query parameters
       * from whatever redirects back to `http://localhost:{port}{path}` —
       * the loopback OAuth pattern (RFC 8252). See `spotifyAuth.ts` /
       * `youtubeAuth.ts` and `electron/main.ts`'s `open-external-auth`
       * handler.
       */
      openExternalAuth: (authUrl: string, port: number, path: string) => Promise<Record<string, string>>;
      /** Real Windows WiFi scan/connect via `netsh wlan` — see electron/main.ts and windowsWifiProvider.ts. */
      wifiScan: () => Promise<
        Array<{ ssid: string; signalPercent: number; security: 'open' | 'secured'; connected: boolean; known: boolean }>
      >;
      wifiConnect: (ssid: string, password?: string) => Promise<void>;
      wifiDisconnect: () => Promise<void>;
    };
  }

  namespace JSX {
    interface IntrinsicElements {
      /**
       * Electron's <webview> tag — only meaningful inside the Electron shell
       * (see electron/main.ts's `webviewTag: true`). Not a recognized DOM
       * element in a plain browser, so it's declared separately from the
       * standard React DOM typings rather than extended onto HTMLElement.
       */
      webview: DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        partition?: string;
        allowpopups?: string;
        useragent?: string;
      };
    }
  }
}
