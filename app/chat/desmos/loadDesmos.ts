/**
 * Loads the Desmos GraphingCalculator API from the official CDN.
 *
 * The `desmos` npm package is a ~2MB browser-only IIFE that mutates globals and
 * uses `new Function`/AMD shims; bundlers (Turbopack included) can't transform
 * it and silently stub the import with a `Cannot find module 'desmos'` throw.
 * Desmos is designed to be loaded from its CDN <script>, so we do that and read
 * the calculator factory off `window.Desmos`. The runtime method shapes are
 * described by the ambient global `Desmos` namespace from @types/desmos.
 */

type DesmosStatic = typeof Desmos;

declare global {
  interface Window {
    Desmos?: DesmosStatic;
  }
}

// The curated shared/desmos API reference targets v1.12.
const DESMOS_API_VERSION = "v1.12";
// Desmos' public demo key; override with NEXT_PUBLIC_DESMOS_API_KEY for your own.

let desmosPromise: Promise<DesmosStatic> | null = null;

export function loadDesmos(apiKey:string): Promise<DesmosStatic> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Desmos can only be loaded in the browser"));
  }
  if (window.Desmos) return Promise.resolve(window.Desmos);
  if (desmosPromise) return desmosPromise;
  const src = `https://www.desmos.com/api/${DESMOS_API_VERSION}/calculator.js?apiKey=${apiKey}`;

  desmosPromise = new Promise<DesmosStatic>((resolve, reject) => {
    const resolveWhenReady = () => {
      if (window.Desmos) resolve(window.Desmos);
      else reject(new Error("Desmos script loaded but window.Desmos is undefined"));
    };
    const fail = () => {
      desmosPromise = null; // allow a later retry
      reject(new Error("Failed to load the Desmos script"));
    };

    // Reuse an in-flight script tag from a previous mount, if any.
    const existing = document.querySelector<HTMLScriptElement>("script[data-desmos]");
    if (existing) {
      existing.addEventListener("load", resolveWhenReady, { once: true });
      existing.addEventListener("error", fail, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.desmos = "true";
    script.addEventListener("load", resolveWhenReady, { once: true });
    script.addEventListener("error", fail, { once: true });
    document.head.appendChild(script);
  });

  return desmosPromise;
}
