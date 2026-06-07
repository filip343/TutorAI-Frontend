"use client";

import { useState } from "react";
import SimulationCanvas from "./SimulationCanvas"
import SimulationControls from "./SimulationControls";
import { StructuredSimulation } from "./parser/types"
/**
 * Display-only view of a single simulation: the canvas, a Reset (replay) button,
 * and the tuning sliders. The scene itself is owned by the page, which generates
 * it and passes it down; tuning is propagated back up via `onApply`.
 */
export default function SimulationGenerator({
    sim,
    simVersion,
    onApply,
}: {
    sim: StructuredSimulation;
    // Changes whenever `sim` is replaced, so the controls remount with fresh
    // pending values derived from the new scene.
    simVersion: number;
    onApply: (next: StructuredSimulation) => void;
}) {
    const [resetKey, setResetKey] = useState(0);

    return (
        <div className="flex w-full flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
                <span className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Live scene</span>
                <button
                    type="button"
                    onClick={() => setResetKey((k) => k + 1)}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-sm text-[var(--ink)] transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]"
                >
                    <span className="transition group-hover:-rotate-180">↺</span>
                    Replay
                </button>
            </div>

            <SimulationCanvas sim={sim} resetKey={resetKey} />

            <SimulationControls key={simVersion} sim={sim} onApply={onApply} />
        </div>
    );
}