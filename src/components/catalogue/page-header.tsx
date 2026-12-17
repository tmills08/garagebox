import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/catalogue/breadcrumbs";
import { cn } from "@/lib/cn";

/**
 * The top of a catalogue page: optional breadcrumbs, a small label above the name, the name in
 * big serif type, then whatever goes underneath (usually a StatList).
 */
export function PageHeader({
  breadcrumbs,
  eyebrow,
  title,
  children,
  className,
}: {
  /** Where the page sits ("Cars / Mazda / MX-5"); the last crumb is this page. */
  breadcrumbs?: Crumb[];
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("min-w-0", className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-8" />}
      {eyebrow && (
        <div className="mb-3 text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          {eyebrow}
        </div>
      )}
      <h1 className="font-display text-[clamp(2.5rem,8vw,4.5rem)] leading-[0.98] font-semibold tracking-tight text-balance wrap-break-word text-ink-50">
        {title}
      </h1>
      {children}
    </header>
  );
}
