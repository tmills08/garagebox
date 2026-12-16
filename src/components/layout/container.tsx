import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The centred page column every page uses, so edges line up with the header. */
export function Container({
  children,
  className,
  narrow = false,
}: {
  children: ReactNode;
  className?: string;
  /** A slimmer column for forms and reading. */
  narrow?: boolean;
}) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6", narrow ? "max-w-2xl" : "max-w-6xl", className)}
    >
      {children}
    </div>
  );
}
