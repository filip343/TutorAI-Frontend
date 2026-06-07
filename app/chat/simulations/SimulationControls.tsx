"use client";

import { useState } from "react";
import { StructuredSimulation } from "./parser/types";

/**
 * A single tunable parameter surfaced as a slider. `apply` writes the chosen
 * value back into a (cloned) simulation so the scene can be replayed with it.
 */
type Tunable = {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    apply: (sim: StructuredSimulation, value: number) => void;
};

const DEFAULT_DENSITY = 0.001; // matter-js default when a body sets no density.

/**
 * Collect every parameter the scene flagged as tunable (densitySlider on a body,
 * lengthSlider / stiffnessSlider on a constraint) into slider descriptors. The
 * ranges are heuristics derived from the current value — there is no per-param
 * range in the schema.
 */
function collectTunables(sim: StructuredSimulation): Tunable[] {
    const tunables: Tunable[] = [];

    sim.bodies.forEach((body, i) => {
        if (!body.options.densitySlider) return;
        const value = body.options.density ?? DEFAULT_DENSITY;
        const max = Math.max(value * 5, 0.05);
        tunables.push({
            id: `body:${i}:density`,
            label: `${body.label} · density`,
            value,
            min: 0,
            max,
            step: max / 100,
            apply: (s, v) => {
                s.bodies[i].options.density = v;
            },
        });
    });

    sim.constraints.forEach((constraint, i) => {
        if (constraint.lengthSlider) {
            const value = constraint.length;
            tunables.push({
                id: `constraint:${i}:length`,
                label: `${constraint.label} · length`,
                value,
                min: 0,
                max: Math.max(value * 2, value + 200, 400),
                step: 1,
                apply: (s, v) => {
                    s.constraints[i].length = v;
                },
            });
        }
        if (constraint.stiffnessSlider) {
            tunables.push({
                id: `constraint:${i}:stiffness`,
                label: `${constraint.label} · stiffness`,
                value: constraint.stiffness,
                min: 0,
                max: 1,
                step: 0.01,
                apply: (s, v) => {
                    s.constraints[i].stiffness = v;
                },
            });
        }
    });

    return tunables;
}

export default function SimulationControls({
    sim,
    onApply,
}: {
    sim: StructuredSimulation;
    onApply: (next: StructuredSimulation) => void;
}) {
    const [tunables] = useState(() => collectTunables(sim));
    const [pending, setPending] = useState<Record<string, number>>(() =>
        Object.fromEntries(tunables.map((t) => [t.id, t.value])),
    );

    if (tunables.length === 0) return null;

    const dirty = tunables.some((t) => pending[t.id] !== t.value);

    function onSet() {
        const next = structuredClone(sim);
        for (const t of tunables) t.apply(next, pending[t.id]);
        onApply(next);
    }

    return (
        <div className="flex w-full flex-col gap-3.5 rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
            <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
                Tune parameters
            </h2>
            {tunables.map((t) => (
                <label key={t.id} className="flex flex-col gap-1.5 text-sm text-[var(--ink)]">
                    <span className="flex justify-between">
                        <span>{t.label}</span>
                        <span className="tabular-nums text-[var(--star)]">
                            {Number(pending[t.id].toPrecision(4))}
                        </span>
                    </span>
                    <input
                        type="range"
                        min={t.min}
                        max={t.max}
                        step={t.step}
                        value={pending[t.id]}
                        onChange={(e) =>
                            setPending((p) => ({ ...p, [t.id]: e.target.valueAsNumber }))
                        }
                        className="h-1.5 cursor-pointer appearance-none rounded-full bg-white/10 accent-[var(--star)]"
                    />
                </label>
            ))}
            <button
                type="button"
                onClick={onSet}
                disabled={!dirty}
                className="self-start rounded-full px-5 py-2 text-sm font-medium text-[#231405] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                    background: "linear-gradient(180deg, var(--star-hot), var(--star))",
                    boxShadow: "0 0 24px -10px rgba(255,201,135,.9)",
                }}
            >
                Apply changes
            </button>
        </div>
    );
}
