/**
 * Shared frontend configuration.
 *
 * `API_BASE` is the TutorAI backend (FastAPI). It defaults to the local dev
 * server on :8000; override with NEXT_PUBLIC_API_URL for other environments.
 * NEXT_PUBLIC_* vars are inlined at build time, so this is safe in the browser.
 */
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/$/, "");
