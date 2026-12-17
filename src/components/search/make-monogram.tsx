import { cn, hueFromString } from "@/lib/cn";

/**
 * A make's initial on a colour picked from its name, standing in for a logo (we don't ship car
 * makers' trademarks). Same 4:3 shape as a thumbnail poster so lists line up. Decorative: the
 * make's name is always written next to it. Size the letter with a text-* class.
 */
export function MakeMonogram({ name, className }: { name: string; className?: string }) {
  const hue = hueFromString(name);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex aspect-[4/3] shrink-0 items-center justify-center rounded-md font-display font-semibold ring-1 ring-white/5 select-none ring-inset",
        className,
      )}
      style={{
        background: `radial-gradient(120% 120% at 75% 0%, hsl(${hue} 42% 30%) 0%, hsl(${hue} 36% 13%) 100%)`,
        color: `hsl(${hue} 60% 84%)`,
      }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
