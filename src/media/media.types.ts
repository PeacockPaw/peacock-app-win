/**
 * Data model for the Audio/Media screen. Mirrors the role `lighting.types.ts`
 * and `telemetry.types.ts` play for their subsystems: the single typed shape
 * every media provider produces, and every screen reads via `useMedia()`.
 *
 * Split deliberately in two halves:
 *  - Audio backend (volume, fader/zone levels, EQ, amplifier) — pure mock
 *    placeholder, same as every other cockpit subsystem. No real DSP or
 *    amplifier exists yet.
 *  - Spotify/YouTube "connection" — a REAL OAuth handshake against each
 *    service's own API, proving genuine connectivity, entirely separate
 *    from audio output. Connecting an account does not route any audio
 *    through this app or the car's speakers.
 */

export type MediaSourceId =
  | 'bluetooth'
  | 'aux'
  | 'usb'
  | 'android-auto'
  | 'carplay'
  | 'local'
  | 'spotify'
  | 'youtube';

export interface MediaSource {
  id: MediaSourceId;
  name: string;
  /** True for sources with a real (non-audio) connection this app can establish — Spotify/YouTube. */
  connectable: boolean;
}

export const MEDIA_SOURCES: MediaSource[] = [
  { id: 'bluetooth', name: 'Bluetooth', connectable: false },
  { id: 'aux', name: 'AUX', connectable: false },
  { id: 'usb', name: 'USB', connectable: false },
  { id: 'android-auto', name: 'Android Auto', connectable: false },
  { id: 'carplay', name: 'CarPlay', connectable: false },
  { id: 'local', name: 'Local Media', connectable: false },
  { id: 'spotify', name: 'Spotify', connectable: true },
  { id: 'youtube', name: 'YouTube', connectable: true },
];

export type EqPreset = 'Flat' | 'Bass Boost' | 'Vocal' | 'Rock' | 'Custom';

export const EQ_PRESETS: EqPreset[] = ['Flat', 'Bass Boost', 'Vocal', 'Rock', 'Custom'];

/** Fixed placeholder amplifier readout — no real amplifier exists yet. */
export interface AmplifierPlaceholder {
  connected: boolean;
  temperatureC: number;
  protectMode: boolean;
}

export type OAuthConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface SpotifyConnectionState {
  status: OAuthConnectionStatus;
  error: string | null;
  profileName: string | null;
  profileImageUrl: string | null;
  trackTitle: string | null;
  trackArtist: string | null;
  albumArtUrl: string | null;
  isPlaying: boolean | null;
}

export interface YouTubeConnectionState {
  status: OAuthConnectionStatus;
  error: string | null;
  channelName: string | null;
  channelThumbnailUrl: string | null;
}

export interface MediaState {
  source: MediaSourceId;
  volumePercent: number;
  frontLevelPercent: number;
  rearLevelPercent: number;
  subwooferLevelPercent: number;
  eqPreset: EqPreset;
  amplifier: AmplifierPlaceholder;
  spotify: SpotifyConnectionState;
  youtube: YouTubeConnectionState;
}
