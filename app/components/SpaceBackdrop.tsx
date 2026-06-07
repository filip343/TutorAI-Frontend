/**
 * Fixed cosmic atmosphere shared by the landing and chat pages: a layered
 * starfield, fine film grain, and an edge vignette. The page's `<main>` supplies
 * the base deep-space gradient; this component renders the decorative layers on top
 * of it. Render it once near the top of a page that uses `position: relative;
 * isolate`, then keep real content at `z-10`.
 *
 *   - `hero` — full landing treatment.
 *   - `calm` — quieter version for the interactive workspace: same palette, dimmer
 *     starfield so it never competes with the canvas/graph. The animated orbit
 *     system is intentionally NOT part of this component; it stays landing-only.
 */
export default function SpaceBackdrop({ variant = "hero" }: { variant?: "hero" | "calm" }) {
  const calm = variant === "calm";

  return (
    <>
      {/* starfield */}
      <div
        aria-hidden
        className={`starfield pointer-events-none fixed inset-0 z-0 ${calm ? "opacity-50" : "opacity-80"}`}
      />
      {/* film grain to kill banding */}
      <div
        aria-hidden
        className="grain pointer-events-none fixed inset-0 z-0 opacity-[0.05] mix-blend-soft-light"
      />
      {/* edge vignette */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{ background: "radial-gradient(120% 80% at 50% 32%, transparent 52%, rgba(2,3,8,.88) 100%)" }}
      />
    </>
  );
}
