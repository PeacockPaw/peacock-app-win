import { useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  Cable,
  CheckCircle2,
  Disc3,
  HardDrive,
  Loader2,
  MonitorSmartphone,
  Smartphone,
  Usb,
  Video,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMedia } from '../media/MediaContext';
import { EQ_PRESETS, MEDIA_SOURCES, type MediaSourceId, type OAuthConnectionStatus } from '../media/media.types';
import { isSpotifyConfigured } from '../media/spotifyAuth';
import { isYouTubeConfigured } from '../media/youtubeAuth';
import { NowPlayingCard } from '../components/NowPlayingCard';
import { SectionCard } from '../components/SectionCard';
import { SliderRow } from '../components/SliderRow';
import { MetricRow } from '../components/MetricRow';
import { ModeSelector } from '../components/ModeSelector';
import { StatusPill } from '../components/StatusPill';
import { MediaSlot } from '../media/MediaSlot';

const SOURCE_ICONS: Record<MediaSourceId, LucideIcon> = {
  bluetooth: Bluetooth,
  aux: Cable,
  usb: Usb,
  'android-auto': Smartphone,
  carplay: MonitorSmartphone,
  local: HardDrive,
  spotify: Disc3,
  youtube: Video,
};

function ConnectionBadge({ status }: { status: OAuthConnectionStatus }) {
  if (status === 'connected') return <CheckCircle2 size={12} color="var(--pc-status-ok)" />;
  if (status === 'connecting') return <Loader2 size={12} className="animate-spin" color="var(--pc-status-warn)" />;
  if (status === 'error') return <AlertTriangle size={12} color="var(--pc-status-danger)" />;
  return null;
}

