"use client";

/**
 * OAuth landing page.
 *
 * After Google/GitHub sign-in the backend (OAuthRedirectBackend) 302s the
 * browser here with the tokens in the URL *fragment*:
 *   /auth/callback#access_token=...&refresh_token=...
 * We read them, persist them, scrub the URL so the tokens don't linger in
 * history, then load the user and continue into the app.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AuthShell, FormAlert, Spinner } from "../../components/auth-ui";
import { useAuth } from "../../lib/auth";
import { setTokens } from "../../lib/auth/storage";

export default function OAuthCallbackPage() {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // Strict Mode runs effects twice in dev; guard so we only consume the hash once.
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    // All state updates happen inside this async flow (never synchronously in
    // the effect body) so we don't trigger cascading renders.
    async function complete() {
      const hash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : "";
      const params = new URLSearchParams(hash);
      const access = params.get("access_token");
      const refresh = params.get("refresh_token");

      if (!access || !refresh) {
        setError("Sign-in didn't complete — no tokens were returned.");
        return;
      }

      setTokens({ access_token: access, refresh_token: refresh });
      // Remove the fragment from the address bar / history entry.
      window.history.replaceState(null, "", window.location.pathname);

      try {
        await refreshUser();
        router.replace("/chat");
      } catch {
        setError("Signed in, but we couldn't load your account.");
      }
    }

    void complete();
  }, [refreshUser, router]);

  return (
    <AuthShell title="Signing you in…" subtitle="One moment while we finish up.">
      {error ? (
        <div className="flex flex-col gap-4">
          <FormAlert>{error}</FormAlert>
          <Link
            href="/login"
            className="text-center text-sm text-[var(--star)] hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3 py-4 text-[var(--muted)]">
          <Spinner dark={false} />
          Completing sign-in…
        </div>
      )}
    </AuthShell>
  );
}
