import { cn, hueFromString } from "@/lib/cn";

const SIZES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-xl",
  xl: "size-24 text-3xl",
} as const;

function initialsOf(name: string): string {
  const words = name.replace(/[_-]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => word.charAt(0).toUpperCase());
  return letters.join("") || "?";
}

/**
 * A user's picture, or their initials on a colour picked from their name. Decorative: the name
 * is always shown next to it, so screen readers skip it.
 */
export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const classes = cn("shrink-0 rounded-full", SIZES[size], className);

  if (src) {
    return (
      // Google profile pictures refuse requests that send a Referer header, hence no-referrer.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        className={cn(classes, "bg-ink-700 object-cover")}
      />
    );
  }

  const hue = hueFromString(name);
  return (
    <span
      aria-hidden="true"
      className={cn(classes, "inline-flex items-center justify-center font-semibold select-none")}
      style={{ backgroundColor: `hsl(${hue} 32% 24%)`, color: `hsl(${hue} 65% 84%)` }}
    >
      {initialsOf(name)}
    </span>
  );
}