export function MediaScreen() {
  const { state, setSource, setVolume, setFrontLevel, setRearLevel, setSubwooferLevel, setEqPreset, connectSpotify, disconnectSpotify, connectYouTube, disconnectYouTube } =
    useMedia();
  const [connecting, setConnecting] = useState(false);

  const { source, spotify, youtube, amplifier } = state;

  let nowPlaying = { title: 'No track info', subtitle: 'Placeholder — no real audio backend', artworkUrl: null as string | null };
  let action: React.ReactNode = null;

  if (source === 'spotify') {
    if (spotify.status === 'connected') {
      nowPlaying = spotify.trackTitle
        ? { title: spotify.trackTitle, subtitle: spotify.trackArtist ?? 'Unknown artist', artworkUrl: spotify.albumArtUrl }
        : { title: 'Nothing playing', subtitle: `Connected as ${spotify.profileName ?? 'Spotify user'}`, artworkUrl: spotify.profileImageUrl };
      action = (
        <button onClick={disconnectSpotify} className="text-left text-xs text-pc-text-muted underline decoration-dotted hover:text-pc-text-secondary">
          Disconnect Spotify
        </button>
      );
    } else if (spotify.status === 'connecting') {
      nowPlaying = { title: 'Connecting to Spotify…', subtitle: 'Waiting for login', artworkUrl: null };
    } else {
      nowPlaying = {
        title: 'Spotify not connected',
        subtitle: spotify.status === 'error' ? (spotify.error ?? 'Connection failed') : 'Real OAuth login — no audio output',
        artworkUrl: null,
      };
      action = (
        <button
          disabled={connecting}
          onClick={async () => {
            setConnecting(true);
            await connectSpotify();
            setConnecting(false);
          }}
          className="self-start rounded-full border border-pc-turquoise-bright/50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-pc-turquoise-bright transition-colors hover:bg-pc-turquoise-bright/10 disabled:opacity-50"
        >
          {isSpotifyConfigured() ? 'Connect Spotify' : 'Connect Spotify (not configured)'}
        </button>
      );
    }
  } else if (source === 'youtube') {
    if (youtube.status === 'connected') {
      nowPlaying = {
        title: youtube.channelName ?? 'Connected',
        subtitle: 'YouTube account connected — no audio output',
        artworkUrl: youtube.channelThumbnailUrl,
      };
      action = (
        <button onClick={disconnectYouTube} className="text-left text-xs text-pc-text-muted underline decoration-dotted hover:text-pc-text-secondary">
          Disconnect YouTube
        </button>
      );
    } else if (youtube.status === 'connecting') {
      nowPlaying = { title: 'Connecting to YouTube…', subtitle: 'Waiting for login', artworkUrl: null };
    } else {
      nowPlaying = {
        title: 'YouTube not connected',
        subtitle: youtube.status === 'error' ? (youtube.error ?? 'Connection failed') : 'Real OAuth login — no audio output',
        artworkUrl: null,
      };
      action = (
        <button
          disabled={connecting}
          onClick={async () => {
            setConnecting(true);
            await connectYouTube();
            setConnecting(false);
          }}
          className="self-start rounded-full border border-pc-turquoise-bright/50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-pc-turquoise-bright transition-colors hover:bg-pc-turquoise-bright/10 disabled:opacity-50"
        >
          {isYouTubeConfigured() ? 'Connect YouTube' : 'Connect YouTube (not configured)'}
        </button>
      );
    }
  }

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">Audio / Media</h1>
        <StatusPill label="Audio output: UI only, no backend" tone="warn" icon={AlertTriangle} dashed />
      </div>

      <div className="flex min-h-0 flex-1 gap-3">
        <div className="flex w-[280px] flex-shrink-0 flex-col gap-3">
          <NowPlayingCard title={nowPlaying.title} subtitle={nowPlaying.subtitle} artworkUrl={nowPlaying.artworkUrl} action={action} />

          <div className="grid flex-1 grid-cols-2 gap-2">
            {MEDIA_SOURCES.map((mediaSource) => {
              const Icon = SOURCE_ICONS[mediaSource.id];
              const active = mediaSource.id === source;
              const connStatus = mediaSource.id === 'spotify' ? spotify.status : mediaSource.id === 'youtube' ? youtube.status : undefined;
              return (
                <button
                  key={mediaSource.id}
                  onClick={() => setSource(mediaSource.id)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 transition-all duration-200"
                  style={{
                    borderColor: active ? 'var(--pc-turquoise-bright)' : 'var(--pc-panel-border)',
                    background: active ? 'var(--pc-panel-gloss)' : 'var(--pc-bg-elevated)',
                    color: active ? 'var(--pc-turquoise-bright)' : 'var(--pc-text-muted)',
                  }}
                >
                  <div className="relative">
                    <Icon size={18} />
                    {connStatus && (
                      <span className="absolute -right-1.5 -top-1.5">
                        <ConnectionBadge status={connStatus} />
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide">{mediaSource.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <SectionCard title="Volume &amp; Zones">
              {source === 'youtube' && (
                <p className="pb-1 text-[10px] leading-tight text-pc-text-muted">
                  Volume plays live on the YouTube player below — Front/Rear/Subwoofer stay placeholders (no amp yet).
                </p>
              )}
              <SliderRow label="Volume" value={state.volumePercent} min={0} max={100} unit="%" onChange={setVolume} />
              <SliderRow label="Front" value={state.frontLevelPercent} min={0} max={100} unit="%" onChange={setFrontLevel} />
              <SliderRow label="Rear" value={state.rearLevelPercent} min={0} max={100} unit="%" onChange={setRearLevel} />
              <SliderRow label="Subwoofer" value={state.subwooferLevelPercent} min={0} max={100} unit="%" onChange={setSubwooferLevel} />
            </SectionCard>

            <SectionCard title="Equalizer">
              <p className="pb-1 text-[10px] leading-tight text-pc-text-muted">
                Presets select and save now, ready for a real amp/DSP — no source here exposes an audio signal this
                app can filter yet, so picking one doesn't change sound.
              </p>
              <div className="py-1">
                <ModeSelector
                  options={EQ_PRESETS.map((preset) => ({ id: preset, label: preset }))}
                  value={state.eqPreset}
                  onChange={setEqPreset}
                  variant="pill"
                />
              </div>
            </SectionCard>
          </div>

          {source === 'youtube' ? (
            <MediaSlot />
          ) : (
            <SectionCard title="Amplifier Status (Placeholder)">
              <div className="grid grid-cols-3 gap-x-6">
                <MetricRow label="Connected" value={amplifier.connected ? 'Yes' : 'No'} />
                <MetricRow label="Temperature" value={amplifier.temperatureC} unit="°C" />
                <MetricRow label="Protect Mode" value={amplifier.protectMode ? 'Active' : 'Normal'} />
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}
