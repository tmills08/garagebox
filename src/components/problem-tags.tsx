import { cn } from "@/lib/cn";
import type { ProblemTag } from "@/lib/types";

/** The "problems encountered" chips on a review (gearbox, rust, electrics…). */
export function ProblemTagList({
  problems,
  className,
}: {
  problems: ProblemTag[];
  className?: string;
}) {
  if (problems.length === 0) return null;
  return (
    <ul aria-label="Problems encountered" className={cn("flex flex-wrap gap-1.5", className)}>
      {problems.map((problem) => (
        <li key={problem.slug}>
          <ProblemChip label={problem.label} />
        </li>
      ))}
    </ul>
  );
}

export function ProblemChip({ label, count }: { label: string; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-[#f59a92] ring-1 ring-danger/25 ring-inset">
      {label}
      {count !== undefined && <span className="text-[#f59a92]/70 tabular-nums">{count}</span>}
    </span>
  );
}
