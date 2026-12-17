import type { DemoUsername } from "./demo-users";

/**
 * The cars `npm run seed:demo` logs for the demo users: who owned what, when, the mileage, a
 * rating, any problems and a review. Every person and review is fictional. The problems are the
 * kind real owners widely report, told as one person's experience, not as facts about every car.
 *
 * Rules (the seed checks them all and stops, naming the entry, if one is broken):
 * - `make` and `model` are catalogue slugs (as in /cars/mazda/mx-5/2014), and the year must exist
 *   in the catalogue: some models skip years. A car that isn't found is skipped with a warning.
 * - `from` and `until` are "YYYY-MM". `until: null` means they still own it, and `mileageEnd` is
 *   then today's reading. Nobody can own a car before January of the year before its model year.
 * - Ratings run from 1 to 5 in half stars. `review: null` makes a rating-only log.
 *
 * Entries are grouped by person, current cars first. The seed dates the logs over the last 60
 * days, taking one entry from each person in turn, so each person's first entry is among the
 * newest on the home page.
 */

/** The 22 problem tags created by the ownerships migration (the seed checks the database too). */
export const PROBLEM_SLUGS = [
  "engine",
  "gearbox",
  "clutch",
  "electrics",
  "rust",
  "suspension",
  "brakes",
  "steering",
  "cooling",
  "turbo",
  "timing",
  "head-gasket",
  "oil-consumption",
  "exhaust",
  "fuel-system",
  "air-con",
  "infotainment",
  "interior",
  "leaks",
  "paint",
  "sensors",
  "battery",
] as const;

export type ProblemSlug = (typeof PROBLEM_SLUGS)[number];

export type DemoReview = {
  /** A username from demo-users.ts. */
  user: DemoUsername;
  /** Make and model slugs from the catalogue, plus the model year. */
  make: string;
  model: string;
  year: number;
  /** "YYYY-MM" when they bought it, and when they sold it (null = they still own it). */
  from: string;
  until: string | null;
  /** Odometer in miles when bought, and when sold (or today, for a car they still own). */
  mileageStart: number | null;
  mileageEnd: number | null;
  /** 1 to 5 stars in half steps. */
  rating: number;
  problems: ProblemSlug[];
  /** null = a rating-only log. */
  review: string | null;
};

/**
 * Lets the reviews below be written as wrapped, indented text: line breaks inside a paragraph
 * become spaces, a blank line starts a new paragraph, and the indentation is dropped.
 */
function prose(strings: TemplateStringsArray): string {
  return strings
    .join("")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim().replace(/\s*\n\s*/g, " "))
    .filter((paragraph) => paragraph !== "")
    .join("\n\n");
}

