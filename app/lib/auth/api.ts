/**
 * Typed wrappers over the backend auth endpoints (fastapi-users).
 *
 * These are the *raw* network calls — token storage, refresh-on-401, and React
 * state live in `AuthProvider`. Each call throws `ApiError` with a
 * human-readable message on failure, translating fastapi-users' machine codes
 * (e.g. `LOGIN_BAD_CREDENTIALS`) into something a user can read.
 */

import { API_BASE } from "../config";
import type { EnabledProviders, OAuthProvider, TokenPair, User } from "./types";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

// fastapi-users returns error codes as `detail`; map the common ones to copy.
const MESSAGES: Record<string, string> = {
  LOGIN_BAD_CREDENTIALS: "Incorrect email or password.",
  LOGIN_USER_NOT_VERIFIED: "Please verify your email address before signing in.",
  REGISTER_USER_ALREADY_EXISTS: "An account with this email already exists.",
  REGISTER_INVALID_PASSWORD: "That password doesn't meet the requirements.",
  RESET_PASSWORD_BAD_TOKEN: "This reset link is invalid or has expired.",
  VERIFY_USER_BAD_TOKEN: "This verification link is invalid or has expired.",
  UPDATE_USER_EMAIL_ALREADY_EXISTS: "That email is already in use.",
  UPDATE_USER_INVALID_PASSWORD: "That password doesn't meet the requirements.",
};

/** Turn a non-2xx response into an ApiError with the friendliest message we can
 *  extract from fastapi-users' several error shapes. */
async function toError(res: Response): Promise<ApiError> {
  let detail: unknown = null;
  try {
    const body = await res.json();
    detail = body?.detail ?? body;
  } catch {
    /* non-JSON body */
  }

  // 429: the backend rate limiter sends a ready-to-show sentence (not a CODE),
  // so surface it verbatim rather than running it through humanize().
  if (res.status === 429) {
    const msg =
      typeof detail === "string" && detail
        ? detail
        : "Too many requests — please wait a moment and try again.";
    return new ApiError(msg, 429, "RATE_LIMITED");
  }

  // Shape 1: detail is a string code -> "LOGIN_BAD_CREDENTIALS".
  if (typeof detail === "string") {
    return new ApiError(MESSAGES[detail] ?? humanize(detail), res.status, detail);
  }
  // Shape 2: detail is {code, reason} -> password-policy failures.
  if (detail && typeof detail === "object" && "reason" in detail) {
    const code = (detail as { code?: string }).code;
    const reason = String((detail as { reason?: unknown }).reason ?? "");
    return new ApiError(
      reason || MESSAGES[code ?? ""] || "Request failed.",
      res.status,
      code,
    );
  }
  // Shape 3: 422 validation -> detail is an array of {msg, loc}.
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    return new ApiError(first?.msg ?? "Invalid input.", res.status);
  }
  return new ApiError(`Request failed (${res.status}).`, res.status);
}

function humanize(code: string): string {
  // Fallback for unmapped codes: "REGISTER_FOO_BAR" -> "Register foo bar".
  const s = code.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw await toError(res);
  return res.json() as Promise<T>;
}

// --- Endpoints ---------------------------------------------------------------

/** POST /auth/jwt/login — OAuth2 password form (username = email). */
export async function login(email: string, password: string): Promise<TokenPair> {
  const body = new URLSearchParams({ username: email, password });
  const res = await fetch(`${API_BASE}/auth/jwt/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return json<TokenPair>(res);
}

/** POST /auth/register — create a new user. */
export async function register(email: string, password: string): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return json<User>(res);
}

/** POST /auth/jwt/refresh — exchange a refresh token for a fresh pair. */
export async function refresh(refreshToken: string): Promise<TokenPair> {
  const res = await fetch(`${API_BASE}/auth/jwt/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  return json<TokenPair>(res);
}

/** POST /auth/forgot-password — always 202, even for unknown emails. */
export async function forgotPassword(email: string): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw await toError(res);
}

/** POST /auth/reset-password — set a new password from an emailed token. */
export async function resetPassword(token: string, password: string): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  if (!res.ok) throw await toError(res);
}

/** GET /auth/providers — which social logins are configured. */
export async function getProviders(): Promise<EnabledProviders> {
  const res = await fetch(`${API_BASE}/auth/providers`);
  return json<EnabledProviders>(res);
}

/** GET /auth/{provider}/authorize — returns the provider's consent URL. */
export async function getOAuthAuthorizeUrl(
  provider: OAuthProvider,
): Promise<string> {
  // credentials:include so the CSRF/state cookie the backend sets round-trips
  // to the callback (requires a non-wildcard FRONTEND_URL / CORS credentials).
  const res = await fetch(`${API_BASE}/auth/${provider}/authorize`, {
    credentials: "include",
  });
  const data = await json<{ authorization_url: string }>(res);
  return data.authorization_url;
}
