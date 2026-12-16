import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The small-caps heading with a rule underneath that splits pages into sections
 * ("RECENTLY LOGGED ............ SEE ALL").
 */
export function SectionHeading({
  title,
  href,
  linkLabel = "See all",
  aside,
  as: Heading = "h2",
  id,
  className,
}: {
  title: ReactNode;
  href?: string;
  linkLabel?: string;
  aside?: ReactNode;
  as?: "h2" | "h3";
  id?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex items-baseline justify-between gap-4 border-b border-ink-700 pb-2",
        className,
      )}
    >
      <Heading id={id} className="text-xs font-semibold tracking-[0.18em] text-ink-300 uppercase">
        {title}
      </Heading>
      {aside}
      {href && (
        <Link
          href={href}
          className="text-xs font-semibold tracking-[0.14em] text-ink-400 uppercase hover:text-accent"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
