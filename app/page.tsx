import Link from "next/link";
import Brand from "./components/Brand";
import SpaceBackdrop from "./components/SpaceBackdrop";

/* --- Orbital-mechanics hero motif ----------------------------------------- */

type Orbit = {
  size: number; // ring diameter in px (before perspective squash)
  duration: number; // seconds per revolution
  squash: number; // vertical scale, fakes a tilted (elliptical) orbit
  reverse?: boolean;
  color: string; // planet fill
  glow: string; // planet halo
  planet: number; // planet diameter in px
};

const TILT = -18; // shared tilt so the rings read as one inclined system

const orbits: Orbit[] = [
  { size: 340, duration: 20, squash: 0.46, color: "var(--ion)", glow: "rgba(124,199,255,.75)", planet: 9 },
  { size: 540, duration: 32, squash: 0.42, reverse: true, color: "var(--violet)", glow: "rgba(179,157,255,.7)", planet: 7 },
  { size: 760, duration: 52, squash: 0.4, color: "var(--star)", glow: "rgba(255,201,135,.75)", planet: 6 },
];

function OrbitRing({ size, duration, squash, reverse, color, glow, planet }: Orbit) {
  return (
    <div
      className="absolute left-1/2 top-1/2"
      style={{ width: size, height: size, transform: `translate(-50%,-50%) rotate(${TILT}deg) scaleY(${squash})` }}
    >
      <div className="absolute inset-0 rounded-full border border-white/10" />
      <div
        className="orbiting absolute inset-0"
        style={{ animation: `orbit ${duration}s linear infinite${reverse ? " reverse" : ""}` }}
      >
        <span
          className="absolute left-1/2 top-0 rounded-full"
          style={{
            width: planet,
            height: planet,
            background: color,
            boxShadow: `0 0 12px 2px ${glow}`,
            // re-round the dot against the parent's vertical squash
            transform: `translate(-50%,-50%) scaleY(${1 / squash})`,
          }}
        />
      </div>
    </div>
  );
}

function OrbitSystem() {
  return (
    <div aria-hidden className="pointer-events-none fixed left-1/2 top-[42%] z-0 -translate-x-1/2 -translate-y-1/2">
      {/* warm star core + breathing halo */}
      <div
        className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, var(--star-hot) 0%, var(--star) 16%, rgba(255,150,60,.28) 44%, transparent 70%)",
        }}
      />
      <div
        className="orbiting absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
        style={{ background: "radial-gradient(circle, rgba(255,180,90,.5), transparent 70%)", animation: "breathe 7s ease-in-out infinite" }}
      />
      {orbits.map((o) => (
        <OrbitRing key={o.size} {...o} />
      ))}
    </div>
  );
}

/* --- Features ------------------------------------------------------------- */

const features = [
  {
    title: "Physics simulations",
    body: "Pendulums, collisions, orbits — describe a scene in a sentence and watch it run live in matter-js, fully draggable.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-6 w-6">
        <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-20 12 12)" />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
        <circle cx="20.2" cy="8.6" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    title: "Interactive graphs",
    body: "Live Desmos graphs you can pan, zoom, and edit, with equations plotted exactly the way you'd write them.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-6 w-6">
        <path d="M3 21V3M3 21h18" />
        <path d="M3 16C7 16 7 6 12 6s5 10 9 10" />
      </svg>
    ),
  },
  {
    title: "Tune & replay",
    body: "Key parameters become sliders — nudge density, length, or stiffness, then replay the scene instantly.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-6 w-6">
        <path d="M4 7h10M18 7h2M4 12h2M10 12h10M4 17h7M15 17h5" />
        <circle cx="16" cy="7" r="2" fill="currentColor" stroke="none" />
        <circle cx="8" cy="12" r="2" fill="currentColor" stroke="none" />
        <circle cx="13" cy="17" r="2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <main
      className="relative isolate flex min-h-screen flex-1 flex-col font-sans"
      style={{
        background: "radial-gradient(120% 90% at 50% -10%, var(--nebula) 0%, var(--space-1) 38%, var(--space-0) 76%)",
        color: "var(--ink)",
      }}
    >
      {/* atmosphere */}
      <SpaceBackdrop variant="hero" />
      <OrbitSystem />

      {/* nav */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-8">
        <Brand href="/" />
        <Link
          href="/chat"
          className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm text-[var(--ink)] backdrop-blur-sm transition hover:border-[#ffc98766] hover:text-[var(--ink-strong)]"
        >
          Open the chat
          <span className="transition group-hover:translate-x-0.5">→</span>
        </Link>
      </header>

      {/* hero */}
      <section className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span
          className="reveal inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs uppercase tracking-[0.22em] text-[var(--muted)]"
          style={{ animationDelay: "0ms" }}
        >
          <span className="twinkle h-1.5 w-1.5 rounded-full" style={{ background: "var(--star)", boxShadow: "0 0 8px 2px rgba(255,201,135,.8)", animation: "twinkle 3.5s ease-in-out infinite" }} />
          AI physics &amp; math tutor
        </span>

        <h1
          className="reveal mt-8 font-serif text-5xl font-light leading-[1.02] tracking-tight text-[var(--ink-strong)] sm:text-6xl md:text-7xl"
          style={{ animationDelay: "90ms" }}
        >
          See physics
          <br />
          <span className="italic" style={{ color: "var(--star)" }}>
            come alive.
          </span>
        </h1>

        <p
          className="reveal mt-7 max-w-xl text-pretty text-base leading-relaxed text-[var(--muted)] sm:text-lg"
          style={{ animationDelay: "180ms" }}
        >
          Describe it in plain words. TutorAI turns your prompt into a runnable simulation and an
          interactive graph — so you learn by watching, not just reading.
        </p>

        <div className="reveal mt-10 flex flex-col items-center gap-4 sm:flex-row" style={{ animationDelay: "270ms" }}>
          <Link
            href="/chat"
            className="group inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-base font-medium text-[#231405] transition hover:brightness-110"
            style={{
              background: "linear-gradient(180deg, var(--star-hot), var(--star))",
              boxShadow: "0 0 55px -12px rgba(255,201,135,.95)",
            }}
          >
            Launch the chat
            <span className="transition group-hover:translate-x-0.5">→</span>
          </Link>
          <span className="text-sm text-[var(--muted)]">No sign-up. Just ask.</span>
        </div>
      </section>

      {/* features — editorial index */}
      <section className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-24 sm:px-8">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="group relative bg-[#080b1a] p-7 transition-colors hover:bg-[#0d1124]"
            >
              <span className="font-mono text-xs tracking-widest text-[var(--muted)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="mt-5 text-[var(--star)]">{f.icon}</div>
              <h3 className="mt-4 font-serif text-xl text-[var(--ink-strong)]">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{f.body}</p>
              <span className="absolute inset-x-7 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-[var(--star)] to-transparent transition-transform duration-500 group-hover:scale-x-100" />
            </div>
          ))}
        </div>
      </section>

      {/* footer */}
      <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-8 sm:px-8">
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-sm text-[var(--muted)] sm:flex-row">
          <Brand href={null} className="font-serif text-base text-[var(--ink)]" />
          <span>Learn by seeing it.</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </main>
  );
}
