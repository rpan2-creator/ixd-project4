// Parts catalog for the prototype. Structure mirrors ACES/PIES-style records
// (brand, part, attributes, vehicle application). Prices are estimates and are
// labelled as such; live price/stock come from retailer feeds in production.

export const DATA_DATE = "2026-11-28";

export type Category = "wheels" | "tires" | "aero" | "paint" | "height" | "exhaust" | "lighting" | "interior" | "brakes" | "tint";

export const CATEGORIES: { id: Category; label: string; short: string; hint: string }[] = [
  { id: "wheels", label: "Wheels", short: "WHL", hint: "Design, diameter and finish" },
  { id: "tires", label: "Tires", short: "TIR", hint: "Summer, all-season or track" },
  { id: "aero", label: "Carbon & Aero", short: "AER", hint: "Lip, skirts, diffuser, wing, trim" },
  { id: "paint", label: "Paint & Wrap", short: "PNT", hint: "Colour and finish" },
  { id: "height", label: "Suspension", short: "SUS", hint: "Ride height" },
  { id: "exhaust", label: "Exhaust", short: "EXH", hint: "Cat-back systems and tips" },
  { id: "lighting", label: "Lighting", short: "LGT", hint: "Smoked tails, tinted lamps" },
  { id: "interior", label: "Interior", short: "INT", hint: "Leather colour and trim" },
  { id: "brakes", label: "Brakes", short: "BRK", hint: "Calipers and big-brake kits" },
  { id: "tint", label: "Window Tint", short: "TNT", hint: "Visible light transmission" },
];

export type RimDesign = "six" | "twin5" | "mesh" | "multi10" | "split5" | "five" | "y5" | "seven";
export type Finish = { id: string; name: string; hex: string; metal: number; rough: number; lip?: string };

export type WheelModel = {
  id: string;
  brand: string;
  model: string;
  design: RimDesign;
  construction: "Forged" | "Flow formed" | "Cast";
  sizes: number[];
  widths: number[];
  offsets: number[];
  bolts: string[];
  priceByDia: Record<number, number>; // est. per wheel, USD
  weightLb18: number;
  finishes: Finish[];
  blurb: string;
  url: string;
};

const F = {
  bronze: { id: "bronze", name: "Bronze", hex: "#8a6a35", metal: 0.85, rough: 0.35 },
  gunmetal: { id: "gunmetal", name: "Gunmetal", hex: "#3a3d43", metal: 0.85, rough: 0.35 },
  black: { id: "black", name: "Gloss Black", hex: "#0e0e10", metal: 0.4, rough: 0.18 },
  matteBlack: { id: "matte-black", name: "Matte Black", hex: "#141416", metal: 0.2, rough: 0.75 },
  silver: { id: "silver", name: "Hyper Silver", hex: "#c4c8ce", metal: 1, rough: 0.22 },
  gold: { id: "gold", name: "Gold", hex: "#b48d34", metal: 0.95, rough: 0.3 },
  white: { id: "white", name: "Gloss White", hex: "#e9e9e6", metal: 0.1, rough: 0.2 },
  polishedLip: { id: "black-lip", name: "Black / Polished Lip", hex: "#101012", metal: 0.4, rough: 0.2, lip: "#d8dbe0" },
  anthracite: { id: "anthracite", name: "Anthracite", hex: "#2b2d31", metal: 0.6, rough: 0.45 },
} satisfies Record<string, Finish>;

const BOLTS_ALL = ["4x100", "5x100", "5x112", "5x114.3", "5x120", "5x130"];

