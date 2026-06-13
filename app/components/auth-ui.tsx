"use client";

/**
 * Presentational building blocks shared by the login / register / account /
 * reset pages, styled to match the cosmic look of the landing and chat screens.
 */

import { useEffect, useState } from "react";
import Link from "next/link";

import Brand from "./Brand";
import SpaceBackdrop from "./SpaceBackdrop";
import {
  getOAuthAuthorizeUrl,
  getProviders,
  type EnabledProviders,
  type OAuthProvider,
} from "../lib/auth";

/** Full-page centered card used by every auth screen. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main
      className="relative isolate flex min-h-dvh flex-1 flex-col font-sans"
      style={{
        background:
          "radial-gradient(120% 90% at 50% -10%, var(--nebula) 0%, var(--space-1) 38%, var(--space-0) 76%)",
        color: "var(--ink)",
      }}
    >
      <SpaceBackdrop variant="calm" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-8">
        <Brand href="/" />
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm text-[var(--ink)] backdrop-blur-sm transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]"
        >
          <span className="transition group-hover:-translate-x-0.5">←</span>
          Home
        </Link>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 backdrop-blur-sm sm:p-8">
          <h1 className="font-serif text-3xl text-[var(--ink-strong)]">{title}</h1>
          {subtitle && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{subtitle}</p>
          )}
          <div className="mt-7">{children}</div>
        </div>
        {footer && (
          <p className="mt-6 text-center text-sm text-[var(--muted)]">{footer}</p>
        )}
      </div>
    </main>
  );
}

/** Labeled text input. */
export function Field({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
        {label}
      </span>
      <input
        {...props}
        className="w-full rounded-xl border border-white/12 bg-white/[0.05] px-4 py-2.5 text-[var(--ink-strong)] placeholder:text-[var(--muted)]/70 transition focus:border-[#ffc98766] focus:outline-none disabled:opacity-50"
      />
      {hint && <span className="mt-1.5 block text-xs text-[var(--muted)]">{hint}</span>}
    </label>
  );
}

/** Gradient primary action button with a built-in loading state. */
export function PrimaryButton({
  loading,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-medium text-[#231405] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        background: "linear-gradient(180deg, var(--star-hot), var(--star))",
        boxShadow: "0 0 40px -14px rgba(255,201,135,.95)",
      }}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

/** Inline status banner: red for errors, green-ish for success. */
export function FormAlert({
  kind = "error",
  children,
}: {
  kind?: "error" | "success";
  children: React.ReactNode;
}) {
  const styles =
    kind === "error"
      ? "border-red-500/25 bg-red-500/10 text-red-200"
      : "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
  return (
    <p className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${styles}`}>
      <span aria-hidden>{kind === "error" ? "⚠" : "✓"}</span>
      <span>{children}</span>
    </p>
  );
}

export function Spinner({ dark = true }: { dark?: boolean }) {
  return (
    <span
      className={
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent " +
        (dark ? "text-[#231405]" : "text-[var(--star)]")
      }
    />
  );
}

/** "or" divider between the password form and the social buttons. */
export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
      <span className="h-px flex-1 bg-white/10" />
      or
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

/**
 * Social-login buttons. Queries the backend for which providers are configured
 * and renders only those, so we never show a dead button. Clicking fetches the
 * provider's consent URL and navigates the whole window to it.
 */
export function OAuthButtons() {
  const [providers, setProviders] = useState<EnabledProviders | null>(null);
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProviders()
      .then((p) => {
        if (!cancelled) setProviders(p);
      })
      .catch(() => {
        if (!cancelled) setProviders({ google: false, github: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function start(provider: OAuthProvider) {
    setBusy(provider);
    setError(null);
    try {
      window.location.href = await getOAuthAuthorizeUrl(provider);
    } catch {
      setError(`Couldn't start ${provider} sign-in. Try again.`);
      setBusy(null);
    }
  }

  if (!providers || (!providers.google && !providers.github)) return null;

  return (
    <div className="flex flex-col gap-3">
      <OrDivider />
      {error && <FormAlert>{error}</FormAlert>}
      {providers.google && (
        <SocialButton
          label="Continue with Google"
          loading={busy === "google"}
          disabled={busy !== null}
          onClick={() => start("google")}
          icon={<GoogleIcon />}
        />
      )}
      {providers.github && (
        <SocialButton
          label="Continue with GitHub"
          loading={busy === "github"}
          disabled={busy !== null}
          onClick={() => start("github")}
          icon={<GitHubIcon />}
        />
      )}
    </div>
  );
}

function SocialButton({
  label,
  icon,
  loading,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  icon: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      type="button"
      className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-6 py-2.5 text-sm text-[var(--ink-strong)] transition hover:border-white/30 hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? <Spinner dark={false} /> : icon}
      {label}
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.45-1.7 4.25-5.5 4.25-3.3 0-6-2.73-6-6.1s2.7-6.1 6-6.1c1.88 0 3.14.8 3.86 1.49l2.63-2.53C16.9 3.13 14.7 2.2 12 2.2 6.9 2.2 2.8 6.3 2.8 11.4S6.9 20.6 12 20.6c5.9 0 9.8-4.15 9.8-9.99 0-.67-.07-1.18-.16-1.69H12z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
      <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z" />
    </svg>
  );
}
