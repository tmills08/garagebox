import { CarSilhouette } from "@/components/car-silhouette";
import { cn, hueFromString } from "@/lib/cn";
import type { VehicleType } from "@/lib/types";

type Variant = "thumb" | "card" | "wide" | "hero";

const ASPECT: Record<Variant, string> = {
  thumb: "aspect-[4/3] rounded-md",
  card: "aspect-[4/3] rounded-lg",
  wide: "aspect-[16/9] rounded-lg",
  hero: "aspect-[16/10] rounded-xl sm:aspect-[21/9]",
};

/**
 * The big artwork block for a car. Shows the photo if there is one; otherwise a placeholder
 * "studio shot": a colour wash picked from the make and model (so every car gets its own
 * colour), the model year in huge outlined type, and a silhouette of the body style.
 *
 * Decorative only (aria-hidden): the car's name is always written out next to it.
 */
export function CarPoster({
  makeName,
  modelName,
  year,
  vehicleType,
  imageUrl,
  variant = "card",
  showMake = variant !== "thumb",
  className,
}: {
  makeName: string;
  modelName: string;
  year?: number;
  vehicleType: VehicleType;
  imageUrl?: string | null;
  variant?: Variant;
  showMake?: boolean;
  className?: string;
}) {
  const hue = hueFromString(`${makeName} ${modelName}`);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "@container relative isolate overflow-hidden bg-ink-800 ring-1 ring-white/5 ring-inset",
        ASPECT[variant],
        className,
      )}
    >
      {imageUrl ? (
        // A plain <img> so photos can come from any host without extra Next.js image config.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <>
          <div
            className="absolute inset-0 -z-10"
            style={{
              background: `radial-gradient(120% 95% at 72% 0%, hsl(${hue} 52% 36%) 0%, hsl(${hue} 44% 19%) 48%, hsl(${hue} 38% 8%) 100%)`,
            }}
          />
          {year !== undefined && (
            <span
              className="absolute top-[11%] left-1/2 -translate-x-1/2 font-display text-[31cqw] leading-none font-black tracking-tight text-transparent select-none"
              style={{ WebkitTextStroke: `1px hsl(${hue} 70% 82% / 0.3)` }}
            >
              {year}
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-black/55 to-transparent" />
          <div className="absolute bottom-[8%] left-1/2 h-[7%] w-[74%] -translate-x-1/2 rounded-[50%] bg-black/70 blur-[3cqw]" />
          <CarSilhouette
            type={vehicleType}
            hue={hue}
            className="absolute bottom-[8%] left-1/2 w-[82%] -translate-x-1/2"
          />
          {showMake && (
            <span
              className="absolute top-[7%] left-[6%] text-[max(9px,3.1cqw)] font-semibold tracking-[0.22em] uppercase"
              style={{ color: `hsl(${hue} 55% 82% / 0.75)` }}
            >
              {makeName}
            </span>
          )}
        </>
      )}
    </div>
  );
}
