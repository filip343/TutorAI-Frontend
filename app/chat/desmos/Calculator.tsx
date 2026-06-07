"use client";

import { useEffect, useState } from "react";
import { RefObject } from "react";
import { ExpressionAnalysisSchema, type ExpressionAnalysis } from "./types";

import { loadDesmos } from "./loadDesmos";

// Hosts the Desmos GraphingCalculator: loads the CDN script, instantiates the
// calculator into `containerRef`, and mirrors its live expressionAnalysis into
// `analysisRef` so the rest of the app can read evaluated values.

export default function Calculator({
    calculatorRef,
    containerRef,
    analysisRef,
}:{
calculatorRef:RefObject<Desmos.Calculator|null>;
    containerRef:RefObject<HTMLDivElement|null>;
    analysisRef:RefObject<ExpressionAnalysis>;
}) {

  const [error, setError] = useState<string | null>(null);


  const DEMO_API_KEY = "dcb31709b452b1cf9dc26972add0fda6";
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    let cancelled = false;
    loadDesmos(process.env.NEXT_PUBLIC_DESMOS_API_KEY??DEMO_API_KEY).then((Desmos) => {
      if (cancelled) return;
      // Dark theme so the graph blends with the cosmic workspace instead of
      // glaring as a white block.
      const calculator = Desmos.GraphingCalculator(element);
      calculatorRef.current = calculator;
      calculator.observe("expressionAnalysis", () => {
        analysisRef.current = ExpressionAnalysisSchema.parse(calculator.expressionAnalysis);
      });
    }).catch((err) => {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : "Failed to load Desmos");
      }
    });

    return () => {
      cancelled = true;
      calculatorRef.current?.destroy();
      calculatorRef.current = null;
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <span className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Interactive graph</span>

      <div
        ref={containerRef}
        className="h-150 w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[var(--space-1)]"
      />

      {error && (
        <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          Error: {error}
        </p>
      )}
    </div>
  );
}
