"use client";

import MathText from "./utils/MathText";

type Role = "user" | "tutor";
type Message = { id: number; role: Role; content: string };

// Placeholder conversation until the chat is wired to the backend. The content is
// intentionally LaTeX-rich (inline $…$ and display $$…$$) to exercise MathText.
const DUMMY_MESSAGES: Message[] = [
  {
    id: 1,
    role: "tutor",
    content:
      "Let's look at a simple pendulum. For small swings its period is $T = 2\\pi\\sqrt{\\tfrac{L}{g}}$, where $L$ is the length and $g \\approx 9.81\\,\\text{m/s}^2$.",
  },
  {
    id: 2,
    role: "user",
    content: "So if $L = 1\\,\\text{m}$, what is the period $T$?",
  },
  {
    id: 3,
    role: "tutor",
    content:
      "Plug the numbers in:\n$$T = 2\\pi\\sqrt{\\frac{1}{9.81}} \\approx 2.006\\,\\text{s}.$$\nTry dragging the bob in the simulation to start it swinging.",
  },
  {
    id: 4,
    role: "user",
    content: "Nice. Can you remind me how the energy is split?",
  },
  {
    id: 5,
    role: "tutor",
    content:
      "Ignoring friction, the total energy is conserved: $E = \\tfrac{1}{2}mv^2 + mgh$. At the bottom it's all kinetic, at the turning points all potential.",
  },
];

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>
      <span className="px-1 text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
        {isUser ? "You" : "Tutor"}
      </span>
      <div
        className={
          "max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed " +
          (isUser
            ? "border border-[#ffc98733] bg-[var(--star)]/12 text-[var(--ink-strong)]"
            : "border border-white/10 bg-white/[0.05] text-[var(--ink)]")
        }
      >
        {/* MathText typesets embedded LaTeX; everything else renders verbatim. */}
        <MathText>{message.content}</MathText>
      </div>
    </div>
  );
}

export default function ChatPanel({ className = "" }: { className?: string }) {
  return (
    <section
      className={
        "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm " +
        className
      }
    >
      <header className="shrink-0 border-b border-white/10 px-5 py-3.5">
        <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Conversation</h2>
      </header>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
        {DUMMY_MESSAGES.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
      </div>
    </section>
  );
}
