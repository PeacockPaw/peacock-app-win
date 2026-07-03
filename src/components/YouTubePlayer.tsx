import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import {
  extractYouTubeVideoId,
  loadYouTubeIframeApi,
  type YTPlayer,
} from '../media/youtubePlayer';
import { getYouTubeAccessToken, searchYouTubeVideos, type YouTubeSearchResult } from '../media/youtubeAuth';
import { StatusPill } from './StatusPill';

/**
 * Real YouTube browsing and playback, embedded directly on the Media
 * screen. The actual youtube.com website cannot be embedded here — it (like
 * almost every major site) sends `X-Frame-Options: SAMEORIGIN`, which every
 * browser enforces regardless of what this app does. This is the practical
 * equivalent: type a title to search (real YouTube Data API results, once
 * connected) or paste a direct video URL/ID (works even disconnected), pick
 * a result, and it plays for real via YouTube's official IFrame Player API.
 *
 * Pass `compact` when this is rendered as the small persistent mini-player
 * (see `PersistentMediaSurface`) — the search UI is hidden with `hidden`
 * (not removed from the tree) and the video container never changes DOM
 * position between compact/full. Both matter: this component keeps running
 * across screen navigation (it's mounted once, outside the router), and if
 * the video container's position in the tree ever shifted, React would tear
 * it down and remount it — destroying the IFrame API's injected `<iframe>`
 * and restarting playback. `hidden`-toggling a sibling avoids that entirely.
 *
 * `volumePercent` (from the Volume slider on the Media screen) is applied
 * via the IFrame API's real `setVolume()` — this is the one control on that
 * screen with an actual audio path to affect.
 */
export function YouTubePlayer({ compact = false, volumePercent = 100 }: { compact?: boolean; volumePercent?: number }) {
  const [inputValue, setInputValue] = useState('');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [results, setResults] = useState<YouTubeSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const volumeRef = useRef(volumePercent);
  volumeRef.current = volumePercent;

  useEffect(() => {
    if (!videoId || !containerRef.current) return;
    let cancelled = false;

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT) return;
      if (playerRef.current) {
        playerRef.current.loadVideoById(videoId);
        playerRef.current.setVolume(volumeRef.current);
      } else {
        playerRef.current = new window.YT.Player(containerRef.current, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { rel: 0 },
          events: {
            onReady: (event) => event.target.setVolume(volumeRef.current),
            onError: () =>
              setError('Could not load that video — it may be private, region-locked, or have embedding disabled.'),
          },
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  useEffect(() => {
    playerRef.current?.setVolume(volumePercent);
  }, [volumePercent]);

  useEffect(
    () => () => {
      playerRef.current?.destroy();
    },
    [],
  );

  function playVideo(id: string) {
    setError(null);
    setResults([]);
    setVideoId(id);
  }

  async function handleSubmit() {
    const directId = extractYouTubeVideoId(inputValue);
    if (directId) {
      playVideo(directId);
      return;
    }

    const query = inputValue.trim();
    if (!query) return;

    const token = getYouTubeAccessToken();
    if (!token) {
      setError('Connect YouTube (left panel) to search by title — or paste a direct video URL/ID instead.');
      return;
    }

    setError(null);
    setSearching(true);
    setResults([]);
    try {
      const found = await searchYouTubeVideos(token, query);
      if (found.length === 0) setError(`No results for "${query}".`);
      setResults(found);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className={compact ? 'flex h-full min-h-0 flex-col bg-black' : 'pc-panel flex h-full min-h-0 flex-col gap-2 p-3'}>
      <div className={compact ? 'hidden' : 'flex flex-shrink-0 flex-col gap-2'}>
        <div className="flex items-center justify-between">
          <span className="text-[length:var(--pc-text-xs)] font-semibold uppercase tracking-[0.15em] text-pc-text-muted">
            YouTube Player
          </span>
          <StatusPill label="Real playback — Volume linked, no real EQ path" tone="info" />
        </div>

        <div className="flex gap-2">
          <input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            placeholder="Search YouTube, or paste a video URL/ID"
            className="min-w-0 flex-1 rounded-[var(--pc-radius-sm)] border border-pc-panel-border bg-pc-bg-elevated px-3 py-1.5 text-[length:var(--pc-text-sm)] text-pc-text-primary placeholder:text-pc-text-muted focus:border-pc-turquoise-bright focus:outline-none"
            aria-label="Search YouTube or paste a video URL or ID"
          />
          <button
            onClick={handleSubmit}
            disabled={searching}
            className="flex flex-shrink-0 items-center gap-1.5 rounded-[var(--pc-radius-sm)] border border-pc-turquoise-bright/50 px-3 py-1.5 text-[length:var(--pc-text-xs)] font-semibold uppercase tracking-wide text-pc-turquoise-bright transition-colors hover:bg-pc-turquoise-bright/10 disabled:opacity-50"
          >
            <Search size={14} />
            {searching ? 'Searching…' : 'Go'}
          </button>
        </div>

        {error && <span className="text-[length:var(--pc-text-xs)] text-pc-status-danger">{error}</span>}

        {results.length > 0 && (
          <div className="flex flex-shrink-0 gap-2 overflow-x-auto pb-1">
            {results.map((result) => (
              <button
                key={result.videoId}
                onClick={() => playVideo(result.videoId)}
                title={result.title}
                className="flex w-24 flex-shrink-0 flex-col gap-1 rounded-[var(--pc-radius-sm)] text-left transition-opacity hover:opacity-80"
              >
                {result.thumbnailUrl ? (
                  <img src={result.thumbnailUrl} alt="" className="h-14 w-24 rounded-[var(--pc-radius-sm)] object-cover" />
                ) : (
                  <div className="h-14 w-24 rounded-[var(--pc-radius-sm)] bg-pc-bg-elevated" />
                )}
                <span className="line-clamp-2 text-[length:var(--pc-text-2xs)] leading-tight text-pc-text-secondary">
                  {result.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[var(--pc-radius-md)] bg-black">
        {/* Always mounted at this same position regardless of `compact` — the
            IFrame API replaces this node with an <iframe>, so it must never
            unmount/remount across re-renders or playback resets. */}
        <div ref={containerRef} className="h-full w-full" />
        {!videoId && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-[length:var(--pc-text-sm)] text-pc-text-muted">
            {compact ? 'Open Media to search' : 'Search for a video or paste a URL above to play it here'}
          </div>
        )}
      </div>
    </div>
  );
}
