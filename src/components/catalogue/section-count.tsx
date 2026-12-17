import { formatNumber, pluralize } from "@/lib/format";

/**
 * The small number at the right-hand end of a section heading: "26" on screen, read out as
 * "26 models". Pass it to SectionHeading's `aside`.
 */
export function SectionCount({ value, noun }: { value: number; noun: string }) {
  return (
    <span className="text-xs font-semibold text-ink-500 tabular-nums">
      <span aria-hidden="true">{formatNumber(value)}</span>
      <span className="sr-only">{pluralize(value, noun)}</span>
    </span>
  );
}
