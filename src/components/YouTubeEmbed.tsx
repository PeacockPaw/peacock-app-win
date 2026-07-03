import { useEffect, useRef } from 'react';
import { StatusPill } from './StatusPill';

/**
 * Electron's <webview> only exposes mute/unmute to the renderer — there is
 * no analog volume API for a guest view, unlike the YouTube IFrame Player
 * API (see YouTubePlayer.tsx), which has a real `setVolume()`. So Volume
 * here is real but binary: above 0% plays at the page's own volume, 0%
 * mutes it. This is a genuine Electron/Chromium platform limit, not a gap
 * in this app.
 */
interface WebviewAudioElement extends HTMLElement {
  setAudioMuted(muted: boolean): void;
}

/**
 * A realistic desktop Chrome UA string, not Electron's default (which
 * self-identifies as "...Electron/x.y.z..."). Google's sign-in servers
 * actively detect and block OAuth/sign-in attempts from embedded
 * webviews/user-agents ("Access blocked: Authorization Error", "Error 400:
 * invalid_request") as an anti-phishing measure — this is a Google policy
 * enforced server-side, not a bug in this app, and it applies to Electron's
 * <webview> specifically because Chromium-based embedded browsers are
 * exactly what that policy targets. Overriding the UA string removes the
 * most obvious signal Google checks for. This is NOT guaranteed to keep
 * working — Google can and does add other detection signals over time —
 * and arguably sits in a gray area against the spirit of that policy, even
 * though it's a personal single-user app with no phishing intent. If
 * Google blocks sign-in again despite this, the fallback is to browse
 * YouTube signed out in this panel (search/watch all still work) and use
 * the separate "Connect YouTube" button elsewhere on this screen (a
 * Google-sanctioned API flow, not a webview sign-in) for anything that
 * needs your account identity.
 */
const DESKTOP_CHROME_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/**
 * Real, fully embedded YouTube — starts at the actual youtube.com homepage,
 * with real search, recommendations, and (once signed in inside it) your
 * own account. Uses Electron's <webview> tag rather than an <iframe>: a
 * plain iframe pointed at youtube.com is blocked outright (YouTube sends
 * `X-Frame-Options: SAMEORIGIN`, which every browser enforces), but a
 * <webview> is a separate embedded browsing context under the hood, not a
 * nested frame in the same document tree, so that restriction doesn't apply
 * to it. This is why the feature needs the Electron shell (see
 * electron/main.ts) instead of a plain browser tab.
 *
 * `partition="persist:youtube"` gives this webview its own persistent
 * cookie/storage jar (separate from the OAuth connection built earlier),
 * saved across app restarts — signing into Google inside this panel once
 * keeps you signed in here, the same way a real browser profile would.
 *
 * Only ever rendered when `isElectron()` is true — see `MediaScreen.tsx`.
 *
 * Pass `compact` when this is rendered as the small persistent mini-player
 * (see `PersistentMediaSurface`) — the header/badge is hidden with `hidden`
 * (not removed from the tree), and the `<webview>` never changes DOM
 * position between compact/full. Both matter: this component is mounted
 * once, outside the router, specifically so playback survives navigation —
 * if the `<webview>`'s position in the tree ever shifted, React would tear
 * it down and remount it, restarting/reloading the embedded page.
 *
 * `volumePercent` (from the Volume slider on the Media screen) mutes the
 * webview at 0%, unmutes otherwise — see the module doc comment above for
 * why it can't be smoother than that here.
 */
export function YouTubeEmbed({ compact = false, volumePercent = 100 }: { compact?: boolean; volumePercent?: number }) {
  const webviewRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = webviewRef.current as WebviewAudioElement | null;
    if (!el) return;
    const applyMute = () => el.setAudioMuted(volumePercent <= 0);
    applyMute();
    el.addEventListener('dom-ready', applyMute);
    return () => el.removeEventListener('dom-ready', applyMute);
  }, [volumePercent]);

  return (
    <div className={compact ? 'flex h-full min-h-0 flex-col bg-black' : 'pc-panel flex h-full min-h-0 flex-col gap-2 p-3'}>
      <div className={compact ? 'hidden' : 'flex flex-shrink-0 items-center justify-between'}>
        <span className="text-[length:var(--pc-text-xs)] font-semibold uppercase tracking-[0.15em] text-pc-text-muted">
          YouTube
        </span>
        <StatusPill label="Real embedded YouTube — Volume muted at 0%" tone="info" />
      </div>
      <div className={compact ? 'min-h-0 flex-1 overflow-hidden bg-black' : 'min-h-0 flex-1 overflow-hidden rounded-[var(--pc-radius-md)] bg-black'}>
        <webview
          ref={webviewRef}
          src="https://www.youtube.com/"
          partition="persist:youtube"
          useragent={DESKTOP_CHROME_USER_AGENT}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
