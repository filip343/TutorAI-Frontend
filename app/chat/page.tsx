"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Brand from "../components/Brand";
import SpaceBackdrop from "../components/SpaceBackdrop";
import { useAuth, useRequireAuth } from "../lib/auth";
import ChatPanel, { type Message } from "./ChatPanel";
import SimulationGenerator from "./simulations/SimulationGenerator";
import { StructuredSimulation } from "./simulations/parser/types";
import simData from "./simulations/sample-sim.json";
import Calculator from "./desmos/Calculator";
import { ExpressionAnalysis } from "./desmos/types";
import { GraphState } from "./desmos/types/state";
import { promptTutor, type Drawing } from "./api";

type Tab = "sim" | "graph";

/**
 * Recursively drop null/undefined values so they never reach Desmos. Desmos
 * coerces a null in a number/LaTeX-string field (lineWidth, lineOpacity,
 * labelSize, label, ...) into the literal string "null" and then parses it as
 * the variable product n*u*l — which is why a stray null makes every expression
 * sprout a phantom "add slider: n, u, l" and a "null" label. Stripping leaves
 * Desmos to use its own defaults. (Backend already sends exclude_none; this is a
 * belt-and-suspenders guard for round-tripped state and any residual nulls.)
 */
function stripNullsDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripNullsDeep(v)) as unknown as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v != null)
        .map(([k, v]) => [k, stripNullsDeep(v)]),
    ) as T;
  }
  return value;
}

/** Replace the calculator's expression list with the agent's drawing. */
function applyDrawing(calc: Desmos.Calculator, drawing: Drawing) {
  // Remove what's there so stale expressions don't linger, then set the new
  // ones. Viewport is left untouched (unlike setBlank) so the view stays put.
  for (const expr of calc.getExpressions()) {
    if (expr.id) calc.removeExpression({ id: expr.id });
  }
  if (drawing.expressions.length > 0) {
    const cleaned = drawing.expressions.map((e) => {
      const item = stripNullsDeep(e) as Record<string, unknown>;
      // This is a teaching tool: every expression must stay readable in the left
      // list. `secret:true` graphs a curve but hides its row from the list, so
      // strip it defensively no matter where the payload came from.
      delete item.secret;
      return item;
    });
    calc.setExpressions(cleaned as unknown as Desmos.ExpressionState[]);
  }
}

