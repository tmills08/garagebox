import Link from "next/link";
import { cn } from "@/lib/cn";

/** A garage-door mark plus the wordmark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M2.5 10.2 12 3.5l9.5 6.7V20.5h-19z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M6.5 12.5h11M6.5 15.5h11M6.5 18.5h11" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2 text-ink-50", className)}
      aria-label="Garagebox home"
    >
      <LogoMark className="size-6 text-accent transition-transform group-hover:-translate-y-px" />
      <span className="font-display text-xl font-semibold tracking-tight">Garagebox</span>
    </Link>
  );
}
