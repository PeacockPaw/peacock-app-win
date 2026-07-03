import type { EqPreset, MediaSourceId, MediaState } from './media.types';

/**
 * Contract every media control source implements. Mirrors `LightingProvider`
 * (has write methods, since none of this is safety-critical), but adds
 * `connectSpotify`/`connectYouTube` for the two channels that perform a
 * REAL OAuth handshake against an external API rather than just updating
 * local state — see `spotifyAuth.ts` / `youtubeAuth.ts`.
 */
export interface MediaProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (state: MediaState) => void): () => void;
  getState(): MediaState;

  setSource(source: MediaSourceId): void;
  setVolume(percent: number): void;
  setFrontLevel(percent: number): void;
  setRearLevel(percent: number): void;
  setSubwooferLevel(percent: number): void;
  setEqPreset(preset: EqPreset): void;

  connectSpotify(): Promise<void>;
  disconnectSpotify(): void;
  connectYouTube(): Promise<void>;
  disconnectYouTube(): void;
}
