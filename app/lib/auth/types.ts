/**
 * Types mirroring the backend auth contract (fastapi-users).
 *
 * `User` matches `schemas.UserRead` (server/auth/schemas.py); `TokenPair`
 * matches the `{access_token, refresh_token, token_type}` returned by the login
 * and refresh endpoints.
 */

export type User = {
  id: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  is_verified: boolean;
};

export type TokenPair = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

/** Which OAuth providers the backend has credentials for (GET /auth/providers). */
export type EnabledProviders = {
  google: boolean;
  github: boolean;
};

export type OAuthProvider = "google" | "github";

/** High-level auth lifecycle state used to gate the UI. */
export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