export const WHEELS: WheelModel[] = [
  { id: "volk-te37-ultra", brand: "Volk Racing", model: "TE37 Ultra M-Spec", design: "six", construction: "Forged", sizes: [18, 19, 20], widths: [8.5, 9.5, 10.5], offsets: [22, 35, 45, 52], bolts: ["5x112", "5x114.3", "5x120", "5x130"], priceByDia: { 18: 1050, 19: 1180, 20: 1340 }, weightLb18: 17.4, finishes: [F.bronze, F.gunmetal, F.matteBlack], blurb: "The six-spoke forged icon. Light, stiff, unmistakable.", url: "https://www.rayswheels.co.jp/" },
  { id: "enkei-rpf1", brand: "Enkei", model: "RPF1", design: "twin5", construction: "Flow formed", sizes: [17, 18], widths: [8, 9, 9.5, 10], offsets: [35, 38, 45, 50], bolts: ["4x100", "5x100", "5x112", "5x114.3"], priceByDia: { 17: 390, 18: 420 }, weightLb18: 17.9, finishes: [F.silver, F.matteBlack, F.gold], blurb: "The budget track-day standard. Twin spokes, very light for the money.", url: "https://www.enkei.com/" },
  { id: "bbs-cir", brand: "BBS", model: "CI-R", design: "mesh", construction: "Flow formed", sizes: [19, 20], widths: [8.5, 9, 10, 11], offsets: [25, 35, 42, 50, 55], bolts: ["5x112", "5x114.3", "5x120", "5x130"], priceByDia: { 19: 820, 20: 940 }, weightLb18: 20.1, finishes: [F.silver, F.polishedLip, F.black], blurb: "Cross-spoke mesh, the OEM+ favourite for German cars.", url: "https://www.bbs.com/" },
  { id: "hre-ff04", brand: "HRE", model: "FF04 FlowForm", design: "multi10", construction: "Flow formed", sizes: [19, 20, 21], widths: [8.5, 9.5, 10.5, 11], offsets: [25, 35, 45, 52, 63], bolts: ["5x112", "5x114.3", "5x120", "5x130"], priceByDia: { 19: 720, 20: 790, 21: 880 }, weightLb18: 21.2, finishes: [F.silver, F.anthracite], blurb: "Ten fine spokes that make every wheel look bigger.", url: "https://www.hrewheels.com/" },
  { id: "vossen-hf5", brand: "Vossen", model: "HF-5", design: "split5", construction: "Cast", sizes: [19, 20, 22], widths: [8.5, 9.5, 10.5], offsets: [20, 30, 38, 45], bolts: ["5x112", "5x114.3", "5x120", "6x139.7"], priceByDia: { 19: 480, 20: 530, 22: 640 }, weightLb18: 23.4, finishes: [F.black, F.bronze, F.gunmetal], blurb: "Split five-spoke with real visual punch at a mid budget.", url: "https://vossenwheels.com/" },
  { id: "apex-ec7", brand: "Apex", model: "EC-7", design: "five", construction: "Flow formed", sizes: [18, 19], widths: [8.5, 9.5, 10, 10.5], offsets: [22, 25, 35, 45], bolts: ["5x112", "5x120"], priceByDia: { 18: 395, 19: 425 }, weightLb18: 19.9, finishes: [F.anthracite, F.silver, F.matteBlack], blurb: "Thick-spoked track wheel built for curbs and heat cycles.", url: "https://www.apexraceparts.com/" },
  { id: "gram-57cr", brand: "Gram Lights", model: "57CR", design: "y5", construction: "Cast", sizes: [17, 18, 19], widths: [8, 9, 9.5, 10.5], offsets: [22, 35, 38, 45], bolts: ["4x100", "5x100", "5x114.3"], priceByDia: { 17: 360, 18: 410, 19: 460 }, weightLb18: 18.9, finishes: [F.gunmetal, F.white, F.bronze], blurb: "JDM Y-spoke look on a cast budget.", url: "https://www.rayswheels.co.jp/" },
  { id: "forgestar-f14", brand: "Forgestar", model: "F14", design: "seven", construction: "Flow formed", sizes: [18, 19, 20], widths: [8.5, 9.5, 10, 11], offsets: [20, 29, 35, 45, 50], bolts: ["5x114.3", "5x115", "5x120", "6x135", "6x139.7", "5x127"], priceByDia: { 18: 300, 19: 340, 20: 380 }, weightLb18: 20.8, finishes: [F.black, F.silver, F.bronze], blurb: "Seven-spoke staple for muscle cars and trucks.", url: "https://www.forgestar.com/" },
];