export default function ChatPage() {
  // Gate: redirects to /login when unauthenticated. Hooks below run regardless
  // (hook order must be stable); we branch on `status` only when rendering.
  const status = useRequireAuth();
  const { user, logout, authFetch } = useAuth();
  const router = useRouter();

  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  // null until the server mints one on the first prompt; reused for every turn
  // afterward so the conversation continues in the same thread.
  const [threadId, setThreadId] = useState<string | null>(null);

  const [sim, setSim] = useState<StructuredSimulation>(
    simData as unknown as StructuredSimulation,
  );
  // What we actually send back as the "current" scene: null until the agent (or
  // a manual tune) produces a real one, so the initial demo scene isn't treated
  // as the student's.
  const [agentSim, setAgentSim] = useState<StructuredSimulation | null>(null);
  const [simVersion, setSimVersion] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("sim");

  const containerRef = useRef<HTMLDivElement>(null);
  const analysisRef = useRef<ExpressionAnalysis>({});
  const calculatorRef = useRef<Desmos.Calculator | null>(null);
  const idCounter = useRef(0);

  function nextId(): string {
    idCounter.current += 1;
    return `m${idCounter.current}`;
  }

  function replaceSim(next: StructuredSimulation) {
    setSim(next);
    setAgentSim(next);
    setSimVersion((v) => v + 1);
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { id: nextId(), role: "user", content: trimmed }]);
    setPrompt("");
    setLoading(true);
    setError(null);

    // Snapshot the current graph so the agent can read/extend it.
    const desmosStructure =
      (calculatorRef.current?.getState() as unknown as GraphState) ?? null;

    try {
      const data = await promptTutor(authFetch, {
        prompt: trimmed,
        threadId,
        desmosStructure,
        simulationStructure: agentSim,
      });
      console.log(data)
      // Keep using the (possibly newly minted) thread for the rest of the chat.
      setThreadId(data.thread_id);

      const { reply, solution, graph_structure, simulation_structure } = data.response;
      const tutorText =
        reply || solution || "Done — I've updated your workspace.";
      setMessages((prev) => [...prev, { id: nextId(), role: "tutor", content: tutorText }]);

      let updatedTab: Tab | null = null;
      if (simulation_structure) {
        replaceSim(simulation_structure);
        updatedTab = "sim";
      }
      if (graph_structure && calculatorRef.current) {
        applyDrawing(calculatorRef.current, graph_structure);
        if (!updatedTab) updatedTab = "graph";
      }
      // Surface whichever visualization the tutor just produced.
      if (updatedTab) setTab(updatedTab);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // The Graph panel starts hidden (display:none), so Desmos instantiates at 0×0.
  // Re-measure it the moment the tab becomes visible (next frame, after layout).
  useEffect(() => {
    if (tab !== "graph") return;
    const id = requestAnimationFrame(() => calculatorRef.current?.resize());
    return () => cancelAnimationFrame(id);
  }, [tab]);

  // While auth resolves (or the guard redirects), don't mount the heavy
  // workspace (Desmos/matter-js) — just show a calm loading screen.
  if (status !== "authenticated") {
    return (
      <main
        className="relative isolate flex h-dvh flex-col items-center justify-center font-sans"
        style={{
          background:
            "radial-gradient(120% 90% at 50% -20%, #14103a 0%, var(--space-1) 42%, var(--space-0) 80%)",
          color: "var(--ink)",
        }}
      >
        <SpaceBackdrop variant="calm" />
        <div className="relative z-10 flex items-center gap-3 text-[var(--muted)]">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent text-[var(--star)]" />
          Loading your workspace…
        </div>
      </main>
    );
  }

  return (
    <main
      className="relative isolate flex h-dvh flex-col overflow-hidden font-sans"
      style={{
        background:
          "radial-gradient(120% 90% at 50% -20%, #14103a 0%, var(--space-1) 42%, var(--space-0) 80%)",
        color: "var(--ink)",
      }}
    >
      <SpaceBackdrop variant="calm" />

      {/* nav */}
      <header className="relative z-10 shrink-0 border-b border-white/10 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 sm:px-8">
          <Brand href="/" />
          <UserMenu
            email={user?.email ?? ""}
            onSignOut={() => {
              logout();
              router.replace("/login");
            }}
          />
        </div>
      </header>

      {/* two columns: conversation (left) + simulation/graph workspace (right) */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-6 sm:px-8 lg:flex-row lg:overflow-hidden">
        {/* conversation */}
        <ChatPanel
          messages={messages}
          loading={loading}
          className="h-[55vh] lg:h-auto lg:flex-1"
        />

        {/* workspace */}
        <div className="flex min-h-0 flex-1 flex-col gap-5 lg:overflow-y-auto">
          {/* tab switcher */}
          <div className="inline-flex self-center rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-sm">
            <TabButton active={tab === "sim"} onClick={() => setTab("sim")}>
              Simulation
            </TabButton>
            <TabButton active={tab === "graph"} onClick={() => setTab("graph")}>
              Graph
            </TabButton>
          </div>

          {/* panels (both stay mounted; the inactive one is hidden so the matter-js
              engine and Desmos calculator keep their state across tab switches) */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm sm:p-6">
            <div className={tab === "sim" ? "relative" : "hidden"}>
              <SimulationGenerator sim={sim} simVersion={simVersion} onApply={replaceSim} />
            </div>

            <div className={tab === "graph" ? "" : "hidden"}>
              <Calculator
                calculatorRef={calculatorRef}
                analysisRef={analysisRef}
                containerRef={containerRef}
              />
            </div>
          </div>
        </div>
      </div>

      {/* composer */}
      <footer className="relative z-10 shrink-0 border-t border-white/10 bg-[var(--space-0)]/70 backdrop-blur-md">
        <div className="mx-auto w-full max-w-5xl px-6 py-4 sm:px-8">
          {error && (
            <p className="mb-3 flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              <span aria-hidden>⚠</span>
              {error}
            </p>
          )}
          <form
            onSubmit={onSend}
            className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] py-2 pl-5 pr-2 transition focus-within:border-[#ffc98766]"
          >
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask a question, e.g. “explain projectile motion and graph the trajectory”"
              disabled={loading}
              className="flex-1 bg-transparent text-[var(--ink-strong)] placeholder:text-[var(--muted)] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              aria-label="Send"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#231405] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                background: "linear-gradient(180deg, var(--star-hot), var(--star))",
                boxShadow: "0 0 28px -8px rgba(255,201,135,.95)",
              }}
            >
              {loading ? <Spinner dark /> : <span className="text-lg leading-none">→</span>}
            </button>
          </form>
          <p className="mt-2 text-center text-xs text-[var(--muted)]">
            The tutor works out your problem, then builds a simulation or a graph to match.
          </p>
        </div>
      </footer>
    </main>
  );
}

function UserMenu({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const initial = email ? email[0]!.toUpperCase() : "?";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="group inline-flex items-center gap-2 rounded-full border border-white/15 py-1.5 pl-1.5 pr-3 text-sm text-[var(--ink)] backdrop-blur-sm transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]"
      >
        <span
          className="grid h-7 w-7 place-items-center rounded-full text-xs font-semibold text-[#231405]"
          style={{ background: "linear-gradient(180deg, var(--star-hot), var(--star))" }}
        >
          {initial}
        </span>
        <span className="hidden max-w-[12rem] truncate sm:inline">{email}</span>
        <span className="text-[var(--muted)]">▾</span>
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-xl border border-white/10 bg-[var(--space-1)] shadow-xl">
          <Link
            href="/account"
            className="block px-4 py-2.5 text-sm text-[var(--ink)] transition hover:bg-white/[0.06]"
            onClick={() => setOpen(false)}
          >
            Manage account
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="block w-full px-4 py-2.5 text-left text-sm text-red-200 transition hover:bg-red-500/10"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        "rounded-full px-5 py-1.5 text-sm font-medium transition " +
        (active ? "text-[#231405]" : "text-[var(--muted)] hover:text-[var(--ink-strong)]")
      }
      style={
        active
          ? {
              background: "linear-gradient(180deg, var(--star-hot), var(--star))",
              boxShadow: "0 0 24px -10px rgba(255,201,135,.9)",
            }
          : undefined
      }
    >
      {children}
    </button>
  );
}

function Spinner({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent " +
        (dark ? "text-[#231405]" : "text-[var(--star)]")
      }
    />
  );
}
