import { cn } from "@/lib/cn";
import { formatRating } from "@/lib/format";

const SIZES = {
  xs: "size-3",
  sm: "size-3.5",
  md: "size-4.5",
  lg: "size-6",
  xl: "size-8",
} as const;

export type StarSize = keyof typeof SIZES;

export const STAR_PATH =
  "M12 2.6l2.93 5.94 6.56.95-4.75 4.62 1.12 6.53L12 17.56l-5.86 3.08 1.12-6.53L2.5 9.49l6.56-.95L12 2.6z";

export function StarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={STAR_PATH} fill="currentColor" />
    </svg>
  );
}

/**
 * Five stars, filled to match a rating. Works for half stars (4.5) and averages (3.76 fills the
 * fourth star 76%). Read-only: the clickable version for the log form is a separate component.
 */
export function StarRating({
  rating,
  size = "md",
  className,
}: {
  rating: number | null;
  size?: StarSize;
  className?: string;
}) {
  const value = rating ?? 0;
  const label = rating === null ? "Not rated yet" : `Rated ${formatRating(rating)} out of 5`;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-flex items-center gap-px", className)}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className={cn("relative inline-block shrink-0", SIZES[size])}>
            <StarIcon className="absolute inset-0 size-full text-ink-600" />
            {fill > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <StarIcon className={cn("max-w-none text-accent", SIZES[size])} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
