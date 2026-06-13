"use client";

/**
 * Auth-aware right side of the landing nav. Shows "Log in" + "Get started" for
 * signed-out visitors, or "Account" + "Open the chat" once signed in. Kept as a
 * small client island so the landing page itself can stay a server component.
 */

import Link from "next/link";

import { useAuth } from "../lib/auth";

export default function LandingAuthLinks() {
  const { status, user } = useAuth();

  const pill =
    "group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm text-[var(--ink)] backdrop-blur-sm transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]";

  if (status === "authenticated") {
    return (
      <div className="flex items-center gap-2.5">
        <Link href="/account" className="hidden text-sm text-[var(--muted)] transition hover:text-[var(--ink-strong)] sm:inline">
          {user?.email}
        </Link>
        <Link href="/chat" className={pill}>
          Open the chat
          <span className="transition group-hover:translate-x-0.5">→</span>
        </Link>
      </div>
    );
  }

  // Render the same shell during loading and when signed out (avoids a flash);
  // the links work regardless and the chat guard handles redirects.
  return (
    <div className="flex items-center gap-2.5">
      <Link
        href="/login"
        className="text-sm text-[var(--muted)] transition hover:text-[var(--ink-strong)]"
      >
        Log in
      </Link>
      <Link href="/register" className={pill}>
        Get started
        <span className="transition group-hover:translate-x-0.5">→</span>
      </Link>
    </div>
  );
}
