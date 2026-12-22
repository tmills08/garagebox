/**
 * The shapes the UI works with. Database rows (snake_case, from database.types.ts) are mapped
 * into these camelCase types in src/lib/data/, so components never deal with raw query results.
 */

export type VehicleType = "car" | "suv" | "truck" | "van";

/** A model-year ("2014 Mazda MX-5") plus its stats. */
export type VehicleSummary = {
  modelYearId: number;
  year: number;
  modelId: number;
  modelName: string;
  modelSlug: string;
  makeName: string;
  makeSlug: string;
  vehicleType: VehicleType;
  imageUrl: string | null;
  ratingAvg: number | null;
  ratingCount: number;
  ownerCount: number;
  reviewCount: number;
};

/** The signed-in user, as the header and "is this mine?" checks need them. */
export type Viewer = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

/** The public face of a user, shown next to their logs. */
export type Author = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  /** A made-up account from the demo seed: its logs are labelled as examples. */
  isDemo: boolean;
};

export type ProblemTag = { slug: string; label: string };

/** One logged ownership: who, which car, when, mileage, rating, review, problems. */
export type OwnershipLog = {
  id: string;
  ownedFrom: string; // "2016-03-01"
  ownedUntil: string | null; // null = still owned
  mileageStart: number | null;
  mileageEnd: number | null;
  rating: number;
  review: string | null;
  createdAt: string;
  author: Author;
  vehicle: VehicleSummary;
  problems: ProblemTag[];
};
