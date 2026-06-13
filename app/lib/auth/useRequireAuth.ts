"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "./AuthProvider";
import type { AuthStatus } from "./types";

/**
 * Client-side route guard. Redirects to `/login` once we know the visitor is
 * unauthenticated, preserving where they were headed via `?next=`. Returns the
 * current status so the page can render a loading state while we resolve it.
 *
 * (Bearer tokens live in localStorage, not cookies, so middleware can't see
 * them — gating has to happen on the client.)
 */
export function useRequireAuth(): AuthStatus {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      const next = encodeURIComponent(pathname ?? "/");
      router.replace(`/login?next=${next}`);
    }
  }, [status, router, pathname]);

  return status;
}
