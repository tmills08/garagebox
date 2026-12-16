/**
 * Formatting helpers for dates, mileage and ratings.
 *
 * Note: none of these read the current time. With Next.js Cache Components, reading the clock
 * (Date.now(), new Date()) in a server component needs special handling, so "how long ago"
 * style text is avoided here on purpose.
 */

const MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const NUMBER = new Intl.NumberFormat("en-US");

/** Parses "2016-03-01" or an ISO timestamp as UTC (so it never shifts by a day). */
function parseDate(value: string): Date {
  return new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
}

/** "2016-03-01" → "Mar 2016" */
export function formatMonthYear(value: string): string {
  return MONTH_YEAR.format(parseDate(value));
}

/** "2026-12-16T10:00:00Z" → "Dec 16, 2026" */
export function formatDate(value: string): string {
  return DAY_MONTH_YEAR.format(parseDate(value));
}

/** "Mar 2016 – Aug 2021", or "Since Mar 2016" for a car you still own. */
export function formatOwnershipPeriod(ownedFrom: string, ownedUntil: string | null): string {
  if (!ownedUntil) return `Since ${formatMonthYear(ownedFrom)}`;
  const from = formatMonthYear(ownedFrom);
  const until = formatMonthYear(ownedUntil);
  return from === until ? from : `${from} – ${until}`;
}

/** Whole months between two "YYYY-MM-DD" dates (used for "owned for 5 years 5 months"). */
export function monthsBetween(from: string, until: string): number {
  const a = parseDate(from);
  const b = parseDate(until);
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

/** 65 → "5 yrs 5 mos", 12 → "1 yr", 3 → "3 mos" */
export function formatMonths(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "mo" : "mos"}`);
  return parts.length > 0 ? parts.join(" ") : "Under a month";
}

/** 88000 → "88,000 mi" */
export function formatMiles(miles: number): string {
  return `${NUMBER.format(miles)} mi`;
}

/** 1234 → "1,234" */
export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** Miles covered during an ownership, if both readings are known. */
export function milesDriven(start: number | null, end: number | null): number | null {
  return start !== null && end !== null && end >= start ? end - start : null;
}

/** 4.5 → "4.5", 3.756 → "3.8", null → "–" */
export function formatRating(rating: number | null): string {
  return rating === null ? "–" : rating.toFixed(1);
}

/** 1 owner, 3 owners */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

/** "Mazda MX-5" / "2014 Mazda MX-5" */
export function vehicleName(v: { makeName: string; modelName: string; year?: number }): string {
  return [v.year, v.makeName, v.modelName].filter(Boolean).join(" ");
}
