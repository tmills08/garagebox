/** URL builders, so links are written the same way everywhere. */

type VehicleRef = { makeSlug: string; modelSlug: string; year: number };

export const routes = {
  home: () => "/",
  browse: () => "/cars",
  make: (makeSlug: string) => `/cars/${makeSlug}`,
  model: (makeSlug: string, modelSlug: string) => `/cars/${makeSlug}/${modelSlug}`,
  vehicle: (v: VehicleRef) => `/cars/${v.makeSlug}/${v.modelSlug}/${v.year}`,
  garage: (username: string) => `/garage/${username}`,
  logNew: (modelYearId?: number) => (modelYearId ? `/log?vehicle=${modelYearId}` : "/log"),
  logEdit: (ownershipId: string) => `/log/${ownershipId}/edit`,
  settings: () => "/settings",
  login: (next?: string) => (next ? `/login?next=${encodeURIComponent(next)}` : "/login"),
  signup: (next?: string) => (next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"),
} as const;
