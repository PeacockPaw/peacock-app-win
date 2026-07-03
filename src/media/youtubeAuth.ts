/**
 * Real YouTube/Google OAuth — two different mechanics depending on where
 * the app is running:
 *
 *  - **Plain browser**: Google Identity Services (GIS), the official
 *    client-side token flow for public clients (no secret needed). Requires
 *    this app's origin registered as an Authorized JavaScript origin in the
 *    Google Cloud Console OAuth client. The access token is short-lived
 *    (~1 hour) and kept in memory only for this session — GIS's
 *    implicit-style token client doesn't issue a refresh token, so
 *    reconnecting after a reload is expected and simple.
 *  - **Electron**: a proper Authorization Code + PKCE flow (see `pkce.ts`)
 *    through the real system browser (`window.electronAPI.openExternalAuth`)
 *    instead of GIS's own popup. GIS's popup is a library-managed Electron
 *    window under the hood in this context, which can hit the same
 *    "embedded browser" sign-in block Google applies elsewhere (see
 *    `YouTubeEmbed.tsx`) — routing through the real system browser avoids
 *    that entirely rather than working around it. See
 *    `docs/ARCHITECTURE.md`'s "Desktop shell (Electron)" section.
 *
 * Both require `VITE_GOOGLE_CLIENT_ID` to be set (see `.env.local.example`).
 */
import { isElectron } from '../app/electron';
import { generateCodeChallenge, generateCodeVerifier } from './pkce';

const GIS_SCRIPT_ID = 'google-identity-services-script';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';
const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
/** Electron uses a dedicated loopback port + path so the system browser's redirect reaches our app. */
const ELECTRON_LOOPBACK_PORT = 5176;
const ELECTRON_LOOPBACK_PATH = '/google-callback';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleTokenClient {
  requestAccessToken: () => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleAccountsOAuth2 } };
  }
}

export interface YouTubeChannel {
  name: string | null;
  thumbnailUrl: string | null;
}

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  thumbnailUrl: string | null;
}

interface YouTubeSearchApiItem {
  id?: { videoId?: string };
  snippet?: { title?: string; thumbnails?: { default?: { url?: string } } };
}

export function isYouTubeConfigured(): boolean {
  return Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
}

/**
 * The GIS access token, cached in memory only for the current tab session —
 * there's no refresh token (see file header), so this is deliberately not
 * persisted to storage. `YouTubePlayer`'s search feature reads this via
 * `getYouTubeAccessToken()` rather than going through `MediaProvider`, since
 * search is a "real capability" concern like the connection itself, not
 * mock provider state.
 */
let cachedAccessToken: string | null = null;

export function getYouTubeAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearYouTubeAccessToken(): void {
  cachedAccessToken = null;
}

function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById(GIS_SCRIPT_ID)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
    document.head.appendChild(script);
  });
}

/**
 * Authorization Code + PKCE via the real system browser, for Electron.
 * Google's token endpoint accepts a secret-less exchange for PKCE requests,
 * but this depends on the OAuth Client being a type Google treats as a
 * public/native client for that purpose — if the token exchange fails
 * complaining about a missing client secret, create a separate OAuth Client
 * of type "Desktop app" in Google Cloud Console for this flow specifically
 * (see README's Spotify/YouTube setup section).
 */
async function requestYouTubeAccessTokenElectron(clientId: string): Promise<string> {
  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);
  const redirectUri = `http://localhost:${ELECTRON_LOOPBACK_PORT}${ELECTRON_LOOPBACK_PATH}`;

  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', SCOPE);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('code_challenge', challenge);

  const params = await window.electronAPI!.openExternalAuth(
    authUrl.toString(),
    ELECTRON_LOOPBACK_PORT,
    ELECTRON_LOOPBACK_PATH,
  );
  if (params.error) throw new Error(`YouTube login failed: ${params.error}`);

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });
  const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(
      `Google token exchange failed (${res.status})${detail ? `: ${detail}` : ''} — if this mentions a missing client secret, this Client ID may need to be a "Desktop app" type OAuth client for this flow; see README.`,
    );
  }
  const data = await res.json();
  cachedAccessToken = data.access_token;
  return data.access_token;
}

/** Opens Google's account picker/consent popup and resolves with a real access token. */
export async function requestYouTubeAccessToken(): Promise<string> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('Google Client ID not configured — set VITE_GOOGLE_CLIENT_ID in .env.local');
  }

  if (isElectron()) {
    return requestYouTubeAccessTokenElectron(clientId);
  }

  await loadGisScript();
  if (!window.google) throw new Error('Google Identity Services failed to load');

  return new Promise<string>((resolve, reject) => {
    const tokenClient = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error ?? 'YouTube login failed'));
        } else {
          cachedAccessToken = response.access_token;
          resolve(response.access_token);
        }
      },
    });
    tokenClient.requestAccessToken();
  });
}

export async function fetchYouTubeChannel(accessToken: string): Promise<YouTubeChannel> {
  const res = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`YouTube channel request failed (${res.status})`);
  const data = await res.json();
  const snippet = data.items?.[0]?.snippet;
  return {
    name: snippet?.title ?? null,
    thumbnailUrl: snippet?.thumbnails?.default?.url ?? null,
  };
}

/**
 * Real YouTube search via the Data API's search.list endpoint, authenticated
 * with the same access token `connectYouTube()` obtains — no separate API
 * key needed. This is what lets `YouTubePlayer` browse by title instead of
 * only accepting a pasted URL; it requires being connected (a valid token),
 * since search.list needs at least some form of authenticated/keyed request.
 */
export async function searchYouTubeVideos(accessToken: string, query: string): Promise<YouTubeSearchResult[]> {
  const params = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '8', q: query });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error('YouTube session expired — disconnect and reconnect YouTube, then search again.');
    throw new Error(`YouTube search failed (${res.status})`);
  }
  const data = (await res.json()) as { items?: YouTubeSearchApiItem[] };
  return (data.items ?? [])
    .map((item) => ({
      videoId: item.id?.videoId ?? '',
      title: item.snippet?.title ?? 'Untitled',
      thumbnailUrl: item.snippet?.thumbnails?.default?.url ?? null,
    }))
    .filter((result) => result.videoId.length > 0);
}
