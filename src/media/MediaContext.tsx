import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { EqPreset, MediaSourceId, MediaState } from './media.types';
import type { MediaProvider } from './MediaProvider';
import { MockMediaProvider } from './mockMediaProvider';

const MediaProviderContext = createContext<MediaProvider | null>(null);

interface MediaProviderRootProps {
  provider?: MediaProvider;
  children: ReactNode;
}

const FALLBACK_STATE: MediaState = {
  source: 'bluetooth',
  volumePercent: 0,
  frontLevelPercent: 0,
  rearLevelPercent: 0,
  subwooferLevelPercent: 0,
  eqPreset: 'Flat',
  amplifier: { connected: false, temperatureC: 0, protectMode: false },
  spotify: {
    status: 'disconnected',
    error: null,
    profileName: null,
    profileImageUrl: null,
    trackTitle: null,
    trackArtist: null,
    albumArtUrl: null,
    isPlaying: null,
  },
  youtube: { status: 'disconnected', error: null, channelName: null, channelThumbnailUrl: null },
};

/** Wires a MediaProvider (mock today) into the React tree. */
export function MediaProviderRoot({ provider, children }: MediaProviderRootProps) {
  const instance = useMemo(() => provider ?? new MockMediaProvider(), [provider]);

  useEffect(() => {
    instance.start();
    return () => instance.stop();
  }, [instance]);

  return <MediaProviderContext.Provider value={instance}>{children}</MediaProviderContext.Provider>;
}

export interface UseMediaResult {
  state: MediaState;
  setSource: (source: MediaSourceId) => void;
  setVolume: (percent: number) => void;
  setFrontLevel: (percent: number) => void;
  setRearLevel: (percent: number) => void;
  setSubwooferLevel: (percent: number) => void;
  setEqPreset: (preset: EqPreset) => void;
  connectSpotify: () => Promise<void>;
  disconnectSpotify: () => void;
  connectYouTube: () => Promise<void>;
  disconnectYouTube: () => void;
}

/** Live media state plus every setter/connect action the Media screen uses. */
export function useMedia(): UseMediaResult {
  const provider = useContext(MediaProviderContext);
  const [state, setState] = useState<MediaState>(() => provider?.getState() ?? FALLBACK_STATE);

  useEffect(() => {
    if (!provider) return;
    return provider.subscribe(setState);
  }, [provider]);

  if (!provider) {
    throw new Error('useMedia() must be used within a <MediaProviderRoot>');
  }

  return {
    state,
    setSource: (source) => provider.setSource(source),
    setVolume: (percent) => provider.setVolume(percent),
    setFrontLevel: (percent) => provider.setFrontLevel(percent),
    setRearLevel: (percent) => provider.setRearLevel(percent),
    setSubwooferLevel: (percent) => provider.setSubwooferLevel(percent),
    setEqPreset: (preset) => provider.setEqPreset(preset),
    connectSpotify: () => provider.connectSpotify(),
    disconnectSpotify: () => provider.disconnectSpotify(),
    connectYouTube: () => provider.connectYouTube(),
    disconnectYouTube: () => provider.disconnectYouTube(),
  };
}
