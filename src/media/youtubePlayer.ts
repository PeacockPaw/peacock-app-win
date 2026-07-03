/**
 * Real YouTube video playback via the official IFrame Player API — separate
 * from `youtubeAuth.ts`'s OAuth connection. Embedding a public video needs
 * no Client ID, no scope, and no signed-in account; it works purely because
 * YouTube's embed player is public. This is genuine playback (video *and*
 * audio, through whatever the browser routes audio to). The Volume slider
 * on the Media screen is wired to this player's real `setVolume()` — the
 * one control on that screen with an actual audio path. EQ/fader/Amplifier
 * stay mock: nothing in this app has a Web Audio-accessible signal to filter,
 * since this player's audio lives in a cross-origin IFrame the page can't
 * route through a BiquadFilterNode graph.
 */

const IFRAME_API_SRC = 'https://www.youtube.com/iframe_api';

export interface YTPlayer {
  destroy: () => void;
  loadVideoById: (videoId: string) => void;
  setVolume: (volume: number) => void;
}

interface YTPlayerOptions {
  videoId: string;
  width?: string | number;
  height?: string | number;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: { target: YTPlayer }) => void;
    onError?: (event: { data: number }) => void;
  };
}

declare global {
  interface Window {
    YT?: {
      Player: new (target: HTMLElement, options: YTPlayerOptions) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<void> | null = null;

/** Loads the IFrame Player API script once, idempotently, and resolves once `window.YT.Player` is usable. */
export function loadYouTubeIframeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (apiLoadPromise) return apiLoadPromise;

  apiLoadPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = IFRAME_API_SRC;
    script.async = true;
    document.head.appendChild(script);
  });
  return apiLoadPromise;
}

/** Accepts a raw 11-char video ID, or a youtube.com/youtu.be URL in any common form, and returns just the ID. */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.slice(1) || null;
    }
    if (url.hostname.includes('youtube.com')) {
      if (url.pathname === '/watch') return url.searchParams.get('v');
      if (url.pathname.startsWith('/embed/')) return url.pathname.split('/embed/')[1] || null;
      if (url.pathname.startsWith('/shorts/')) return url.pathname.split('/shorts/')[1] || null;
    }
  } catch {
    return null;
  }
  return null;
}
