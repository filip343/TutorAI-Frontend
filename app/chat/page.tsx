"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Brand from "../components/Brand";
import SpaceBackdrop from "../components/SpaceBackdrop";
import ChatPanel from "./ChatPanel";
import SimulationGenerator from "./simulations/SimulationGenerator";
import { generateSimulation } from "./simulations/api";
import { StructuredSimulation } from "./simulations/parser/types";
import simData from "./simulations/sample-sim.json";
import Calculator from "./desmos/Calculator";
import { ExpressionAnalysis } from "./desmos/types";

type Tab = "sim" | "graph";

export default function ChatPage() {
  const [prompt, setPrompt] = useState("");
  const [sim, setSim] = useState<StructuredSimulation>(simData as unknown as StructuredSimulation);
  // Bumped whenever `sim` is replaced, so the controls remount with fresh
  // pending values derived from the new scene.
  const [simVersion, setSimVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("sim");

  const containerRef = useRef<HTMLDivElement>(null);
  const analysisRef = useRef<ExpressionAnalysis>({});
  const calculatorRef = useRef<Desmos.Calculator | null>(null);

  function replaceSim(next: StructuredSimulation) {
    setSim(next);
    setSimVersion((v) => v + 1);
  }

  async function onGenerate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    try {
      // TODO: generate the Desmos graph here too (Promise.all with the sim).
      replaceSim(await generateSimulation(trimmed));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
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

  return (
    <main
      className="relative isolate flex h-dvh flex-col overflow-hidden font-sans"
      style={{
        background: "radial-gradient(120% 90% at 50% -20%, #14103a 0%, var(--space-1) 42%, var(--space-0) 80%)",
        color: "var(--ink)",
      }}
    >
      <SpaceBackdrop variant="calm" />

      {/* nav */}
      <header className="relative z-10 shrink-0 border-b border-white/10 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 sm:px-8">
          <Brand href="/" />
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm text-[var(--ink)] backdrop-blur-sm transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]"
          >
            <span className="transition group-hover:-translate-x-0.5">←</span>
            Home
          </Link>
        </div>
      </header>

      {/* two columns: conversation (left) + simulation/graph workspace (right) */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-6 sm:px-8 lg:flex-row lg:overflow-hidden">
        {/* conversation */}
        <ChatPanel className="h-[55vh] lg:h-auto lg:flex-1" />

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
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-[var(--space-0)]/55 backdrop-blur-[2px]">
                <span className="inline-flex items-center gap-2.5 text-sm text-[var(--ink-strong)]">
                  <Spinner />
                  Generating scene…
                </span>
              </div>
            )}
          </div>

            <div className={tab === "graph" ? "" : "hidden"}>
              <Calculator calculatorRef={calculatorRef} analysisRef={analysisRef} containerRef={containerRef} />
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
            onSubmit={onGenerate}
            className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] py-2 pl-5 pr-2 transition focus-within:border-[#ffc98766]"
          >
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe a scene, e.g. “a stack of boxes hit by a swinging ball”"
              disabled={loading}
              className="flex-1 bg-transparent text-[var(--ink-strong)] placeholder:text-[var(--muted)] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              aria-label="Generate"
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
            Generate a runnable simulation, then switch to the Graph tab to plot it.
          </p>
        </div>
      </footer>
    </main>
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
        (active
          ? "text-[#231405]"
          : "text-[var(--muted)] hover:text-[var(--ink-strong)]")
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
