"use client";

import { useState } from "react";
import Link from "next/link";

import {
  AuthShell,
  Field,
  FormAlert,
  PrimaryButton,
} from "../components/auth-ui";
import { forgotPassword } from "../lib/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we'll send a link to set a new password."
      footer={
        <Link href="/login" className="text-[var(--star)] hover:underline">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <FormAlert kind="success">
          If an account exists for that email, a reset link is on its way. Check the
          backend logs in local development (no mailer is configured yet).
        </FormAlert>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {error && <FormAlert>{error}</FormAlert>}
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <PrimaryButton type="submit" loading={submitting}>
            {submitting ? "Sending…" : "Send reset link"}
          </PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
