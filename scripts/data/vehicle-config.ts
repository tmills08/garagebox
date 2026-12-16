/**
 * What `npm run seed:vehicles` imports from the NHTSA vPIC API, and how it tidies the data.
 * Edit these lists to add makes, nicknames or exclusions, then re-run the seed (it's safe to
 * re-run: existing rows are updated, never duplicated or deleted).
 */

/** Years to import, inclusive. Model years run ahead of the calendar, hence next year. */
export const DEFAULT_FIRST_YEAR = 2000;
export const DEFAULT_LAST_YEAR = new Date().getFullYear() + 1;

/**
 * Makes to import. `vpic` is the make's exact name in vPIC (always upper case); `name` is how
 * Garagebox displays it. Includes brands that no longer exist (Saab, Pontiac…) because people
 * still own and review those cars.
 */
export const MAKES: { vpic: string; name: string }[] = [
  { vpic: "ACURA", name: "Acura" },
  { vpic: "ALFA ROMEO", name: "Alfa Romeo" },
  { vpic: "AUDI", name: "Audi" },
  { vpic: "BMW", name: "BMW" },
  { vpic: "BUICK", name: "Buick" },
  { vpic: "CADILLAC", name: "Cadillac" },
  { vpic: "CHEVROLET", name: "Chevrolet" },
  { vpic: "CHRYSLER", name: "Chrysler" },
  { vpic: "DODGE", name: "Dodge" },
  { vpic: "FIAT", name: "Fiat" },
  { vpic: "FORD", name: "Ford" },
  { vpic: "GENESIS", name: "Genesis" },
  { vpic: "GMC", name: "GMC" },
  { vpic: "HONDA", name: "Honda" },
  { vpic: "HUMMER", name: "Hummer" },
  { vpic: "HYUNDAI", name: "Hyundai" },
  { vpic: "INFINITI", name: "Infiniti" },
  { vpic: "ISUZU", name: "Isuzu" },
  { vpic: "JAGUAR", name: "Jaguar" },
  { vpic: "JEEP", name: "Jeep" },
  { vpic: "KIA", name: "Kia" },
  { vpic: "LAND ROVER", name: "Land Rover" },
  { vpic: "LEXUS", name: "Lexus" },
  { vpic: "LINCOLN", name: "Lincoln" },
  { vpic: "MAZDA", name: "Mazda" },
  { vpic: "MERCEDES-BENZ", name: "Mercedes-Benz" },
  { vpic: "MERCURY", name: "Mercury" },
  { vpic: "MINI", name: "MINI" },
  { vpic: "MITSUBISHI", name: "Mitsubishi" },
  { vpic: "NISSAN", name: "Nissan" },
  { vpic: "OLDSMOBILE", name: "Oldsmobile" },
  { vpic: "POLESTAR", name: "Polestar" },
  { vpic: "PONTIAC", name: "Pontiac" },
  { vpic: "PORSCHE", name: "Porsche" },
  { vpic: "RAM", name: "Ram" },
  { vpic: "RIVIAN", name: "Rivian" },
  { vpic: "SAAB", name: "Saab" },
  { vpic: "SATURN", name: "Saturn" },
  // Scion isn't a separate make in vPIC: its models are under Toyota ("Scion tC", "Scion xB"…).
  { vpic: "SMART", name: "smart" },
  { vpic: "SUBARU", name: "Subaru" },
  { vpic: "SUZUKI", name: "Suzuki" },
  { vpic: "TESLA", name: "Tesla" },
  { vpic: "TOYOTA", name: "Toyota" },
  { vpic: "VOLKSWAGEN", name: "Volkswagen" },
  { vpic: "VOLVO", name: "Volvo" },
];

/**
 * vPIC vehicle types to ask for, and the body style Garagebox stores for each.
 * (vPIC calls SUVs and minivans "Multipurpose Passenger Vehicle (MPV)", and pickups and vans
 * "Truck"; motorcycles, buses and trailers are left out.)
 */
export const VEHICLE_TYPES = [
  { vpic: "car", garagebox: "car" },
  { vpic: "mpv", garagebox: "suv" },
  { vpic: "truck", garagebox: "truck" },
] as const;

/**
 * Makes (by slug) whose "Truck" entries in vPIC are all commercial vehicles; for these the
 * Truck type is skipped. (Volvo files its big-rig cabs, "VS"/"VT" etc. under the passenger make.)
 */
export const SKIP_TRUCK_TYPE_FOR = new Set(["volvo"]);

/** Models shown with van artwork even though vPIC files them under MPV or Truck. */
export const VAN_MODELS = new Set(
  [
    "Astro",
    "Caravan",
    "Grand Caravan",
    "City Express",
    "E-150",
    "E-250",
    "E-350",
    "E-450",
    "Econoline",
    "Entourage",
    "Express",
    "Freestar",
    "Metris",
    "Montana",
    "Mazda5",
    "MPV",
    "NV",
    "NV200",
    "NV1500",
    "NV2500",
    "NV3500",
    "Odyssey",
    "Pacifica",
    "ProMaster",
    "ProMaster City",
    "Quest",
    "Relay",
    "Routan",
    "Safari",
    "Savana",
    "Sedona",
    "Carnival",
    "Sienna",
    "Silhouette",
    "Sprinter",
    "Terraza",
    "Town & Country",
    "Town and Country",
    "Transit",
    "Transit Connect",
    "Uplander",
    "Venture",
    "Voyager",
    "Windstar",
    "Previa",
  ].map((name) => name.toLowerCase()),
);

/**
 * Extra search words for well-known nicknames, keyed by "make-slug/model-slug".
 * Punctuation variants ("mx5", "f150") already work without aliases.
 */
export const MODEL_ALIASES: Record<string, string[]> = {
  "mazda/mx-5": ["miata"],
  "chevrolet/corvette": ["vette"],
  "volkswagen/beetle": ["bug"],
  "toyota/land-cruiser": ["landcruiser"],
  "land-rover/range-rover": ["rangie"],
};

/**
 * Model names to skip: medium/heavy commercial trucks and bare chassis that vPIC files under
 * "Truck" but nobody logs as their car. Matched against the vPIC model name, case-insensitive.
 */
export const EXCLUDED_MODEL_PATTERNS: RegExp[] = [
  /^'/, // replica-body registrations such as Ford "'34"
  /^Incomplete$/i, // placeholder entries
  /chassis/i, // "Motorhome Chassis", "Stripped Chassis", "Cab Chassis"
  /^[BEF]-?[5-9][0-9]{2}\b/i, // Ford B-750 bus, E-550, F-550 … F-950 medium duty
  /^F-?5[39]\b/i, // Ford F-53 / F-59 motorhome & stripped chassis
  /^LCF\b/i, // low cab forward trucks
  /^(Kodiak|Topkick|Tilt Master|W[0-9]{4}|W-?Series)\b/i,
  /^(Silverado|Sierra) [456]500/i, // medium-duty Chevy / GMC
  /^[45]500\b/i, // Ram 4500 / 5500 chassis cabs
  /^Low ?Cab/i,
  /^Cutaway\b/i,
  /^N(PR|QR|RR|PR-HD)\b/i, // Isuzu N-series commercial trucks
  /^(FTR|FVR|FXR|FRR|FSR|FFR)\b/i, // Isuzu F-series commercial trucks
  /^(Fuso|Canter|FE|FG|FK|FM)\b/i, // Mitsubishi Fuso
  /^(T-Series|C-Series|H-Series)\b/i,
];
