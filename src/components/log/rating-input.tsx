"use client";

import { useId, useState } from "react";
import { describedBy, parseRating, ratingWord } from "@/components/log/ownership-fields";
import { StarIcon } from "@/components/star-rating";
import { FieldError, Hint } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { formatRating } from "@/lib/format";

const STARS = [1, 2, 3, 4, 5];

type Area = "whole" | "left" | "right";

const AREA_CLASSES: Record<Area, string> = {
  whole: "inset-0",
  left: "inset-y-0 left-0 w-1/2",
  right: "inset-y-0 right-0 w-1/2",
};

/**
 * The clickable parts of each star and the rating each gives. Ratings start at 1, so the first
 * star is one whole target; every other star has its half rating on the left (3.5 on the fourth
 * star) and its whole rating on the right (4).
 */
function targetsFor(star: number): { value: number; area: Area }[] {
  if (star === 1) return [{ value: 1, area: "whole" }];
  return [
    { value: star - 0.5, area: "left" },
    { value: star, area: "right" },
  ];
}

/** What a screen reader says for each choice: "4.5 stars, Great". */
function choiceLabel(value: number): string {
  return `${value} ${value === 1 ? "star" : "stars"}, ${ratingWord(value)}`;
}

/**
 * Pick 1 to 5 stars in half steps.
 *
 * Underneath it's nine ordinary radio buttons (name="rating", values 1, 1.5 … 5), visually hidden
 * and stretched over the halves of five big stars. Because they're real radios in one group, the
 * browser does the hard parts: Tab moves into the group, the arrow keys step half a star at a
 * time, the form submits the checked value, and screen readers announce "4.5 stars, Great,
 * radio button, 8 of 9". Hovering previews a rating before you click.
 */
export function RatingInput({
  name = "rating",
  defaultValue,
  errors,
}: {
  name?: string;
  /** The rating as text ("4.5"), or "" for none yet. */
  defaultValue: string;
  errors?: string[];
}) {
  const id = useId();
  const legendId = `${id}-legend`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const invalid = Boolean(errors?.length);

  const [selected, setSelected] = useState<number | null>(() => parseRating(defaultValue));
  const [hovered, setHovered] = useState<number | null>(null);
  // While the pointer is over the stars they show what a click would give.
  const shown = hovered ?? selected;

  return (
    // role="radiogroup" lets the whole group be marked required and invalid; the name still
    // comes from the legend.
    <fieldset
      role="radiogroup"
      aria-labelledby={legendId}
      aria-required="true"
      aria-invalid={invalid ? true : undefined}
      aria-describedby={describedBy(hintId, invalid && errorId)}
    >
      <legend id={legendId} className="mb-2 block text-sm font-medium text-ink-200">
        Your rating
      </legend>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div
          className={cn(
            "flex gap-0.5 rounded-lg p-1",
            // The radios themselves are invisible, so the focus ring goes around all the stars.
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
            invalid && "ring-1 ring-danger/60 ring-inset",
          )}
          onPointerLeave={() => setHovered(null)}
        >
          {STARS.map((star) => {
            // How much of this star to colour in: 0, a half, or all of it.
            const fill = shown === null ? 0 : Math.max(0, Math.min(1, shown - (star - 1)));
            return (
              <span key={star} className="relative size-11 shrink-0 sm:size-12">
                <StarIcon className="absolute inset-0 size-full text-ink-700" />
                {fill > 0 && (
                  <span
                    className="absolute inset-y-0 left-0 overflow-hidden"
                    style={{ width: `${fill * 100}%` }}
                  >
                    <StarIcon
                      className={cn(
                        "size-11 max-w-none sm:size-12",
                        hovered === null ? "text-accent" : "text-accent-strong",
                      )}
                    />
                  </span>
                )}
                {targetsFor(star).map(({ value, area }) => (
                  <label
                    key={value}
                    className={cn("absolute cursor-pointer", AREA_CLASSES[area])}
                    onPointerEnter={() => setHovered(value)}
                  >
                    <input
                      type="radio"
                      name={name}
                      value={String(value)}
                      checked={selected === value}
                      onChange={() => setSelected(value)}
                      required
                      aria-label={choiceLabel(value)}
                      className="sr-only"
                    />
                  </label>
                ))}
              </span>
            );
          })}
        </div>

        {/* The same information the radios give screen readers, so it's hidden from them. */}
        <p aria-hidden="true" className="flex min-h-10 items-baseline gap-2">
          {shown === null ? (
            <span className="text-sm text-ink-400">No stars yet</span>
          ) : (
            <>
              <span className="font-display text-3xl leading-none font-semibold text-ink-50 tabular-nums">
                {formatRating(shown)}
              </span>
              <span className="text-sm font-semibold tracking-wide text-accent uppercase">
                {ratingWord(shown)}
              </span>
            </>
          )}
        </p>
      </div>

      <Hint id={hintId}>
        Tap the left half of a star for half a star. With a keyboard, the arrow keys step by halves.
      </Hint>
      <FieldError id={errorId} errors={errors} />
    </fieldset>
  );
}
