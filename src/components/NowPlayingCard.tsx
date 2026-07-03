import type { ReactNode } from 'react';
import { Music2 } from 'lucide-react';

interface NowPlayingCardProps {
  title: string;
  subtitle: string;
  artworkUrl: string | null;
  /** Extra contextual control area — e.g. a Connect/Disconnect button for Spotify/YouTube. */
  action?: ReactNode;
}

/** Presentational "now playing" card — the screen decides what title/subtitle/art to show per source. */
export function NowPlayingCard({ title, subtitle, artworkUrl, action }: NowPlayingCardProps) {
  return (
    <div className="pc-panel flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-pc-bg-elevated">
          {artworkUrl ? (
            <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <Music2 size={24} color="var(--pc-text-muted)" />
          )}
        </div>
        <div className="min-w-0">
          <div className="truncate text-base font-semibold text-pc-text-primary">{title}</div>
          <div className="truncate text-sm text-pc-text-secondary">{subtitle}</div>
        </div>
      </div>
      {action}
    </div>
  );
}
