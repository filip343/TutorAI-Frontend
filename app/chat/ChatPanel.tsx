"use client";

import { useEffect, useRef } from "react";

import MathText from "./utils/MathText";

export type Role = "user" | "tutor";
export type Message = { id: string; role: Role; content: string };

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

function TypingBubble() {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="px-1 text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
        Tutor
      </span>
      <div className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted)]"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function ChatPanel({
  messages,
  loading = false,
  className = "",
}: {
  messages: Message[];
  loading?: boolean;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the latest turn in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  return (
    <section
      className={
        "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm " +
        className
      }
    >
      <header className="shrink-0 border-b border-white/10 px-5 py-3.5">
        <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
          Conversation
        </h2>
      </header>

      <div ref={scrollRef} className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
        {messages.length === 0 && !loading ? (
          <div className="m-auto max-w-xs text-center text-sm text-[var(--muted)]">
            <p className="text-[var(--ink-strong)]">Ask your first question</p>
            <p className="mt-1.5">
              Describe a math or physics problem and the tutor will work it out, then
              build a graph or a runnable simulation to match.
            </p>
          </div>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        {loading && <TypingBubble />}
      </div>
    </section>
  );
}
