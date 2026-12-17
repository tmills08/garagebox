import { FIRST_CATALOGUE_YEAR, MAX_RATING, MIN_RATING, RATING_STEP } from "@/lib/constants";

/**
 * Shared by the log form (in the browser) and its Server Actions (on the server): the shape of
 * the form's values, what the actions send back, and small helpers that both sides need.
 *
 * Kept apart from the zod rules (src/lib/validation/ownership.ts), so the browser bundle doesn't
 * pull in zod.
 */

/** Everything the log form submits, as text, the way the fields show it ("88,000", "4.5"). */
export type OwnershipFormValues = {
  /** The chosen model-year's id, from the car picker's hidden input. */
  modelYearId: string;
  /** Month "1"–"12" and year "2016". The database stores the 1st of that month. */
  fromMonth: string;
  fromYear: string;
  untilMonth: string;
  untilYear: string;
  /** "I still own it" is ticked, so there's no end date. */
  stillOwned: boolean;
  /** Odometer readings in miles, as typed ("88,000"). Blank means "don't know". */
  mileageStart: string;
  mileageEnd: string;
  /** "1" to "5" in half steps, or "" if no star was picked. */
  rating: string;
  review: string;
  /** Problem tag slugs ("gearbox", "rust"). */
  problems: string[];
};

/** The fields an error can belong to. Each date counts as one field, though it's two selects. */
export type OwnershipField =
  | "modelYearId"
  | "ownedFrom"
  | "ownedUntil"
  | "mileageStart"
  | "mileageEnd"
  | "rating"
  | "review"
  | "problems";

export type OwnershipFieldErrors = Partial<Record<OwnershipField, string[]>>;

/** What saveOwnership sends back to the form: the `state` from useActionState. */
export type OwnershipFormState = {
  /** What was submitted, so the fields can show it again. */
  values?: OwnershipFormValues;
  errors?: OwnershipFieldErrors;
  /** A problem with the whole form rather than one field. */
  message?: string;
};

/** What deleteOwnership sends back. It only returns when something went wrong. */
export type DeleteLogState = { message?: string };

export const EMPTY_OWNERSHIP_VALUES: OwnershipFormValues = {
  modelYearId: "",
  fromMonth: "",
  fromYear: "",
  untilMonth: "",
  untilYear: "",
  stillOwned: false,
  mileageStart: "",
  mileageEnd: "",
  rating: "",
  review: "",
  problems: [],
};

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Long enough for "2,000,000" with a few stray spaces; the real check is on the server. */
export const MILEAGE_INPUT_MAX_LENGTH = 12;

/** Every rating someone can give: 1, 1.5, 2 … 5. */
export const RATING_VALUES: readonly number[] = Array.from(
  { length: Math.round((MAX_RATING - MIN_RATING) / RATING_STEP) + 1 },
  (_, index) => MIN_RATING + index * RATING_STEP,
);

/** The word shown next to the stars, keyed by the rating as text ("4.5"). */
const RATING_WORDS: Record<string, string> = {
  "1": "Avoid",
  "1.5": "Rough",
  "2": "Poor",
  "2.5": "Meh",
  "3": "Fine",
  "3.5": "Decent",
  "4": "Good",
  "4.5": "Great",
  "5": "Loved it",
};

/** 4.5 → "Great" */
export function ratingWord(rating: number): string {
  return RATING_WORDS[String(rating)] ?? "";
}

/** "4.5" → 4.5, but only for a rating someone can actually give; anything else → null. */
export function parseRating(text: string): number | null {
  if (text.trim() === "") return null;
  const value = Number(text);
  return RATING_VALUES.includes(value) ? value : null;
}

/**
 * The month and year from the form as a date for the database: ("2016", "3") → "2016-03-01".
 * Returns "" if either part is missing or isn't a real month or year.
 */
export function toMonthDate(year: string, month: string): string {
  if (!/^\d{4}$/.test(year) || !/^(?:[1-9]|1[0-2])$/.test(month)) return "";
  return `${year}-${month.padStart(2, "0")}-01`;
}

/** The other way: "2016-03-01" → { year: "2016", month: "3" }; null → blanks. */
export function fromMonthDate(date: string | null): { year: string; month: string } {
  if (!date) return { year: "", month: "" };
  return { year: date.slice(0, 4), month: String(Number(date.slice(5, 7))) };
}

/** People type mileage the way it's written ("88,000", "88 000"); keep just the digits' text. */
export function cleanMiles(text: string): string {
  return text.replace(/[\s,]/g, "");
}

/**
 * The years someone could have owned a car of `modelYear`, newest first. Cars go on sale the
 * year before their model year, so a 2014 model offers 2013 to this year. With no car chosen yet,
 * it's every year since the catalogue starts.
 */
export function ownershipYears(modelYear: number | null, currentYear: number): number[] {
  const earliest = modelYear === null ? FIRST_CATALOGUE_YEAR : modelYear - 1;
  const years: number[] = [];
  for (let year = currentYear; year >= earliest; year--) years.push(year);
  return years;
}

/** Joins ids for aria-describedby, skipping the ones not on the page right now. */
export function describedBy(...ids: (string | false | null | undefined)[]): string | undefined {
  return ids.filter(Boolean).join(" ") || undefined;
}
