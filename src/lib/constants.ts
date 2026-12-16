/** Star ratings: 1 to 5 in half-star steps (matches the check constraint in the database). */
export const MIN_RATING = 1;
export const MAX_RATING = 5;
export const RATING_STEP = 0.5;

/** "Highest rated" only includes model-years with at least this many ratings. */
export const MIN_RATINGS_FOR_RANKING = 2;

export const REVIEW_MAX_LENGTH = 10_000;
export const MAX_MILEAGE = 2_000_000;

/** First model year in the catalogue, and the earliest year the ownership form offers. */
export const FIRST_CATALOGUE_YEAR = 2000;
