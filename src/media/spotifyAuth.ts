/**
 * Real Spotify OAuth (Authorization Code with PKCE) — the flow Spotify's own
 * docs recommend for a public client with no backend to hold a secret. No
 * client secret is used or needed. Requires `VITE_SPOTIFY_CLIENT_ID` to be
 * set (see `.env.local.example`).
 *
 * Two different login mechanics depending on where the app is running (see
 * `loginWithSpotifyPopup()`):
 *  - Plain browser: a popup landing on the static `public/spotify-callback.html`.
 *  - Electron: the system's real default browser (via `shell.openExternal`,
 *    exposed through `window.electronAPI`), with the redirect coming back
 *    over a local loopback server — this is what lets Spotify's OAuth
 *    complete from a genuine browser instead of an Electron-controlled
 *    window, and is the standard pattern for native/desktop apps (RFC 8252).
 *    See `docs/ARCHITECTURE.md`'s "Desktop shell (Electron)" section.
 */
import { isElectron } from '../app/electron';
import { generateCodeChallenge, generateCodeVerifier } from './pkce';

const AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize';
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const SCOPES = 'user-read-currently-playing user-read-playback-state user-read-email user-read-private';
const STORAGE_KEY = 'peacock-cockpit.spotify.tokens';

interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface SpotifyProfile {
  displayName: string | null;
  imageUrl: string | null;
}

export interface SpotifyNowPlaying {
  isPlaying: boolean;
  trackTitle: string | null;
  trackArtist: string | null;
  albumArtUrl: string | null;
}

export function isSpotifyConfigured(): boolean {
  return Boolean(import.meta.env.VITE_SPOTIFY_CLIENT_ID);
}

/** Electron uses a dedicated loopback port + path so the system browser's redirect reaches our app. */
const ELECTRON_LOOPBACK_PORT = 5175;
const ELECTRON_LOOPBACK_PATH = '/spotify-callback';

function getRedirectUri(): string {
  if (isElectron()) return `http://localhost:${ELECTRON_LOOPBACK_PORT}${ELECTRON_LOOPBACK_PATH}`;
  return new URL('spotify-callback.html', window.location.origin).toString();
}

function readStoredTokens(): StoredTokens | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredTokens) : null;
  } catch {
    return null;
  }
}

function writeStoredTokens(tokens: StoredTokens): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

export function clearStoredSpotifyTokens(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Opens Spotify's login in a popup and resolves once the user completes it.
 * The popup lands on the static `public/spotify-callback.html`, which posts
 * the auth code back to this window via `postMessage` and closes itself —
 * no full-page redirect/reload of this app.
 */
export async function loginWithSpotifyPopup(): Promise<void> {
  const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
  if (!clientId) {
    throw new Error('Spotify Client ID not configured — set VITE_SPOTIFY_CLIENT_ID in .env.local');
  }

  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);
  const state = crypto.randomUUID();
  const redirectUri = getRedirectUri();

  sessionStorage.setItem('spotify_pkce_verifier', verifier);
  sessionStorage.setItem('spotify_pkce_state', state);

  const authUrl = new URL(AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', SCOPES);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('state', state);

  let code: string;
  if (isElectron()) {
    // Real system browser (Chrome/Edge/whatever the user has), not an Electron-controlled
    // window — Spotify's login has no reason to treat this any differently from a normal
    // browser sign-in, unlike the YouTube <webview> case where Google actively fingerprints
    // embedded browsers. The redirect comes back over a loopback server in electron/main.ts.
    const params = await window.electronAPI!.openExternalAuth(
      authUrl.toString(),
      ELECTRON_LOOPBACK_PORT,
      ELECTRON_LOOPBACK_PATH,
    );
    if (params.error) throw new Error(`Login failed: ${params.error}`);
    code = params.code!;
  } else {
    const popup = window.open(authUrl.toString(), 'spotify-login', 'width=460,height=730');
    if (!popup) throw new Error('Popup blocked — allow popups for this site to connect Spotify');
    const result = await waitForOAuthMessage(popup, 'spotify-oauth');
    code = result.code;
  }

  const expectedState = sessionStorage.getItem('spotify_pkce_state');
  sessionStorage.removeItem('spotify_pkce_state');
  const storedVerifier = sessionStorage.getItem('spotify_pkce_verifier');
  sessionStorage.removeItem('spotify_pkce_verifier');

  if (!storedVerifier) throw new Error('Missing PKCE verifier — try connecting again');

  await exchangeCodeForTokens(code, storedVerifier, redirectUri, clientId, expectedState);
}

function waitForOAuthMessage(
  popup: Window,
  source: string,
): Promise<{ code: string; state: string | null }> {
  return new Promise((resolve, reject) => {
    const timer = setInterval(() => {
      if (popup.closed) {
        cleanup();
        reject(new Error('Login window closed before completing'));
      }
    }, 500);

    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (!event.data || event.data.source !== source) return;
      cleanup();
      if (event.data.error) {
        reject(new Error(`Login failed: ${event.data.error}`));
      } else {
        resolve({ code: event.data.code, state: event.data.state });
      }
    }

    function cleanup() {
      clearInterval(timer);
      window.removeEventListener('message', handleMessage);
    }

    window.addEventListener('message', handleMessage);
  });
}

async function exchangeCodeForTokens(
  code: string,
  verifier: string,
  redirectUri: string,
  clientId: string,
  expectedState: string | null,
): Promise<void> {
  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`Spotify token exchange failed (${res.status})`);
  const data = await res.json();

  writeStoredTokens({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 30_000,
  });

  void expectedState;
}

async function refreshAccessToken(refreshToken: string, clientId: string): Promise<StoredTokens> {
  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`Spotify token refresh failed (${res.status})`);
  const data = await res.json();
  const tokens: StoredTokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000 - 30_000,
  };
  writeStoredTokens(tokens);
  return tokens;
}

/** Returns a valid access token from storage (refreshing if needed), or null if never connected. */
export async function getValidSpotifyAccessToken(): Promise<string | null> {
  const stored = readStoredTokens();
  if (!stored) return null;
  if (Date.now() < stored.expiresAt) return stored.accessToken;

  const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
  if (!clientId) return null;
  const refreshed = await refreshAccessToken(stored.refreshToken, clientId);
  return refreshed.accessToken;
}

export async function fetchSpotifyProfile(accessToken: string): Promise<SpotifyProfile> {
  const res = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Spotify profile request failed (${res.status})`);
  const data = await res.json();
  return {
    displayName: data.display_name ?? null,
    imageUrl: data.images?.[0]?.url ?? null,
  };
}

export async function fetchSpotifyNowPlaying(accessToken: string): Promise<SpotifyNowPlaying | null> {
  const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error(`Spotify now-playing request failed (${res.status})`);
  const data = await res.json();
  if (!data || !data.item) return null;
  return {
    isPlaying: Boolean(data.is_playing),
    trackTitle: data.item.name ?? null,
    trackArtist: data.item.artists?.map((a: { name: string }) => a.name).join(', ') ?? null,
    albumArtUrl: data.item.album?.images?.[0]?.url ?? null,
  };
}