export type TireModel = { id: string; brand: string; model: string; type: "Summer" | "All-season" | "Track" | "All-terrain"; pricePerInch: number; base: number; blurb: string; url: string; treadwear: string };
export const TIRES: TireModel[] = [
  { id: "michelin-ps4s", brand: "Michelin", model: "Pilot Sport 4S", type: "Summer", base: 120, pricePerInch: 13, treadwear: "300", blurb: "Benchmark max-performance summer tire. Not for near-freezing temperatures.", url: "https://www.michelinman.com/" },
  { id: "michelin-psas4", brand: "Michelin", model: "Pilot Sport All Season 4", type: "All-season", base: 100, pricePerInch: 11, treadwear: "500", blurb: "Year-round performance; the safe pick for Northeast winters.", url: "https://www.michelinman.com/" },
  { id: "conti-dws06", brand: "Continental", model: "ExtremeContact DWS06 Plus", type: "All-season", base: 60, pricePerInch: 9, treadwear: "560", blurb: "Quiet, long-wearing, strong value.", url: "https://www.continentaltire.com/" },
  { id: "toyo-r888r", brand: "Toyo", model: "Proxes R888R", type: "Track", base: 90, pricePerInch: 11, treadwear: "100", blurb: "DOT-legal semi-slick. Weak in rain; for track days.", url: "https://www.toyotires.com/" },
  { id: "bfg-ko3", brand: "BFGoodrich", model: "All-Terrain T/A KO3", type: "All-terrain", base: 150, pricePerInch: 9, treadwear: "—", blurb: "All-terrain for trucks and SUVs.", url: "https://www.bfgoodrich.com/" },
];

export type Option<T extends string = string> = { id: T; name: string; price: [number, number]; install: [number, number]; note?: string; sku?: string };

export const AERO: Option[] = [
  { id: "lip", name: "Carbon front lip", price: [350, 900], install: [100, 250], note: "Vehicle-specific part" },
  { id: "skirts", name: "Carbon side skirt extensions", price: [400, 1100], install: [150, 300], note: "Vehicle-specific part" },
  { id: "diffuser", name: "Carbon rear diffuser", price: [500, 1400], install: [150, 350], note: "Vehicle-specific part" },
  { id: "ducktail", name: "Carbon ducktail spoiler", price: [300, 800], install: [80, 200], note: "Bonded or bolt-on" },
  { id: "gtwing", name: "Carbon GT wing", price: [900, 2400], install: [250, 600], note: "Trunk drilling usually required" },
  { id: "trim-carbon", name: "Carbon trim pieces (replace/overlay)", price: [600, 1800], install: [150, 400] },
  { id: "trim-black", name: "Gloss-black trim (chrome delete)", price: [250, 600], install: [0, 0], note: "Wrap film" },
];

export const PAINTS = [
  { id: "stock", name: "Factory colour", hex: "" },
  { id: "nardo", name: "Nardo Grey", hex: "#7d8085" },
  { id: "chalk", name: "Chalk", hex: "#d4d1c8" },
  { id: "obsidian", name: "Obsidian Black", hex: "#0b0c0e" },
  { id: "arctic", name: "Arctic White", hex: "#eceeef" },
  { id: "rosso", name: "Rosso Corsa", hex: "#b1110f" },
  { id: "racing-green", name: "Racing Green", hex: "#163a2c" },
  { id: "miami", name: "Miami Blue", hex: "#1a9ad6" },
  { id: "portimao", name: "Deep Blue", hex: "#1d3f8f" },
  { id: "lime", name: "Acid Green", hex: "#8fd22b" },
  { id: "papaya", name: "Papaya", hex: "#ff6a12" },
  { id: "purple", name: "Midnight Purple", hex: "#3a1d4f" },
];
export const PAINT_FINISHES: { id: "gloss" | "metallic" | "satin" | "matte"; name: string; rough: number; metal: number; clear: number }[] = [
  { id: "gloss", name: "Gloss", rough: 0.18, metal: 0.25, clear: 1 },
  { id: "metallic", name: "Metallic", rough: 0.3, metal: 0.85, clear: 1 },
  { id: "satin", name: "Satin", rough: 0.5, metal: 0.4, clear: 0.25 },
  { id: "matte", name: "Matte", rough: 0.82, metal: 0.15, clear: 0 },
];
export const PAINT_METHODS: Option[] = [
  { id: "wrap", name: "Full vinyl wrap", price: [3000, 6000], install: [0, 0], note: "Price includes labour; reversible" },
  { id: "paint", name: "Full respray", price: [6000, 15000], install: [0, 0], note: "Price includes labour; permanent" },
];

export const HEIGHTS: (Option & { drop: number; inches: number })[] = [
  { id: "stock", name: "Factory height", price: [0, 0], install: [0, 0], drop: 0, inches: 0 },
  { id: "springs", name: "Lowering springs (≈1.0 in)", price: [300, 450], install: [400, 700], drop: 0.025, inches: 1, note: "Alignment required" },
  { id: "coilovers", name: "Coilovers (≈1.5 in, adjustable)", price: [1200, 2500], install: [500, 900], drop: 0.038, inches: 1.5, note: "Alignment and corner balance" },
  { id: "slammed", name: "Air suspension (≈2.0 in+)", price: [2800, 4500], install: [1200, 2000], drop: 0.05, inches: 2, note: "May need fender work" },
];

