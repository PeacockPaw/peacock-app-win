import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

/**
 * Lets `MediaScreen` (which unmounts/remounts on every navigation, like any
 * routed screen) tell `PersistentMediaSurface` (mounted once in `AppShell`,
 * never unmounted) where it should visually appear right now. The actual
 * player — `YouTubeEmbed`'s `<webview>` or `YouTubePlayer`'s IFrame — lives
 * in `PersistentMediaSurface` permanently, so navigating to another screen
 * never destroys/recreates it and playback keeps going; only its on-screen
 * position changes (full "in the Media screen" size, or a small persistent
 * mini-player elsewhere).
 */
export interface MediaSlotRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface MediaSurfaceContextValue {
  slotRect: MediaSlotRect | null;
  setSlotRect: (rect: MediaSlotRect | null) => void;
}

const MediaSurfaceContext = createContext<MediaSurfaceContextValue | null>(null);

export function MediaSurfaceProvider({ children }: { children: ReactNode }) {
  const [slotRect, setSlotRect] = useState<MediaSlotRect | null>(null);
  const value = useMemo(() => ({ slotRect, setSlotRect }), [slotRect]);
  return <MediaSurfaceContext.Provider value={value}>{children}</MediaSurfaceContext.Provider>;
}

export function useMediaSurface(): MediaSurfaceContextValue {
  const ctx = useContext(MediaSurfaceContext);
  if (!ctx) throw new Error('useMediaSurface() must be used within a <MediaSurfaceProvider>');
  return ctx;
}
