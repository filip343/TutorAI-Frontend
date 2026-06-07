"use client";

import { useEffect, useState } from "react";
import "katex/dist/katex.min.css";

import type Katex from "katex";

/**
 * Renders prose with embedded LaTeX. Math wrapped in $$…$$ / \[…\] (display) or
 * $…$ / \(…\) (inline) is typeset with KaTeX; everything else is shown verbatim
 * (whitespace preserved via whitespace-pre-wrap).
 *
 * KaTeX is imported dynamically inside an effect so it only runs in the browser:
 * its module fails to load in Turbopack's server bundle (@swc/helpers interop),
 * and it has no business running during SSR anyway. Until it loads we show the
 * raw text, then swap in the rendered HTML. A malformed expression degrades to a
 * visible KaTeX error span rather than leaking raw "$$…$$".
 */
const DELIMITERS: ReadonlyArray<[open: string, close: string, display: boolean]> = [
  ["$$", "$$", true],
  ["\\[", "\\]", true],
  ["\\(", "\\)", false],
  ["$", "$", false],
];

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderMath(katex: typeof Katex, input: string): string {
  let out = "";
  let i = 0;
  outer: while (i < input.length) {
    for (const [open, close, display] of DELIMITERS) {
      if (input.startsWith(open, i)) {
        const end = input.indexOf(close, i + open.length);
        if (end !== -1) {
          const tex = input.slice(i + open.length, end);
          // trust:false (KaTeX default, pinned explicitly) disables \href and
          // other markup/URL-injecting commands — it's what keeps the rendered
          // HTML safe to set via dangerouslySetInnerHTML for untrusted input.
          out += katex.renderToString(tex, {
            throwOnError: false,
            displayMode: display,
            trust: false,
          });
          i = end + close.length;
          continue outer;
        }
      }
    }
    out += escapeHtml(input[i]);
    i++;
  }
  return out;
}

export default function MathText({ children }: { children: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("katex").then(({ default: katex }) => {
      if (!cancelled) setHtml(renderMath(katex, children));
    });
    return () => {
      cancelled = true;
    };
  }, [children]);

  // Before KaTeX loads (and on the server), fall back to the raw text.
  if (html === null) {
    return <p className="mt-1 whitespace-pre-wrap">{children}</p>;
  }
  return (
    <p
      className="mt-1 whitespace-pre-wrap"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
