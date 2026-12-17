import type { VehicleType } from "@/lib/types";

/** Small text helpers shared by the catalogue pages and search (safe on server and client). */

/** 2004 + 2025 → "2004–2025", 2014 + 2014 → "2014", unknown → null. */
export function formatYearRange(first: number | null, last: number | null): string | null {
  if (first === null || last === null) return null;
  return first === last ? String(first) : `${first}–${last}`;
}

const BODY_STYLES: Record<VehicleType, { one: string; many: string }> = {
  car: { one: "Car", many: "Cars" },
  suv: { one: "SUV", many: "SUVs" },
  truck: { one: "Truck", many: "Trucks" },
  van: { one: "Van", many: "Vans" },
};

/** The order body styles are listed in on a make's page. */
export const BODY_STYLE_ORDER: readonly VehicleType[] = ["car", "suv", "truck", "van"];

/** "suv" → "SUV", or "SUVs" with `plural`. */
export function bodyStyleLabel(type: VehicleType, plural = false): string {
  const label = BODY_STYLES[type] ?? BODY_STYLES.car;
  return plural ? label.many : label.one;
}
