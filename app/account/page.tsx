"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Brand from "../components/Brand";
import SpaceBackdrop from "../components/SpaceBackdrop";
import { Field, FormAlert, Spinner } from "../components/auth-ui";
import { useAuth, useRequireAuth } from "../lib/auth";

export default function AccountPage() {
  const status = useRequireAuth();
  const { user } = useAuth();

  // While auth resolves (or the guard is redirecting), show a calm placeholder.
  if (status !== "authenticated" || !user) {
    return (
      <CenteredShell>
        <div className="flex items-center gap-3 text-[var(--muted)]">
          <Spinner dark={false} />
          Loading your account…
        </div>
      </CenteredShell>
    );
  }

  return (
    <Shell>
      <div className="mx-auto w-full max-w-2xl px-6 py-10">
        <h1 className="font-serif text-4xl text-[var(--ink-strong)]">Account</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Manage your profile and sign-in details.
        </p>

        <div className="mt-8 flex flex-col gap-5">
          <ProfileCard
            email={user.email}
            verified={user.is_verified}
            id={user.id}
          />
          <ChangeEmailCard currentEmail={user.email} />
          <ChangePasswordCard />
          <SignOutCard />
        </div>
      </div>
    </Shell>
  );
}

function ProfileCard({
  email,
  verified,
  id,
}: {
  email: string;
  verified: boolean;
  id: string;
}) {
  return (
    <SettingsCard title="Profile">
      <dl className="flex flex-col gap-3 text-sm">
        <Row label="Email">
          <span className="text-[var(--ink-strong)]">{email}</span>
        </Row>
        <Row label="Status">
          <span
            className={
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs " +
              (verified
                ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
                : "border-amber-400/25 bg-amber-400/10 text-amber-200")
            }
          >
            {verified ? "Verified" : "Unverified"}
          </span>
        </Row>
        <Row label="User ID">
          <span className="font-mono text-xs text-[var(--muted)]">{id}</span>
        </Row>
      </dl>
    </SettingsCard>
  );
}

function ChangeEmailCard({ currentEmail }: { currentEmail: string }) {
  const { updateAccount } = useAuth();
  const [email, setEmail] = useState(currentEmail);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(
    null,
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const trimmed = email.trim();
    if (trimmed === currentEmail) {
      setMsg({ kind: "error", text: "That's already your email." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await updateAccount({ email: trimmed });
      setMsg({ kind: "success", text: "Email updated." });
    } catch (err) {
      setMsg({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not update email.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SettingsCard title="Change email">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {msg && <FormAlert kind={msg.kind}>{msg.text}</FormAlert>}
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="self-start">
          <CompactButton loading={busy}>Save email</CompactButton>
        </div>
      </form>
    </SettingsCard>
  );
}

function ChangePasswordCard() {
  const { updateAccount } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(
    null,
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (password !== confirm) {
      setMsg({ kind: "error", text: "Passwords don't match." });
      return;
    }
    if (password.length < 8) {
      setMsg({ kind: "error", text: "Use at least 8 characters." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await updateAccount({ password });
      setPassword("");
      setConfirm("");
      setMsg({ kind: "success", text: "Password updated." });
    } catch (err) {
      setMsg({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not update password.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SettingsCard title="Change password">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {msg && <FormAlert kind={msg.kind}>{msg.text}</FormAlert>}
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
        />
        <Field
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <div className="self-start">
          <CompactButton loading={busy}>Update password</CompactButton>
        </div>
      </form>
    </SettingsCard>
  );
}

function SignOutCard() {
  const { logout } = useAuth();
  const router = useRouter();
  return (
    <SettingsCard title="Sign out">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">
          Sign out of this device. You can sign back in any time.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
          className="rounded-full border border-red-500/30 bg-red-500/10 px-5 py-2 text-sm text-red-200 transition hover:bg-red-500/20"
        >
          Sign out
        </button>
      </div>
    </SettingsCard>
  );
}

/* --- layout + small primitives ------------------------------------------- */

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main
      className="relative isolate flex min-h-dvh flex-1 flex-col font-sans"
      style={{
        background:
          "radial-gradient(120% 90% at 50% -20%, #14103a 0%, var(--space-1) 42%, var(--space-0) 80%)",
        color: "var(--ink)",
      }}
    >
      <SpaceBackdrop variant="calm" />
      <header className="relative z-10 shrink-0 border-b border-white/10 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 sm:px-8">
          <Brand href="/" />
          <Link
            href="/chat"
            className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm text-[var(--ink)] backdrop-blur-sm transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]"
          >
            Open the chat
            <span className="transition group-hover:translate-x-0.5">→</span>
          </Link>
        </div>
      </header>
      <div className="relative z-10 flex-1 overflow-y-auto">{children}</div>
    </main>
  );
}

function CenteredShell({ children }: { children: React.ReactNode }) {
  return (
    <Shell>
      <div className="flex min-h-[60vh] items-center justify-center">{children}</div>
    </Shell>
  );
}

function SettingsCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm">
      <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function CompactButton({
  loading,
  children,
}: {
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#231405] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        background: "linear-gradient(180deg, var(--star-hot), var(--star))",
        boxShadow: "0 0 32px -14px rgba(255,201,135,.95)",
      }}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
