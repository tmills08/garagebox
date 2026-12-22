import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Labels for the made-up demo content (profiles with `is_demo`), so nobody takes a demo review
 * for a real owner's experience. The site is seeded with them so it doesn't start empty.
 */

/** The small "Example" pill on a demo account's review. Screen readers hear what it means. */
export function ExampleLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full bg-ink-800 px-2 py-0.5 text-xs font-medium text-ink-200 ring-1 ring-ink-600 ring-inset",
        className,
      )}
    >
      Example<span className="sr-only">: a made-up review from a demo account</span>
    </span>
  );
}

/** A quiet boxed note that explains the labels, above a list that has demo content in it. */
export function ExamplesNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "max-w-2xl rounded-lg bg-ink-900 px-4 py-3 text-sm leading-relaxed text-ink-300 ring-1 ring-ink-800 ring-inset",
        className,
      )}
    >
      {children}
    </p>
  );
}
