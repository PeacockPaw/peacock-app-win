import type { EqPreset, MediaSourceId, MediaState } from './media.types';
import type { MediaProvider } from './MediaProvider';
import {
  clearStoredSpotifyTokens,
  fetchSpotifyNowPlaying,
  fetchSpotifyProfile,
  getValidSpotifyAccessToken,
  loginWithSpotifyPopup,
} from './spotifyAuth';
import { clearYouTubeAccessToken, fetchYouTubeChannel, requestYouTubeAccessToken } from './youtubeAuth';

const SPOTIFY_POLL_MS = 10_000;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function defaultState(): MediaState {
  return {
    source: 'bluetooth',
    volumePercent: 45,
    frontLevelPercent: 60,
    rearLevelPercent: 50,
    subwooferLevelPercent: 55,
    eqPreset: 'Flat',
    // Fixed placeholder — no real amplifier exists yet.
    amplifier: { connected: false, temperatureC: 32, protectMode: false },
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
    youtube: {
      status: 'disconnected',
      error: null,
      channelName: null,
      channelThumbnailUrl: null,
    },
  };
}

/**
 * Audio backend (volume/fader/EQ/amp) is pure local mock state — no real
 * DSP or amplifier exists. Spotify/YouTube connection state, in contrast,
 * comes from a REAL OAuth handshake (see spotifyAuth.ts / youtubeAuth.ts);
 * this provider just stores the result and re-fetches periodically.
 */
export class MockMediaProvider implements MediaProvider {
  private state: MediaState = defaultState();
  private listeners = new Set<(state: MediaState) => void>();
  private spotifyPollTimer: ReturnType<typeof setInterval> | null = null;

  start(): void {
    this.emit();
    void this.restoreSpotifySession();
  }

  stop(): void {
    if (this.spotifyPollTimer) clearInterval(this.spotifyPollTimer);
    this.spotifyPollTimer = null;
  }

  subscribe(listener: (state: MediaState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): MediaState {
    return this.state;
  }

  setSource(source: MediaSourceId): void {
    this.update({ source });
  }

  setVolume(percent: number): void {
    this.update({ volumePercent: clamp(percent, 0, 100) });
  }

  setFrontLevel(percent: number): void {
    this.update({ frontLevelPercent: clamp(percent, 0, 100) });
  }

  setRearLevel(percent: number): void {
    this.update({ rearLevelPercent: clamp(percent, 0, 100) });
  }

  setSubwooferLevel(percent: number): void {
    this.update({ subwooferLevelPercent: clamp(percent, 0, 100) });
  }

  setEqPreset(preset: EqPreset): void {
    this.update({ eqPreset: preset });
  }

  async connectSpotify(): Promise<void> {
    this.updateSpotify({ status: 'connecting', error: null });
    try {
      await loginWithSpotifyPopup();
      await this.loadSpotifyData();
      this.startSpotifyPolling();
    } catch (err) {
      this.updateSpotify({ status: 'error', error: (err as Error).message });
    }
  }

  disconnectSpotify(): void {
    clearStoredSpotifyTokens();
    if (this.spotifyPollTimer) {
      clearInterval(this.spotifyPollTimer);
      this.spotifyPollTimer = null;
    }
    this.updateSpotify({
      status: 'disconnected',
      error: null,
      profileName: null,
      profileImageUrl: null,
      trackTitle: null,
      trackArtist: null,
      albumArtUrl: null,
      isPlaying: null,
    });
  }

  async connectYouTube(): Promise<void> {
    this.updateYouTube({ status: 'connecting', error: null });
    try {
      const token = await requestYouTubeAccessToken();
      const channel = await fetchYouTubeChannel(token);
      this.updateYouTube({
        status: 'connected',
        error: null,
        channelName: channel.name,
        channelThumbnailUrl: channel.thumbnailUrl,
      });
    } catch (err) {
      this.updateYouTube({ status: 'error', error: (err as Error).message });
    }
  }

  disconnectYouTube(): void {
    clearYouTubeAccessToken();
    this.updateYouTube({ status: 'disconnected', error: null, channelName: null, channelThumbnailUrl: null });
  }

  private async restoreSpotifySession(): Promise<void> {
    try {
      const token = await getValidSpotifyAccessToken();
      if (!token) return;
      this.updateSpotify({ status: 'connecting', error: null });
      await this.loadSpotifyData();
      this.startSpotifyPolling();
    } catch {
      // No valid stored session — stay disconnected, not an error the user needs to see.
      this.updateSpotify({ status: 'disconnected', error: null });
    }
  }

  private async loadSpotifyData(): Promise<void> {
    const token = await getValidSpotifyAccessToken();
    if (!token) throw new Error('No Spotify session');
    const [profile, nowPlaying] = await Promise.all([fetchSpotifyProfile(token), fetchSpotifyNowPlaying(token)]);
    this.updateSpotify({
      status: 'connected',
      error: null,
      profileName: profile.displayName,
      profileImageUrl: profile.imageUrl,
      trackTitle: nowPlaying?.trackTitle ?? null,
      trackArtist: nowPlaying?.trackArtist ?? null,
      albumArtUrl: nowPlaying?.albumArtUrl ?? null,
      isPlaying: nowPlaying?.isPlaying ?? null,
    });
  }

  private startSpotifyPolling(): void {
    if (this.spotifyPollTimer) return;
    this.spotifyPollTimer = setInterval(() => {
      void this.loadSpotifyData().catch(() => {
        // A transient poll failure shouldn't flip a connected session to an error state.
      });
    }, SPOTIFY_POLL_MS);
  }

  private update(patch: Partial<MediaState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private updateSpotify(patch: Partial<MediaState['spotify']>): void {
    this.state = { ...this.state, spotify: { ...this.state.spotify, ...patch } };
    this.emit();
  }

  private updateYouTube(patch: Partial<MediaState['youtube']>): void {
    this.state = { ...this.state, youtube: { ...this.state.youtube, ...patch } };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}
