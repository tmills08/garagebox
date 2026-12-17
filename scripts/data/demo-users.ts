/**
 * The fictional people `npm run seed:demo` creates. None of them are real: the names, places and
 * personalities were made up for Garagebox's development data. Their cars and reviews are in
 * demo-reviews.ts.
 *
 * Each person becomes an account `<username>@example.com` (example.com is reserved for examples,
 * so these addresses can never belong to anyone) with DEMO_PASSWORD, so you can sign in as any of
 * them in your local app and see a garage from the owner's side.
 */

/** Shared password for every demo account. Only ever use it on local or throwaway databases. */
export const DEMO_PASSWORD = "garagebox-demo";

export type DemoUser = {
  /** 3–20 characters: a-z, 0-9 and _ (the same rule as sign-up). Also used in the email. */
  username: string;
  /** 1–50 characters. */
  displayName: string;
  /** Up to 300 characters. */
  bio: string;
  /** Up to 60 characters. */
  location: string;
};

export const DEMO_USERS = [
  {
    username: "miata_mel",
    displayName: "Mel Hargreaves",
    bio: "Two MX-5s, one RX-8, no regrets (one regret). Most Sundays you'll find me on the Snake Pass waving at other roadsters. The weekday car is a Honda Jazz and I will defend it with my life.",
    location: "Sheffield, UK",
  },
  {
    username: "diesel_dave",
    displayName: "Dave Kowalczyk",
    bio: "Trucks only. I picked this name in 2003 because I wanted a diesel, and it took me fifteen years to actually buy one. Tows a travel trailer to the lake most summer weekends.",
    location: "Red Deer, Alberta",
  },
  {
    username: "cheerio_crumbs",
    displayName: "Priya Raman",
    bio: "Mom of three. I judge a car by how fast I can fit a car seat in the dark, in the rain, while someone screams. Personal best: 41 seconds. Proud minivan apologist.",
    location: "Columbus, Ohio",
  },
  {
    username: "400k_or_bust",
    displayName: "Ray Ochoa",
    bio: "Forty-five miles each way, five days a week, since 2005. I buy cars by asking one question: will this see 300k? Mostly undefeated. Podcast recommendations welcome.",
    location: "Bakersfield, California",
  },
  {
    username: "range_anxiety",
    displayName: "Pete Lindqvist",
    bio: "Went electric in 2013 and have logged every charging stop in a spreadsheet since. Ask me about watt-hours per mile, then leave before it gets weird.",
    location: "Vancouver, British Columbia",
  },
  {
    username: "limp_mode_lars",
    displayName: "Lars Becker",
    bio: "I buy German cars that cost less than a decent laptop, then find out why. My mechanic has a mug with my face on it. Six cars, a lot of warning lights, one truly great straight-six.",
    location: "Hamilton, Ontario",
  },
  {
    username: "first_car_fern",
    displayName: "Fern Gallagher",
    bio: "Got my licence in 2021 on the third try (parallel parking, don't ask). Three cars in and I have Opinions. My dad reads my reviews and says 'told you so' a lot.",
    location: "Halifax, Nova Scotia",
  },
  {
    username: "head_gasket_hal",
    displayName: "Hal Nakamura",
    bio: "Subarus since 1998. Yes, I know about the head gaskets. Yes, I've done them. Twice. Yes, I'd buy another one. The dog prefers the Outback and the dog gets a vote.",
    location: "Burlington, Vermont",
  },
  {
    username: "redline_rosa",
    displayName: "Rosa Delgado",
    bio: "Sensible daily, silly weekends: one reliable car so I can afford one unreliable one. Usually on the Blue Ridge Parkway at 7am, before the RVs wake up.",
    location: "Asheville, North Carolina",
  },
  {
    username: "posh_and_broke",
    displayName: "Clive Ashworth",
    bio: "I buy luxury cars at the bottom of their depreciation curve and find out why they're down there. Currently in recovery with a Lexus, the motoring equivalent of a cup of tea and a lie-down.",
    location: "Guildford, UK",
  },
  {
    username: "trail_rated_tia",
    displayName: "Tia Morales",
    bio: "If the pavement ends, I'm interested. Weekends are for trailheads, Mondays are for the car wash. I've been stuck in every kind of mud Colorado has and I'm working on a ranking.",
    location: "Denver, Colorado",
  },
  {
    username: "torque_steer_tom",
    displayName: "Tom Brennan",
    bio: "Hot hatches, manual transmissions, front-wheel drive forever. A car should be quick enough to be fun and slow enough to keep your license. Pittsburgh potholes are my natural predator.",
    location: "Pittsburgh, Pennsylvania",
  },
  {
    username: "bench_seat_gord",
    displayName: "Gord Pruitt",
    bio: "Retired. I like a bench seat, a column shifter and a trunk you could live in. Fifty years of driving and I've kicked the tires of every car I've bought. It has never once helped.",
    location: "Saskatoon, Saskatchewan",
  },
] as const satisfies readonly DemoUser[];

/** The usernames above as a type, so a misspelt `user` in demo-reviews.ts is a type error. */
export type DemoUsername = (typeof DEMO_USERS)[number]["username"];

/** "miata_mel" -> "miata_mel@example.com" */
export function demoEmail(username: string): string {
  return `${username}@example.com`;
}
