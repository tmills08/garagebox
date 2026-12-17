import { cn } from "@/lib/cn";
import { getProblemCounts, type ProblemCount } from "@/lib/data/catalogue";
import { formatNumber, pluralize } from "@/lib/format";

/** The problems owners reported for one model-year (cached data, tagged model-year:<id>). */
export async function CommonProblems({
  modelYearId,
  logCount,
}: {
  modelYearId: number;
  logCount: number;
}) {
  const problems = await getProblemCounts(modelYearId);
  return <ProblemList problems={problems} logCount={logCount} />;
}

/**
 * "Rust · 3 of 5 owners", most reported first, each with a thin bar showing the share.
 *
 * `logCount` is how many logs the car has. Problems are counted per log as well, so the share
 * can't pass 100%: someone who logged two of the same car counts twice in both numbers.
 */
export function ProblemList({
  problems,
  logCount,
  className,
}: {
  problems: ProblemCount[];
  logCount: number;
  className?: string;
}) {
  if (problems.length === 0) {
    return (
      <p className={cn("text-sm leading-relaxed text-ink-400", className)}>
        Nothing reported so far. Either it&apos;s a tough one or its owners are keeping quiet.
      </p>
    );
  }

  return (
    <ul className={cn("space-y-4", className)}>
      {problems.map((problem) => {
        // The two numbers come from separate cache entries that refresh together; if they ever
        // disagree for a moment, still never draw more than a full bar.
        const outOf = Math.max(logCount, problem.count);
        return (
          <li key={problem.slug}>
            <p className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-ink-100">{problem.label}</span>
              <span className="sr-only">: </span>
              <span className="shrink-0 text-ink-400 tabular-nums">
                {formatNumber(problem.count)} of {pluralize(outOf, "owner")}
              </span>
            </p>
            <div aria-hidden="true" className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink-800">
              <div
                className="h-full rounded-full bg-danger/70"
                style={{ width: `${(problem.count / outOf) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CommonProblemsSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-4">
      {["w-24", "w-32", "w-20"].map((width) => (
        <div key={width}>
          <div className="flex justify-between gap-3">
            <div className={cn("h-3.5 rounded bg-ink-800", width)} />
            <div className="h-3.5 w-20 rounded bg-ink-850" />
          </div>
          <div className="mt-2 h-1 rounded-full bg-ink-850" />
        </div>
      ))}
    </div>
  );
}
