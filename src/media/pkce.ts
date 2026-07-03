/**
 * Authorization Code + PKCE helpers shared by `spotifyAuth.ts` and
 * `youtubeAuth.ts`'s Electron login path — both providers use the identical
 * PKCE mechanics (S256 code challenge), so this is the one place that math
 * lives rather than duplicating it per provider.
 */

export function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (const byte of bytes) str += String.fromCharCode(byte);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateCodeVerifier(): string {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const randomValues = crypto.getRandomValues(new Uint8Array(64));
  return Array.from(randomValues, (v) => possible[v % possible.length]).join('');
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64UrlEncode(digest);
}