export const DEMO_REVIEWS: DemoReview[] = [
  // ── miata_mel: an MX-5 lifer in Sheffield ──────────────────────────────────────────────────
  {
    user: "miata_mel",
    make: "mazda",
    model: "mx-5",
    year: 2014,
    from: "2017-04",
    until: null,
    mileageStart: 36_900,
    mileageEnd: 83_400,
    rating: 5,
    problems: ["rust"],
    review: prose`
      This is the car I'll be buried in, assuming the rear sills last that long.

      The steering is the whole point. It talks to you constantly, in a calm voice, about exactly
      what the front tyres are doing. Nothing I've driven since, including cars that cost four
      times as much, has felt this connected at sensible speeds. You can enjoy it at 40mph, which
      in the UK is the only speed you're allowed to enjoy anything.

      The bad news is rust. The plastic sill covers hide it, and when they came off for the 2022
      MOT both rear sills were crispy: £900 to cut out and weld in new sections. I'd kept it off
      salted roads for years, so don't assume a garaged one is safe. Take the covers off before
      you buy.

      Otherwise: tyres, oil, clearing the soft-top drains every autumn, and a lot of grinning.
    `,
  },
  {
    user: "miata_mel",
    make: "honda",
    model: "fit",
    year: 2017,
    from: "2019-10",
    until: null,
    mileageStart: 21_400,
    mileageEnd: 78_900,
    rating: 4,
    problems: [],
    review: prose`
      Honda calls it the Jazz over here. It's the most sensible thing I own, and it makes the
      MX-5 feel like an event every time I swap keys. The rear seats flip up or fold flat, so it
      swallowed a flat-pack wardrobe whole, it does 50mpg on the motorway, and in seven years it
      has needed tyres, oil and nothing else. Dull? Yes. Dull is the point.
    `,
  },
  {
    user: "miata_mel",
    make: "mazda",
    model: "rx-8",
    year: 2009,
    from: "2015-09",
    until: "2017-03",
    mileageStart: 61_200,
    mileageEnd: 72_900,
    rating: 3,
    problems: ["oil-consumption", "engine"],
    review: prose`
      I wanted an MX-5 with back seats and a rotary engine, and that's exactly what I got, for
      better and worse.

      It burns oil on purpose (the engine injects a little to keep the rotor seals happy), so I
      topped up a litre every thousand miles or so and kept a bottle in the boot like a hip
      flask. It drank petrol as if it was being paid to. I flooded it once by starting it cold
      and moving it ten feet, and spent an evening in a car park learning the de-flooding
      procedure.

      But at 9,000rpm it sounds like nothing else on earth, and the chassis is gorgeous. I sold
      it at 73k, because every forum thread about compression tests made my stomach hurt.
    `,
  },
  {
    user: "miata_mel",
    make: "mazda",
    model: "mx-5",
    year: 2002,
    from: "2011-04",
    until: "2015-08",
    mileageStart: 78_400,
    mileageEnd: 118_900,
    rating: 4.5,
    problems: ["rust", "leaks"],
    review: prose`
      My first MX-5, bought with my first proper pay cheque. It leaked into the passenger
      footwell for a year until someone at a meet showed me the soft-top drain holes behind the
      seats. The rear arches and sills were patched twice to get through the MOT. None of that
      mattered: it weighed nothing, it turned in like a go-kart and it started every single
      morning. I sold it to a student who promised to keep the drains clear. I hope she did.
    `,
  },

  // ── diesel_dave: trucks only, central Alberta ──────────────────────────────────────────────
  {
    user: "diesel_dave",
    make: "ram",
    model: "1500",
    year: 2016,
    from: "2018-10",
    until: null,
    mileageStart: 34_200,
    mileageEnd: 139_600,
    rating: 4,
    problems: ["exhaust", "sensors"],
    review: prose`
      Finally, the diesel. It's the 3.0 EcoDiesel, which the proper diesel guys at the
      campground call a "diesel-flavoured snack", and they're not wrong. But it pulls our
      24-foot trailer to Sylvan Lake without any drama and does 26 mpg empty on the highway.

      Problems: the EGR cooler was replaced under a recall, and at 88k a DEF sensor failed,
      which put a countdown on the dash saying the engine wouldn't restart in 150 miles. Nothing
      focuses the mind on Highway 2 like a countdown.

      The rear coil springs make it ride better empty than any truck I've had, and it's the best
      interior I've sat in by a mile. The heated steering wheel alone is worth a star in Alberta.
    `,
  },
  {
    user: "diesel_dave",
    make: "ford",
    model: "f-150",
    year: 2011,
    from: "2012-03",
    until: "2018-09",
    mileageStart: 18_400,
    mileageEnd: 116_300,
    rating: 3.5,
    problems: ["turbo", "timing", "electrics"],
    review: prose`
      3.5 EcoBoost, the first year they made it, and I was the guinea pig.

      On damp mornings it would stumble under load like it had the hiccups. It turned out to be
      condensation collecting in the intercooler; after two software updates, a redesigned
      intercooler finally fixed it. From about 95k it rattled for a second or two on cold
      starts, and at 104k I paid $2,400 for a timing chain and cam phasers. Then the door lock
      actuators died one by one, like a slow horror movie.

      All that said, the power was incredible for the time: it towed like a V8 and used less gas
      than one when it was empty. I'd buy a later one. I would not buy a 2011 again.
    `,
  },
  {
    user: "diesel_dave",
    make: "ford",
    model: "ranger",
    year: 2004,
    from: "2006-05",
    until: "2012-02",
    mileageStart: 31_600,
    mileageEnd: 102_400,
    rating: 4,
    problems: ["rust"],
    review: prose`
      I downsized from a full-size when gas hit a dollar a litre, and regretted it the first time
      I towed anything. But as a truck for one guy and a toolbox it was perfect: 4.0 V6,
      five-speed manual, crank windows, nothing to break. The heater had two settings, off and
      surface of the sun. The cab corners and rockers started bubbling by year three and had
      holes in them by the time I sold it. It never once left me stranded.
    `,
  },
  {
    user: "diesel_dave",
    make: "ford",
    model: "f-150",
    year: 2000,
    from: "2003-06",
    until: "2006-04",
    mileageStart: 58_000,
    mileageEnd: 99_700,
    rating: 3.5,
    problems: [],
    review: null,
  },

  // ── cheerio_crumbs: three kids, three minivans, Ohio ───────────────────────────────────────
  {
    user: "cheerio_crumbs",
    make: "toyota",
    model: "sienna",
    year: 2018,
    from: "2023-09",
    until: null,
    mileageStart: 52_300,
    mileageEnd: 91_800,
    rating: 4.5,
    problems: ["infotainment"],
    review: prose`
      Third van, finally the right one.

      It's all-wheel drive, which in Ohio matters about four days a year, and on those four days
      it matters enormously. The sliding doors open every single time I press the button, which
      after the Odyssey feels like a miracle. There's a proper third row, so there's always room
      for the friend who "just needs a ride home".

      The infotainment is from the Stone Age. I gave up on it and stuck my phone to the dash with
      a $20 mount like a caveman. It's not quick, it's not pretty, and the third row will smell
      of cheese crackers forever.

      But nothing has broken. Three kids, one dog, 39,000 miles of crushed snacks, and nothing
      has broken.
    `,
  },
  {
    user: "cheerio_crumbs",
    make: "dodge",
    model: "grand-caravan",
    year: 2014,
    from: "2021-06",
    until: "2023-08",
    mileageStart: 71_200,
    mileageEnd: 98_400,
    rating: 3,
    problems: ["electrics", "interior"],
    review: prose`
      Bought in a hurry when the Odyssey's transmission gave up. Stow 'n Go is genuinely
      brilliant: the middle seats fold into the floor and suddenly you own a cargo van. It moved
      an entire flat-pack kitchen.

      Everything else rattled: the dash, the sliding doors, and something in the back I never
      found despite crawling around with a flashlight. The electrics had a sense of humor. The
      horn went off by itself in a grocery store parking lot, twice, and the shop blamed a power
      module under the hood. Cheap to buy, cheap to fix, and I never fully trusted it.
    `,
  },
  {
    user: "cheerio_crumbs",
    make: "honda",
    model: "odyssey",
    year: 2009,
    from: "2018-06",
    until: "2021-05",
    mileageStart: 98_600,
    mileageEnd: 135_200,
    rating: 2.5,
    problems: ["gearbox", "engine", "electrics"],
    review: prose`
      Everyone told me Odysseys last forever. The engine might have. The transmission started
      slipping between second and third at about 120k, then flared so badly on a freeway on-ramp
      that I pulled over and had a little cry, with a baby in the back. The shop quoted more than
      I'd paid for the van.

      Before that there were smaller things: a shudder at idle that turned out to be worn engine
      mounts (something to do with the system that shuts off cylinders to save gas, apparently),
      and a power sliding door that worked on alternate Tuesdays.

      Lovely to drive, roomy, perfect cupholders. But I can't give it more than two and a half
      stars after what that transmission cost me.
    `,
  },
  {
    user: "cheerio_crumbs",
    make: "jeep",
    model: "wrangler",
    year: 2015,
    from: "2016-04",
    until: "2018-05",
    mileageStart: 14_100,
    mileageEnd: 39_800,
    rating: 3,
    problems: ["leaks"],
    review: prose`
      My pre-kids Jeep. In summer, with the doors off and the top down, it's the most fun you can
      have at 45 mph. In winter the soft top leaked in a way that felt personal, and at 70 the
      wind noise was like sitting inside a drum.

      I sold it six months into my first pregnancy, when I realized I'd be climbing into the back
      to buckle a car seat through a zip-up window. It held its value better than anything I've
      owned since. That's the one thing everyone tells you about Wranglers, and it's true.
    `,
  },
  {
    user: "cheerio_crumbs",
    make: "honda",
    model: "civic",
    year: 2012,
    from: "2013-02",
    until: "2016-03",
    mileageStart: 11_200,
    mileageEnd: 47_100,
    rating: 4,
    problems: [],
    review: null,
  },
  {
    user: "cheerio_crumbs",
    make: "nissan",
    model: "altima",
    year: 2010,
    from: "2010-09",
    until: "2013-01",
    mileageStart: 9_800,
    mileageEnd: 44_100,
    rating: 2,
    problems: ["gearbox"],
    review: prose`
      My first car after college. Around 40k the CVT started whining like a dentist's drill,
      then it began hesitating whenever I floored it to merge, which is exactly when you need it
      not to. Nissan replaced the transmission under an extended warranty, which was decent of
      them, but by then I'd decided we were breaking up. Comfortable, roomy, forgettable.
    `,
  },

  // ── 400k_or_bust: ninety miles a day, every weekday ────────────────────────────────────────
  {
    user: "400k_or_bust",
    make: "chevrolet",
    model: "bolt-ev",
    year: 2017,
    from: "2020-08",
    until: null,
    mileageStart: 29_500,
    mileageEnd: 181_600,
    rating: 4.5,
    problems: ["battery"],
    review: prose`
      I did the math on what I'd spent on gas over fifteen years of commuting and had to sit
      down. Charging at home overnight costs less than my morning coffee, and there's no oil to
      change, which at 24,000 miles a year gives me a lot of Saturday mornings back.

      Then the battery recall. The whole pack was replaced at 74k, so I effectively got a new
      battery for free, and the range went back to about 250 miles. My commute barely dents it.

      The seats are bad. Flat, thin, park-bench bad. I bought a lumbar cushion in the first week
      and it's still there. Five stars, minus half a star for my lower back.
    `,
  },
  {
    user: "400k_or_bust",
    make: "ford",
    model: "focus",
    year: 2013,
    from: "2019-02",
    until: "2020-07",
    mileageStart: 64_000,
    mileageEnd: 99_300,
    rating: 1.5,
    problems: ["gearbox", "clutch"],
    review: prose`
      The automatic. Ford called it PowerShift; it's really a dual-clutch, and it hated
      stop-and-go traffic, which is all the last ten miles of my commute is. It shuddered pulling
      away like it was nervous about something, and every so often it hesitated and then
      lurched, which is a fun thing to happen in a busy intersection.

      The clutches were replaced under Ford's extended warranty at 71k. It was shuddering again
      by 86k. I sold it at 99k to someone who didn't take it for a test drive, and I still feel a
      little bad about that.

      It handled nicely, for what it's worth.
    `,
  },
  {
    user: "400k_or_bust",
    make: "honda",
    model: "civic",
    year: 2012,
    from: "2014-07",
    until: "2019-01",
    mileageStart: 31_400,
    mileageEnd: 157_600,
    rating: 4.5,
    problems: ["air-con"],
    review: prose`
      40 mpg on the highway if I kept it under 70, which on Highway 99 at 6am takes real courage.
      The road noise is bad; I listened to podcasts at volume 30 for four and a half years. The
      A/C compressor died at 131k in July, which in Bakersfield is a medical emergency, not a
      repair. Apart from that: oil, tires and brakes, and nothing else for 126,000 miles.
    `,
  },
  {
    user: "400k_or_bust",
    make: "toyota",
    model: "camry",
    year: 2003,
    from: "2009-03",
    until: "2014-06",
    mileageStart: 96_200,
    mileageEnd: 241_800,
    rating: 5,
    problems: ["oil-consumption"],
    review: prose`
      From about 180k it burned a quart every 1,500 miles, which I'm told is a thing with this
      four-cylinder. I kept a jug of oil in the trunk and checked the dipstick every Friday. That
      was the only drama in 145,000 miles. It never once left me on the side of the 99. I sold it
      at 241k to a college kid, and I'd bet money it's still running.
    `,
  },
  {
    user: "400k_or_bust",
    make: "honda",
    model: "accord",
    year: 2001,
    from: "2005-01",
    until: "2009-02",
    mileageStart: 62_300,
    mileageEnd: 172_400,
    rating: 3,
    problems: ["gearbox"],
    review: prose`
      The automatic transmission died at 158k, which from what I read afterwards was practically
      a scheduled event on these. Honda paid part of the rebuild as goodwill, which I didn't
      expect. The rest of it was pure Honda: comfortable, frugal, boring in a good way. It taught
      me to ask about the transmission first on every car I've looked at since.
    `,
  },

  // ── range_anxiety: electric since 2013, Vancouver ──────────────────────────────────────────
  {
    user: "range_anxiety",
    make: "tesla",
    model: "model-3",
    year: 2019,
    from: "2023-03",
    until: null,
    mileageStart: 48_200,
    mileageEnd: 81_900,
    rating: 3.5,
    problems: ["paint", "leaks", "sensors"],
    review: prose`
      The best drivetrain I've owned, wrapped in the worst build quality.

      The good: it's quick and efficient (about 250 watt-hours a mile in summer and 320 in
      winter; yes, there's a spreadsheet), and on a road trip the charging network is still the
      best thing about it. Vancouver to Kelowna is one stop and a coffee.

      The bad: the panel gaps were uneven when I got it, the trunk took on water after car
      washes until a seal was replaced, and it has phantom-braked twice on the Coquihalla, hard
      enough to put my coffee in the footwell. I drive with my foot hovering now. And putting
      every control in the touchscreen is fine until you need the wipers in a hurry.
    `,
  },
  {
    user: "range_anxiety",
    make: "chevrolet",
    model: "bolt-ev",
    year: 2017,
    from: "2019-04",
    until: "2023-02",
    mileageStart: 12_300,
    mileageEnd: 51_900,
    rating: 4,
    problems: ["battery"],
    review: prose`
      The car that made EVs feel normal to me: 238 miles of range, a hatchback, no drama. Then
      the battery recall meant months of keeping it under 80% charge and parking it outside,
      followed by a brand-new pack in 2022, so I sold it with a better battery than I bought it
      with. Weak spots: fast charging tops out around 55 kW, so road trips meant a lot of
      standing around in the rain, and the seats are as bad as everyone says.
    `,
  },
  {
    user: "range_anxiety",
    make: "bmw",
    model: "i3",
    year: 2014,
    from: "2016-09",
    until: "2019-03",
    mileageStart: 21_000,
    mileageEnd: 47_600,
    rating: 4,
    problems: ["sensors"],
    review: prose`
      Looks like a running shoe, drives like a go-kart, and it's built out of carbon fibre like a
      race car. Mine had the range extender, a little two-cylinder engine under the cargo floor
      that sounds like a lawnmower in a cupboard, but it meant I could get to Whistler and back
      without planning my life around one charger.

      It showed a "drivetrain malfunction" warning twice, and both times the fix was a software
      update. The skinny tires are scary in the rain, and the rear-hinged back doors are a
      nightmare in a tight parkade. Still the most interesting car I've owned.
    `,
  },
  {
    user: "range_anxiety",
    make: "nissan",
    model: "leaf",
    year: 2012,
    from: "2013-05",
    until: "2016-08",
    mileageStart: 9_800,
    mileageEnd: 41_300,
    rating: 3,
    problems: ["battery"],
    review: prose`
      Range when I bought it: about 73 miles. Range when I sold it: depends how you feel about
      hills. It lost two of its twelve battery bars in three years, even in Vancouver's mild
      weather, and by the end I was planning grocery runs like a mountaineering expedition.

      As a city car it was perfect: silent, cheap to run, and it made me an EV person for life.
      Three stars, and one of them is for the conversion.
    `,
  },
  {
    user: "range_anxiety",
    make: "toyota",
    model: "camry",
    year: 2003,
    from: "2006-08",
    until: "2013-04",
    mileageStart: 38_400,
    mileageEnd: 109_200,
    rating: 4,
    problems: [],
    review: prose`
      My last gas car. I sold it with 109k on the clock and nothing wrong with it, which made
      switching to electric feel like leaving a perfectly good relationship.
    `,
  },

  // ── limp_mode_lars: cheap old German cars, Hamilton ────────────────────────────────────────
  {
    user: "limp_mode_lars",
    make: "bmw",
    model: "328i",
    year: 2012,
    from: "2023-12",
    until: null,
    mileageStart: 118_300,
    mileageEnd: 148_900,
    rating: 4,
    problems: ["engine"],
    review: prose`
      I'd read enough forum horror stories about this engine's timing chain guides that I paid
      to have the chain and guides replaced at 120k, before anything could go wrong. Learning is
      possible! Since then, just a leaking oil filter housing gasket, which on a BMW is less a
      fault than a season.

      It's the best-driving cheap German car I've had: light steering, an eager engine and 34
      mpg on the 403 if I behave. It has gone more than a year without a single warning light. I
      don't trust it. I check the dash like a nervous parent.
    `,
  },
  {
    user: "limp_mode_lars",
    make: "mercedes-benz",
    model: "e-class",
    year: 2003,
    from: "2022-01",
    until: "2023-11",
    mileageStart: 139_400,
    mileageEnd: 151_200,
    rating: 2,
    problems: ["suspension", "brakes", "electrics"],
    review: prose`
      "It was a $70,000 car once" is a sentence I now understand to be a warning.

      It had air suspension, which lowered the car onto its bump stops overnight like a tired
      camel kneeling down: a front strut first, then the compressor. It also had the early
      electronic brake system, and the day the brake warning came on I learned more about brake
      pressure accumulators than anyone needs to know. The seat memory buttons remembered
      nothing.

      When it worked, it was the most relaxing car I've owned. It spent about a third of my
      ownership at the shop, which is why the mileage is so low.
    `,
  },
  {
    user: "limp_mode_lars",
    make: "volkswagen",
    model: "passat",
    year: 2006,
    from: "2019-10",
    until: "2021-12",
    mileageStart: 121_400,
    mileageEnd: 146_900,
    rating: 3,
    problems: ["engine"],
    review: null,
  },
  {
    user: "limp_mode_lars",
    make: "mini",
    model: "cooper",
    year: 2007,
    from: "2018-06",
    until: "2019-09",
    mileageStart: 88_100,
    mileageEnd: 102_600,
    rating: 2.5,
    problems: ["timing", "oil-consumption", "cooling"],
    review: prose`
      Technically German (BMW engineering, even if it was built in Oxford), so it counts.

      The rattle on cold starts turned out to be the timing chain tensioner, which judging by
      the forums is less a question of if than when. It used a quart of oil every thousand miles.
      The thermostat housing dripped coolant onto the hot exhaust, so the car smelled like burnt
      maple syrup at every red light, which in Canada is almost patriotic.

      It handled like a shopping cart with ambitions, and I mean that kindly. Fifteen months was
      enough.
    `,
  },
  {
    user: "limp_mode_lars",
    make: "bmw",
    model: "335i",
    year: 2008,
    from: "2015-11",
    until: "2018-05",
    mileageStart: 96_200,
    mileageEnd: 128_700,
    rating: 3.5,
    problems: ["fuel-system", "cooling", "turbo"],
    review: prose`
      The twin-turbo straight-six is the best engine I've ever owned, and also the reason I know
      my mechanic's kids' names.

      The high-pressure fuel pump went at 101k: long cranking, then limp mode on the 403, which
      is very on-brand for me. The electric water pump quit at 117k with no warning at all. And
      from about 3,000 rpm the wastegates rattled like a tin of coins.

      But fifteen seconds on an on-ramp and you forgive everything. I'd have another one
      tomorrow, if somebody else was paying.
    `,
  },
  {
    user: "limp_mode_lars",
    make: "audi",
    model: "a4",
    year: 2004,
    from: "2014-04",
    until: "2015-10",
    mileageStart: 128_200,
    mileageEnd: 146_300,
    rating: 2,
    problems: ["gearbox", "electrics"],
    review: prose`
      Front-wheel drive with the CVT automatic, which everyone had warned me about. I bought it
      anyway because it was $3,500 and very shiny. That's the lesson of my whole motoring life in
      one sentence.

      The transmission started juddering away from stops at 139k, and the shop's advice was
      "enjoy it while it lasts". Two window regulators failed, one of them in January with the
      window down. Lovely seats, though.
    `,
  },

  // ── first_car_fern: a new driver, Halifax ──────────────────────────────────────────────────
  {
    user: "first_car_fern",
    make: "toyota",
    model: "corolla",
    year: 2018,
    from: "2024-10",
    until: null,
    mileageStart: 61_300,
    mileageEnd: 79_800,
    rating: 4,
    problems: [],
    review: prose`
      Boring, my dad's pick, and he was right, which I will never say to his face (hi, Dad).
      35 mpg, it starts every time at minus 25, and heated seats were not optional for me, so I
      paid extra for a trim that has them. Nothing has gone wrong. It's the first car I've owned
      that I don't think about, and it turns out that's the dream.
    `,
  },
  {
    user: "first_car_fern",
    make: "ford",
    model: "focus",
    year: 2013,
    from: "2022-12",
    until: "2024-09",
    mileageStart: 84_200,
    mileageEnd: 104_100,
    rating: 2,
    problems: ["gearbox", "infotainment"],
    review: prose`
      I bought it because it was cheap and looked nice in the photos. I did not know what a
      "PowerShift" was. I do now.

      It shuddered pulling away, like it was cold, then lurched forward like it was sorry about
      it. The garage said "clutch packs", and then "oh, one of these" in a tone I didn't love.
      The infotainment forgot my phone every second day, which mattered because I used it for
      directions.

      I traded it in and lost a lot of money, which my dad says is called "tuition".
    `,
  },
  {
    user: "first_car_fern",
    make: "pontiac",
    model: "vibe",
    year: 2007,
    from: "2021-06",
    until: "2022-11",
    mileageStart: 151_200,
    mileageEnd: 163_900,
    rating: 4,
    problems: ["rust", "exhaust"],
    review: prose`
      My uncle sold it to me for a dollar and a promise to check the oil, which I kept (mostly).
      It's a Toyota Matrix in a Pontiac costume, so the engine simply would not die.

      The rust was another story. Both rear wheel arches were lace by the end, and one morning
      the exhaust fell off on the highway in a shower of sparks, which I'm told is a Nova Scotia
      rite of passage. It failed inspection on the rust and went for parts. I cried a little.
    `,
  },

  // ── head_gasket_hal: Subaru loyalist, Vermont ──────────────────────────────────────────────
  {
    user: "head_gasket_hal",
    make: "subaru",
    model: "outback",
    year: 2019,
    from: "2023-04",
    until: null,
    mileageStart: 39_100,
    mileageEnd: 82_400,
    rating: 4.5,
    problems: ["electrics", "infotainment"],
    review: prose`
      Back where I belong.

      The 12-volt battery went flat twice in the first winter, which I've since learned plenty
      of other owners have had. A software update and a new battery fixed it. The touchscreen
      freezes and reboots itself about once a month, usually while it's showing me the backup
      camera.

      Otherwise: the dog in the back, skis on the roof, 30 mpg on the highway, and it climbs our
      road in March when the plow hasn't been by and the mud is axle-deep. The CVT is fine.
      "Fine" is my whole review of the CVT.
    `,
  },
  {
    user: "head_gasket_hal",
    make: "toyota",
    model: "rav4",
    year: 2018,
    from: "2021-11",
    until: "2023-03",
    mileageStart: 44_000,
    mileageEnd: 63_700,
    rating: 3,
    problems: [],
    review: prose`
      My one non-Subaru, and it was my wife's idea. It was fine. Nothing broke. It was worse in
      the snow than the Forester on the same winter tires, the seats were flat, and I never once
      felt anything while driving it. I sold it to my sister-in-law, who loves it, which tells
      you the problem was me.
    `,
  },
  {
    user: "head_gasket_hal",
    make: "subaru",
    model: "forester",
    year: 2014,
    from: "2017-05",
    until: "2021-10",
    mileageStart: 41_300,
    mileageEnd: 99_600,
    rating: 3.5,
    problems: ["oil-consumption"],
    review: prose`
      New engine design, so no head gaskets this time. Instead it drank oil: a quart every 1,200
      miles by 55k. After an oil consumption test (they mark the level, you drive a thousand
      miles, they measure), Subaru replaced the short block under warranty at 61k, and after
      that it used none. The visibility is fantastic, like driving a greenhouse.
    `,
  },
  {
    user: "head_gasket_hal",
    make: "subaru",
    model: "outback",
    year: 2009,
    from: "2011-09",
    until: "2017-04",
    mileageStart: 30_200,
    mileageEnd: 104_500,
    rating: 4,
    problems: ["head-gasket", "suspension"],
    review: prose`
      Head gasket number two, at 98k. Same song, second verse; by now I could smell it from the
      driveway. Also two rear wheel bearings, which growled like a bear in the woods.

      Between repairs, it was the best car I've had for a Vermont winter on proper snow tires.
      It goes, stops and turns when everything else on Route 2 is in a ditch.
    `,
  },
  {
    user: "head_gasket_hal",
    make: "subaru",
    model: "forester",
    year: 2003,
    from: "2006-02",
    until: "2011-08",
    mileageStart: 52_100,
    mileageEnd: 128_400,
    rating: 4,
    problems: ["head-gasket", "rust", "exhaust"],
    review: prose`
      Head gasket number one, at 108k: a slow external oil leak first, then the sweet smell of
      coolant, the classic story with this engine. $1,800, with a timing belt while they were in
      there. The rear quarter panels rusted through, and the heat shields rattled like a
      tambourine at 2,000 rpm until I fixed them with hose clamps.

      It went up every dirt road in the Northeast Kingdom in mud season without a complaint.
      That's why I kept buying them.
    `,
  },

  // ── redline_rosa: sensible daily, silly weekends, Blue Ridge ───────────────────────────────
  {
    user: "redline_rosa",
    make: "toyota",
    model: "86",
    year: 2018,
    from: "2023-05",
    until: null,
    mileageStart: 28_400,
    mileageEnd: 41_700,
    rating: 4,
    problems: [],
    review: prose`
      Low, light, rear-wheel drive and honest. It doesn't have much power, and the torque dip
      around 4,000 rpm is real; you learn to drive around it like a pothole you know is there.
      But the chassis is so good that you're always using all of the car, and on a cold morning
      on the Parkway that's the whole game. The interior is a hard plastic cave and the stereo
      sounds like a radio in another room. Don't care.
    `,
  },
  {
    user: "redline_rosa",
    make: "toyota",
    model: "rav4",
    year: 2018,
    from: "2018-11",
    until: null,
    mileageStart: 6_200,
    mileageEnd: 79_900,
    rating: 4,
    problems: [],
    review: prose`
      The sensible half of the arrangement. Eight years of oil changes, two sets of tires and one
      windshield (rock, I-40). It's a fridge that does 30 mpg, and I mean that as the highest
      compliment: I can afford the silly cars because this one never asks me for anything.
    `,
  },
  {
    user: "redline_rosa",
    make: "mazda",
    model: "mx-5",
    year: 2014,
    from: "2019-06",
    until: "2023-04",
    mileageStart: 33_100,
    mileageEnd: 51_800,
    rating: 4.5,
    problems: ["paint"],
    review: prose`
      After the Porsche, the MX-5 was a palate cleanser. Mine had the folding hard top, which
      goes up or down in about twelve seconds at a red light and never leaked once. The steering
      is lovely and the gearshift is the best I've ever used: short, notchy, perfect.

      The paint chips if you look at it. After one summer the nose looked like it had lost a
      gravel fight. I sold it to make room for something with a roof that stays put, and I miss
      it every October.
    `,
  },
  {
    user: "redline_rosa",
    make: "porsche",
    model: "boxster",
    year: 2005,
    from: "2016-10",
    until: "2019-05",
    mileageStart: 54_300,
    mileageEnd: 67_100,
    rating: 3.5,
    problems: ["engine", "cooling"],
    review: prose`
      I spent the first month reading about IMS bearings at 2 a.m., and the second month paying
      $2,800 to have mine replaced before it could take the engine with it. Peace of mind is
      expensive.

      The front radiators sit behind the bumper vents and collect leaves like a gutter, and it
      started running warm that first fall until I cleaned them out. Now it's an annual ritual
      with a shop vac. Mid-engine balance on a mountain road is a different sport, though. I get
      why people put up with it.
    `,
  },
  {
    user: "redline_rosa",
    make: "honda",
    model: "s2000",
    year: 2004,
    from: "2012-05",
    until: "2016-09",
    mileageStart: 62_100,
    mileageEnd: 81_500,
    rating: 5,
    problems: [],
    review: prose`
      VTEC is real and it is spectacular: not much happens until 6,000 rpm, then everything
      happens at once, all the way to eight grand. The shifter moves like a rifle bolt. The soft
      top started wearing through at the folds, the trunk holds one weekend bag and the cabin is
      loud. I sold it to pay for my wedding, and I'm still married, so it was the right call.
      Probably.
    `,
  },

  // ── posh_and_broke: luxury cars at the bottom of the curve, Surrey ─────────────────────────
  {
    user: "posh_and_broke",
    make: "lexus",
    model: "ls",
    year: 2010,
    from: "2021-06",
    until: null,
    mileageStart: 82_400,
    mileageEnd: 129_100,
    rating: 5,
    problems: [],
    review: prose`
      In recovery. Bought from a retired dentist with a folder of receipts as thick as a hymn
      book. It's silent at 70, absurdly well put together, and in five years it has asked me for
      tyres, oil, one set of brake pads and nothing else.

      It is also the least cool car I've ever owned, and I've stopped caring. My mechanic still
      sends me a Christmas card, but we haven't spoken professionally since 2022.
    `,
  },
  {
    user: "posh_and_broke",
    make: "mazda",
    model: "mx-5",
    year: 2014,
    from: "2019-01",
    until: "2021-05",
    mileageStart: 41_200,
    mileageEnd: 52_600,
    rating: 4.5,
    problems: ["rust"],
    review: prose`
      After the Range Rover and the BMW, my mechanic prescribed "something with fewer opinions".
      The MX-5 does exactly what you ask and nothing you didn't, and it costs about as much to
      run as a serious cycling habit.

      The second MOT flagged corrosion on both rear sills, which my mechanic greeted like an old
      friend. I sold it when my knees started having opinions of their own.
    `,
  },
  {
    user: "posh_and_broke",
    make: "bmw",
    model: "335i",
    year: 2008,
    from: "2017-08",
    until: "2018-12",
    mileageStart: 74_300,
    mileageEnd: 86_700,
    rating: 2.5,
    problems: ["fuel-system"],
    review: prose`
      A man in the pub told me the twin-turbo straight-six was the best engine BMW ever made,
      which is true, and that the fuel pump problems were "all sorted by now", which was not.
      Long cranking, then limp mode on the A3 into London, at 79k and again at 84k. Fabulous when
      it worked. I sold it before it could start on the wastegates.
    `,
  },
  {
    user: "posh_and_broke",
    make: "land-rover",
    model: "range-rover",
    year: 2008,
    from: "2015-03",
    until: "2017-07",
    mileageStart: 68_200,
    mileageEnd: 89_400,
    rating: 2.5,
    problems: ["suspension", "electrics", "leaks"],
    review: prose`
      The air suspension compressor failed on our first proper trip, and the car sat on its bump
      stops on the hard shoulder of the M25 like a sulking dog. Then a front air spring went.
      Then the other one, out of solidarity.

      The electrics were haunted. The parking sensors screamed in car washes, the sat-nav seemed
      to think it was 2004, and the sunroof drains blocked and filled the footwell with
      rainwater, so the carpet smelled like a pond.

      On the days it worked, it was the most comfortable car I've ever owned, and you sit so high
      you can see over hedges. On the other days I took the train. Total spent on repairs in 28
      months: more than I'm prepared to put in writing.
    `,
  },
  {
    user: "posh_and_broke",
    make: "porsche",
    model: "cayenne",
    year: 2007,
    from: "2012-06",
    until: "2015-02",
    mileageStart: 61_200,
    mileageEnd: 84_100,
    rating: 1.5,
    problems: ["cooling", "gearbox"],
    review: prose`
      A Porsche for the price of a Golf. That should have been the clue.

      At 70k a plastic coolant pipe buried under the intake manifold split and dumped all the
      coolant on a slip road outside Guildford. Fixing it meant taking the top of the engine
      apart: £2,600. A year later the transfer case started clunking, which was another £1,900.

      It was fast, and it towed a horsebox without noticing. I didn't have a horse, but I liked
      knowing I could. One and a half stars: one for the noise, half for the horsebox.
    `,
  },

  // ── trail_rated_tia: dirt roads and trailheads, Colorado ───────────────────────────────────
  {
    user: "trail_rated_tia",
    make: "toyota",
    model: "tacoma",
    year: 2012,
    from: "2020-10",
    until: null,
    mileageStart: 104_300,
    mileageEnd: 158_900,
    rating: 4.5,
    problems: ["suspension"],
    review: prose`
      The seller said "it's just getting broken in" at 104k, which with these is actually true.

      The only thing I've replaced is the rear leaf springs, because I overloaded them with
      firewood two winters running and they sagged in protest. Otherwise: oil, a set of
      all-terrain tires and a lot of car washes. It's slow, and you sit with your legs straight
      out like you're in a bathtub, but I'd trust it to get me home from anywhere in the state.
    `,
  },
  {
    user: "trail_rated_tia",
    make: "jeep",
    model: "wrangler",
    year: 2015,
    from: "2016-05",
    until: "2020-09",
    mileageStart: 22_100,
    mileageEnd: 76_900,
    rating: 3.5,
    problems: ["suspension", "steering", "engine", "leaks"],
    review: prose`
      My first death wobble was at 55 on I-70, over an expansion joint: the whole front end shook
      so violently I thought the steering wheel was going to come off in my hands. The only way
      out is to slow right down. It took a track bar, a steering stabilizer and a ball joint
      before it stopped for good.

      The plastic oil filter housing on the V6 cracked at 61k and sprayed oil over everything.
      The soft top leaked at one corner, straight onto my left knee, for four years.

      And yet: doors off, top down, a dirt road in July, and I'd forgive it almost anything.
      Almost.
    `,
  },
  {
    user: "trail_rated_tia",
    make: "toyota",
    model: "4runner",
    year: 2008,
    from: "2012-08",
    until: "2016-04",
    mileageStart: 78_600,
    mileageEnd: 122_800,
    rating: 5,
    problems: [],
    review: prose`
      Bought it with 79k, sold it with 123k, and the guy who bought it texted me a photo of the
      odometer at 250k last year. The V6 is slow and thirsty and it does not care. Over Engineer
      Pass, through snow on I-70, loaded to the roof for a week of camping: nothing broke that I
      didn't break myself. Selling it for the Jeep is the dumbest car decision I've ever made.
    `,
  },
  {
    user: "trail_rated_tia",
    make: "honda",
    model: "element",
    year: 2006,
    from: "2008-04",
    until: "2012-07",
    mileageStart: 41_300,
    mileageEnd: 93_100,
    rating: 4.5,
    problems: [],
    review: null,
  },

  // ── torque_steer_tom: hot hatches, Pittsburgh ──────────────────────────────────────────────
  {
    user: "torque_steer_tom",
    make: "volkswagen",
    model: "gti",
    year: 2015,
    from: "2019-07",
    until: null,
    mileageStart: 41_200,
    mileageEnd: 113_900,
    rating: 4.5,
    problems: ["cooling"],
    review: prose`
      The most complete car I've owned: quiet on the highway, a riot on back roads, and it holds
      a bike with the rear seats down. The plaid seats are the real reason I bought it and I'm
      not ashamed.

      At 78k the water pump started leaking coolant. It's built into a plastic housing on this
      engine, and plenty of other owners seem to have had the same thing; mine was $1,100. Other
      than that it's had a set of brakes and a lot of tires, mostly thanks to potholes.
    `,
  },
  {
    user: "torque_steer_tom",
    make: "ford",
    model: "focus",
    year: 2013,
    from: "2016-04",
    until: "2019-06",
    mileageStart: 38_300,
    mileageEnd: 74_800,
    rating: 4,
    problems: ["suspension"],
    review: prose`
      Mine was the ST with the six-speed manual, so none of the automatic misery other owners
      here are describing. Same name, very different car.

      Torque steer so strong you grip the wheel like a dog with a rope toy, and I loved it. The
      Recaro seats are the best I've ever sat in and impossible to get out of with any dignity.
      A Pittsburgh pothole snapped a front coil spring at 52k; otherwise it was solid. If you're
      shopping for a 2013 Focus, the transmission is the whole question.
    `,
  },
  {
    user: "torque_steer_tom",
    make: "honda",
    model: "civic",
    year: 2012,
    from: "2013-01",
    until: "2016-03",
    mileageStart: 14_100,
    mileageEnd: 49_200,
    rating: 4,
    problems: [],
    review: prose`
      The Si, with the 2.4 and a six-speed. Less of a screamer than the old ones; it has torque
      now, which makes it a better daily and a slightly less special car. The interior plastics
      feel like a lunchbox and the two-level dashboard takes a week to get used to. It never
      broke, not once, and the shifter is still my benchmark.
    `,
  },
  {
    user: "torque_steer_tom",
    make: "volkswagen",
    model: "gti",
    year: 2006,
    from: "2008-06",
    until: "2012-12",
    mileageStart: 28_100,
    mileageEnd: 79_400,
    rating: 3.5,
    problems: ["engine", "electrics"],
    review: prose`
      My first fast car. By 70k the intake valves were caked in carbon (apparently a
      direct-injection thing) and it ran rough until a shop walnut-blasted them clean, which is a
      real service, and I paid for it. Two ignition coils also died, on two different road trips.
      I loved it anyway: fast enough, comfortable enough, practical enough. It started a problem
      I still have.
    `,
  },
  {
    user: "torque_steer_tom",
    make: "mazda",
    model: "mazda3",
    year: 2004,
    from: "2005-09",
    until: "2008-05",
    mileageStart: 16_400,
    mileageEnd: 45_900,
    rating: 4,
    problems: ["rust"],
    review: prose`
      First car: the hatchback with a manual, and it handled far better than an economy car had
      any right to. The rear wheel arches started rusting in year three. Pittsburgh road salt
      finds everything.
    `,
  },

  // ── bench_seat_gord: big comfortable cars, Saskatoon ───────────────────────────────────────
  {
    user: "bench_seat_gord",
    make: "lincoln",
    model: "town-car",
    year: 2007,
    from: "2015-07",
    until: null,
    mileageStart: 64_200,
    mileageEnd: 139_800,
    rating: 5,
    problems: ["suspension"],
    review: prose`
      The last of the real ones: body-on-frame, a V8, rear-wheel drive and a trunk that holds
      four sets of golf clubs and a cooler. It floats down the highway like a sofa on a river,
      and I mean that as praise.

      The rear air springs gave out at 92k, which I'm told is normal, and new ones cost about
      the same as a nice dinner out. That's the only repair in eleven years. My grandson calls it
      "the boat". He's not wrong, and he's never turned down a ride.
    `,
  },
  {
    user: "bench_seat_gord",
    make: "toyota",
    model: "rav4",
    year: 2018,
    from: "2020-07",
    until: null,
    mileageStart: 24_100,
    mileageEnd: 55_600,
    rating: 4.5,
    problems: [],
    review: prose`
      Bought it to replace the truck and to spare my wife's knees, because it sits just high
      enough to slide in and out of. At our age that's the main feature I shop for. Everything
      works, it has never been back to the shop except for oil, and it does about 30 mpg to the
      lake. Half a star off because the engine sounds annoyed whenever you ask it to merge.
    `,
  },
  {
    user: "bench_seat_gord",
    make: "ford",
    model: "f-150",
    year: 2011,
    from: "2012-11",
    until: "2020-06",
    mileageStart: 23_000,
    mileageEnd: 118_600,
    rating: 4.5,
    problems: ["electrics"],
    review: prose`
      Mine had the 5.0 V8, not the EcoBoost, and it never missed a beat. It pulled our fishing
      boat to the lake every summer weekend and hauled firewood every fall. The door lock
      actuators went one at a time, which I gather is a tradition on these. I sold it to my
      nephew, who calls it "Grandpa's truck", and he's 34.
    `,
  },
  {
    user: "bench_seat_gord",
    make: "mercury",
    model: "grand-marquis",
    year: 2003,
    from: "2004-05",
    until: "2012-10",
    mileageStart: 21_300,
    mileageEnd: 139_700,
    rating: 4.5,
    problems: ["air-con"],
    review: prose`
      A bench seat, a column shifter and a V8 that will outlive us all. 26 mpg on the highway if
      you're gentle with it, and I'm always gentle with it. The only fault in eight years was the
      blend door actuator behind the dash, which clicked every time I started it for the last
      three winters, like a little man knocking to get out. The fix meant taking half the dash
      apart, so I learned to think of him as company.
    `,
  },
];
