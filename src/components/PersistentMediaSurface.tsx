import type { CSSProperties } from 'react';
import { useMediaSurface } from '../media/MediaSurfaceContext';
import { useMedia } from '../media/MediaContext';
import { isElectron } from '../app/electron';
import { YouTubeEmbed } from './YouTubeEmbed';
import { YouTubePlayer } from './YouTubePlayer';

/**
 * Hosts the actual YouTube player — `YouTubeEmbed`'s `<webview>` in
 * Electron, `YouTubePlayer`'s IFrame in a plain browser — mounted exactly
 * once, in `AppShell`, so it is never unmounted by route changes. Playback
 * keeps running when you navigate to another screen; only its on-screen
 * position/size changes:
 *  - On the Media screen (with YouTube selected): sized and positioned to
 *    exactly cover `MediaSlot`'s placeholder via `useMediaSurface()`.
 *  - Anywhere else, while YouTube is the active source: shrinks to a small
 *    persistent mini-player in the bottom-right corner (`compact` mode).
 *  - Anywhere else, with a different source selected: hidden entirely
 *    (still mounted, still playing — just not shown).
 *
 * Which of `YouTubeEmbed`/`YouTubePlayer` renders is decided once by
 * `isElectron()`, a constant for the lifetime of the app — it never
 * flips mid-session, so this never swaps component types under React,
 * only the wrapping `<div>`'s style and the `compact` prop change.
 */
export function PersistentMediaSurface() {
  const { slotRect } = useMediaSurface();
  const { state } = useMedia();

  const isYouTubeActive = state.source === 'youtube';
  const onMediaScreen = isYouTubeActive && slotRect !== null;

  const style: CSSProperties = !isYouTubeActive
    ? { position: 'fixed', top: 0, left: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none', zIndex: -1 }
    : onMediaScreen && slotRect
      ? { position: 'fixed', top: slotRect.top, left: slotRect.left, width: slotRect.width, height: slotRect.height, zIndex: 20 }
      : { position: 'fixed', bottom: 88, right: 16, width: 168, height: 100, zIndex: 40 };

  return (
    <div
      style={style}
      className={onMediaScreen ? 'overflow-hidden rounded-[var(--pc-radius-md)]' : 'overflow-hidden rounded-[var(--pc-radius-md)] shadow-2xl'}
    >
      {isElectron() ? (
        <YouTubeEmbed compact={!onMediaScreen} volumePercent={state.volumePercent} />
      ) : (
        <YouTubePlayer compact={!onMediaScreen} volumePercent={state.volumePercent} />
      )}
    </div>
  );
}