export const CALIPERS = [
  { id: "stock", name: "Factory", hex: "#55585e" },
  { id: "red", name: "Red", hex: "#c8201a" },
  { id: "yellow", name: "Yellow", hex: "#f2c230" },
  { id: "black", name: "Black", hex: "#111" },
  { id: "blue", name: "Blue", hex: "#2f6fdc" },
  { id: "green", name: "Green", hex: "#2e8b57" },
];
export const BRAKES: (Option & { minDia?: number })[] = [
  { id: "paint", name: "Caliper paint / covers", price: [250, 600], install: [0, 0], note: "Price includes labour" },
  { id: "bbk", name: "Big brake kit (6-piston front, 380 mm)", price: [2600, 4200], install: [400, 800], minDia: 19, note: "Needs ≥ 19 in wheels with clearance" },
];

export const TINTS: (Option & { vlt: number | null })[] = [
  { id: "none", name: "No tint", price: [0, 0], install: [0, 0], vlt: null },
  { id: "70", name: "Ceramic 70% VLT", price: [250, 500], install: [0, 0], vlt: 70, note: "Price includes labour" },
  { id: "35", name: "Ceramic 35% VLT", price: [250, 500], install: [0, 0], vlt: 35, note: "Price includes labour" },
  { id: "20", name: "Ceramic 20% VLT", price: [250, 500], install: [0, 0], vlt: 20, note: "Price includes labour" },
  { id: "5", name: "Ceramic 5% VLT (limo)", price: [250, 500], install: [0, 0], vlt: 5, note: "Price includes labour" },
];

export const wheelById = (id?: string) => WHEELS.find((w) => w.id === id);
export const tireById = (id?: string) => TIRES.find((t) => t.id === id);

export const searchUrl = (q: string) => `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`;
export const ebayUrl = (q: string) => `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}`;

export const EXHAUST_TIPS = [
  { id: "stock", name: "Factory tips", hex: "#d9dce1", metal: 1, rough: 0.08 },
  { id: "polished", name: "Polished stainless", hex: "#f2f3f5", metal: 1, rough: 0.04 },
  { id: "black", name: "Black chrome", hex: "#1b1c1f", metal: 1, rough: 0.18 },
  { id: "titanium", name: "Burnt titanium", hex: "#6b5aa8", metal: 1, rough: 0.22 },
  { id: "carbon", name: "Carbon-wrapped", hex: "#2a2b2f", metal: 0.4, rough: 0.35 },
];
export const EXHAUSTS: Option[] = [
  { id: "axleback", name: "Axle-back exhaust", price: [600, 1600], install: [100, 250], note: "Mild sound change" },
  { id: "catback", name: "Cat-back exhaust (stainless)", price: [1100, 3200], install: [150, 350], note: "Check local noise rules" },
  { id: "titanium", name: "Titanium cat-back", price: [3000, 7500], install: [150, 350], note: "Lightest, loudest; check noise rules" },
];
export const TAILS = [
  { id: "stock", name: "Factory", hex: "#ff2a2a" },
  { id: "smoked", name: "Smoked", hex: "#7a1414" },
  { id: "dark", name: "Blacked-out", hex: "#2a0808" },
];
export const LIGHTING: Option[] = [
  { id: "tails", name: "Smoked / tinted tail lights", price: [250, 900], install: [0, 150], note: "Film or replacement units; check DOT legality" },
  { id: "heads", name: "Headlight tint film", price: [150, 400], install: [0, 0], note: "Price includes labour; light output drops" },
];
export const LEATHERS = [
  { id: "stock", name: "Factory", hex: "" },
  { id: "black", name: "Black", hex: "#141416" },
  { id: "red", name: "Red", hex: "#8e1a16" },
  { id: "tan", name: "Tan", hex: "#a8743f" },
  { id: "blue", name: "Navy", hex: "#1d2a52" },
  { id: "white", name: "Ivory", hex: "#d9d2c2" },
];
export const INTERIOR: Option[] = [{ id: "retrim", name: "Leather re-trim (seats + door cards)", price: [1500, 4500], install: [0, 0], note: "Price includes labour" }];
