import Link from "next/link";

/**
 * The TutorAI wordmark, shared so the logo is identical in the landing nav/footer
 * and the chat header. Renders as a link to `href` unless `href` is null (e.g. the
 * landing footer, which isn't a link). `className` tunes size/weight per placement.
 */
export default function Brand({
  href = "/",
  className = "font-serif text-xl tracking-tight text-[var(--ink-strong)]",
}: {
  href?: string | null;
  className?: string;
}) {
  const mark = (
    <>
      Tutor<span className="italic text-[var(--star)]">AI</span>
    </>
  );

  if (href === null) return <span className={className}>{mark}</span>;
  return (
    <Link href={href} className={className}>
      {mark}
    </Link>
  );
}
