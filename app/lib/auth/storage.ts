/**
 * Token persistence.
 *
 * The backend authenticates with bearer tokens (not httpOnly cookies), so the
 * SPA has to hold them somewhere the JS can read. localStorage is the pragmatic
 * choice: it survives reloads and is reachable from the fetch layer. The
 * trade-off is XSS exposure — a script injection could read the tokens — which
 * we mitigate by keeping access tokens short-lived (15 min) and never rendering
 * untrusted HTML. For a higher security bar, move to httpOnly refresh cookies on
 * the backend.
 *
 * All accessors are SSR-safe: on the server `window` is undefined and they
 * no-op / return null, so importing this module never throws during prerender.
 */

import type { TokenPair } from "./types";

const ACCESS_KEY = "tutorai.access_token";
const REFRESH_KEY = "tutorai.refresh_token";

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

export function getAccessToken(): string | null {
  if (!hasWindow()) return null;
  return window.localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (!hasWindow()) return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function setTokens(pair: Pick<TokenPair, "access_token" | "refresh_token">): void {
  if (!hasWindow()) return;
  window.localStorage.setItem(ACCESS_KEY, pair.access_token);
  window.localStorage.setItem(REFRESH_KEY, pair.refresh_token);
}

export function clearTokens(): void {
  if (!hasWindow()) return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

/** localStorage key for the refresh token — exported so the provider can watch
 *  `storage` events and sync logout/login across browser tabs. */
export const REFRESH_TOKEN_KEY = REFRESH_KEY;
