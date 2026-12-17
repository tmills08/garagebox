import { z } from "zod";
import {
  cleanMiles,
  parseRating,
  toMonthDate,
  type OwnershipFieldErrors,
  type OwnershipFormValues,
} from "@/components/log/ownership-fields";
import { MAX_MILEAGE, REVIEW_MAX_LENGTH } from "@/lib/constants";
import { formatNumber } from "@/lib/format";

/**
 * The rules for a log (an ownership), checked in the saveOwnership Server Action. They match the
 * check constraints on the ownerships table and the checks inside save_ownership, so a log that
 * passes here should never be refused by the database; this is where people get friendly
 * messages, while the database is what actually guarantees the rules.
 */

/** A log that passed every check, in the shape save_ownership wants. */
export type OwnershipInput = {
  modelYearId: number;
  /** The 1st of the month: "2016-03-01". */
  ownedFrom: string;
  /** null = "I still own it". */
  ownedUntil: string | null;
  mileageStart: number | null;
  mileageEnd: number | null;
  rating: number;
  /** Trimmed; null if left blank. */
  review: string | null;
  problems: string[];
};

export type OwnershipParseResult =
  { success: true; data: OwnershipInput } | { success: false; errors: OwnershipFieldErrors };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Log ids are UUIDs. Checking first means junk in a URL or form is a quick "not found". */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** A positive whole number, short enough to stay exact as a JavaScript number. */
const MODEL_YEAR_ID = /^[1-9]\d{0,14}$/;
const MONTH_DATE = /^\d{4}-(?:0[1-9]|1[0-2])-01$/;
const DIGITS = /^\d+$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** There are ~20 problem tags; anything far past that wasn't sent by our form. */
const MAX_PROBLEMS = 50;

/** "88000" → 88000; blank (or not a number) → null. */
function toMiles(text: string): number | null {
  return DIGITS.test(text) ? Number(text) : null;
}

/**
 * The schema works on text, as the form sends it (dates already joined into "2016-03-01",
 * mileage with its commas removed), and turns it into an OwnershipInput only once everything
 * passes. Each check only looks at well-formed values, so a bad month shows one clear message
 * rather than three confusing ones.
 *
 * `today` ("2026-12-17") is passed in rather than read from the clock, so this stays a plain
 * function. ISO dates sort as text, so `date <= today` compares them correctly.
 */
function ownershipSchema(today: string) {
  const notInFuture = (date: string) => !MONTH_DATE.test(date) || date <= today;

  const miles = z
    .string()
    .regex(/^\d*$/, "Use whole miles, like 88,000.")
    .refine(
      (text) => !DIGITS.test(text) || Number(text) <= MAX_MILEAGE,
      `That's over ${formatNumber(MAX_MILEAGE)} miles. Check for an extra zero.`,
    );

  return (
    z
      .object({
        modelYearId: z
          .string()
          .regex(MODEL_YEAR_ID, "Pick the car you owned: make, model and year."),
        ownedFrom: z
          .string()
          .regex(MONTH_DATE, "Pick the month and year you got it.")
          .refine(notInFuture, "That's in the future. Pick the month you got it."),
        ownedUntil: z
          .string()
          .regex(MONTH_DATE, "Pick the month and year you sold it, or tick “I still own it”.")
          .refine(
            notInFuture,
            "That hasn't happened yet. If it's still yours, tick “I still own it”.",
          )
          .nullable(),
        mileageStart: miles,
        mileageEnd: miles,
        rating: z
          .string()
          .refine((text) => parseRating(text) !== null, "Pick a rating from 1 to 5 stars."),
        review: z
          .string()
          .max(
            REVIEW_MAX_LENGTH,
            `Keep it to ${formatNumber(REVIEW_MAX_LENGTH)} characters or fewer.`,
          ),
        problems: z
          .array(z.string().regex(SLUG, "Pick problems from the list."))
          .max(MAX_PROBLEMS, "Pick problems from the list."),
      })
      // Rules that compare two fields. The error goes on the second field, where the fix is.
      .superRefine((log, ctx) => {
        const { ownedFrom, ownedUntil } = log;
        if (
          ownedUntil !== null &&
          MONTH_DATE.test(ownedFrom) &&
          MONTH_DATE.test(ownedUntil) &&
          ownedUntil < ownedFrom
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["ownedUntil"],
            message: "That's before you got it. Check the dates.",
          });
        }

        const start = toMiles(log.mileageStart);
        const end = toMiles(log.mileageEnd);
        if (start !== null && end !== null && end < start) {
          ctx.addIssue({
            code: "custom",
            path: ["mileageEnd"],
            message: "That's less than when you got it. Odometers only go one way (we hope).",
          });
        }
      })
      // Only runs when every check above has passed.
      .transform((log): OwnershipInput => ({
        modelYearId: Number(log.modelYearId),
        ownedFrom: log.ownedFrom,
        ownedUntil: log.ownedUntil,
        mileageStart: toMiles(log.mileageStart),
        mileageEnd: toMiles(log.mileageEnd),
        rating: Number(log.rating),
        review: log.review.trim() || null,
        problems: [...new Set(log.problems)],
      }))
  );
}

/** One text field from a submission ("" if it's missing). */
function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Reads the log form's fields from a submission, as text, the way the form shows them. */
export function readOwnershipForm(formData: FormData): OwnershipFormValues {
  return {
    modelYearId: readText(formData, "modelYearId"),
    fromMonth: readText(formData, "fromMonth"),
    fromYear: readText(formData, "fromYear"),
    untilMonth: readText(formData, "untilMonth"),
    untilYear: readText(formData, "untilYear"),
    // A ticked checkbox is sent as "on"; an unticked one isn't sent at all.
    stillOwned: formData.has("stillOwned"),
    mileageStart: readText(formData, "mileageStart"),
    mileageEnd: readText(formData, "mileageEnd"),
    rating: readText(formData, "rating"),
    // Browsers send a textarea's line breaks as "\r\n"; make each one character again, the same
    // as the counter under the review box.
    review: readText(formData, "review").replace(/\r\n?/g, "\n"),
    problems: formData
      .getAll("problems")
      .filter((value): value is string => typeof value === "string"),
  };
}

/**
 * Checks a submitted log. On success, `data` is ready for save_ownership; otherwise `errors`
 * holds a message per field (z.flattenError keeps the first path segment, so an error about any
 * problem tag is filed under `problems`).
 */
export function parseOwnership(values: OwnershipFormValues, today: string): OwnershipParseResult {
  const parsed = ownershipSchema(today).safeParse({
    modelYearId: values.modelYearId.trim(),
    ownedFrom: toMonthDate(values.fromYear, values.fromMonth),
    ownedUntil: values.stillOwned ? null : toMonthDate(values.untilYear, values.untilMonth),
    mileageStart: cleanMiles(values.mileageStart),
    mileageEnd: cleanMiles(values.mileageEnd),
    rating: values.rating.trim(),
    review: values.review,
    problems: values.problems,
  });

  if (parsed.success) return { success: true, data: parsed.data };
  return { success: false, errors: z.flattenError(parsed.error).fieldErrors };
}
