// Parts catalog for the prototype. Structure mirrors ACES/PIES-style records
// (brand, part, attributes, vehicle application). Prices are estimates and are
// labelled as such; live price/stock come from retailer feeds in production.

export const DATA_DATE = "2026-11-28";

export type Category = "wheels" | "tires" | "aero" | "paint" | "height" | "exhaust" | "lighting" | "interior" | "brakes" | "tint" | "engine";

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
  { id: "engine", label: "Engine & Power", short: "PWR", hint: "Intake, tune, downpipe, turbo — with estimated gains" },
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
  /** Exact sizes the brand sells for a vehicle (keyed by VehicleSpec id). Staggered cars only show wheels that have one. */
  fitments?: Record<string, WheelFitment[]>;
};
export type WheelAxle = { dia: number; width: number; offset: number; tire: string; price?: number; pn?: string };
export type WheelFitment = { label: string; front: WheelAxle; rear?: WheelAxle; finishes?: string[]; trims?: string[]; source: string; note?: string };

const F = {
  bronze: { id: "bronze", name: "Bronze", hex: "#8a6a35", metal: 0.85, rough: 0.35 },
  gunmetal: { id: "gunmetal", name: "Gunmetal", hex: "#3a3d43", metal: 0.85, rough: 0.35 },
  black: { id: "black", name: "Gloss Black", hex: "#0e0e10", metal: 0.4, rough: 0.18 },
  matteBlack: { id: "matte-black", name: "Matte Black", hex: "#141416", metal: 0.2, rough: 0.75 },
  silver: { id: "silver", name: "Hyper Silver", hex: "#c4c8ce", metal: 1, rough: 0.22 },
  satinSilver: { id: "satin-silver", name: "Satin Silver", hex: "#cfd2d7", metal: 0.55, rough: 0.3 },
  gold: { id: "gold", name: "Gold", hex: "#b48d34", metal: 0.95, rough: 0.3 },
  white: { id: "white", name: "Gloss White", hex: "#e9e9e6", metal: 0.1, rough: 0.2 },
  polishedLip: { id: "black-lip", name: "Black / Polished Lip", hex: "#101012", metal: 0.4, rough: 0.2, lip: "#d8dbe0" },
  anthracite: { id: "anthracite", name: "Anthracite", hex: "#2b2d31", metal: 0.6, rough: 0.45 },
} satisfies Record<string, Finish>;

const BOLTS_ALL = ["4x100", "5x100", "5x112", "5x114.3", "5x120", "5x130"];

export const WHEELS: WheelModel[] = [
  { id: "volk-te37-ultra", brand: "Volk Racing", model: "TE37 Ultra M-Spec", design: "six", construction: "Forged", sizes: [18, 19, 20], widths: [8.5, 9.5, 10.5], offsets: [22, 35, 45, 52], bolts: ["5x112", "5x114.3", "5x120", "5x130"], priceByDia: { 18: 1050, 19: 1180, 20: 1340 }, weightLb18: 17.4, finishes: [F.bronze, F.gunmetal, F.matteBlack], blurb: "The six-spoke forged icon. Light, stiff, unmistakable.", url: "https://www.rayswheels.co.jp/" },
  { id: "enkei-rpf1", brand: "Enkei", model: "RPF1", design: "twin5", construction: "Flow formed", sizes: [17, 18], widths: [8, 9, 9.5, 10], offsets: [35, 38, 45, 50], bolts: ["4x100", "5x100", "5x112", "5x114.3"], priceByDia: { 17: 390, 18: 420 }, weightLb18: 17.9, finishes: [F.silver, F.matteBlack, F.gold], blurb: "The budget track-day standard. Twin spokes, very light for the money.", url: "https://www.enkei.com/" },
  { id: "bbs-cir", brand: "BBS", model: "CI-R", design: "mesh", construction: "Flow formed", sizes: [19, 20], widths: [8.5, 9, 10, 11], offsets: [25, 35, 42, 50, 55], bolts: ["5x112", "5x114.3", "5x120", "5x130"], priceByDia: { 19: 820, 20: 940 }, weightLb18: 20.1, finishes: [F.silver, F.polishedLip, F.black], blurb: "Cross-spoke mesh, the OEM+ favourite for German cars.", url: "https://www.bbs.com/", fitments: { "chevy-corvette-c8": [{ label: "C8 Stingray staggered", front: { dia: 19, width: 9, offset: 44, tire: "245/35ZR19", price: 865, pn: "CIR2203" }, rear: { dia: 20, width: 11.5, offset: 52, tire: "305/30ZR20", price: 1050, pn: "CIR0801" }, trims: ["Stingray 1LT", "Stingray 2LT", "Stingray 3LT", "Stingray Z51"], source: "https://wildhammermotorsports.com/20-26-c8-corvette-wheel-bbs-cir2203bpo-19x9-5x120-et44-satin-black-front-bbs/" }] }  },
  { id: "hre-ff04", brand: "HRE", model: "FF04 FlowForm", design: "multi10", construction: "Flow formed", sizes: [19, 20, 21], widths: [8.5, 9.5, 10.5, 11], offsets: [25, 35, 45, 52, 63], bolts: ["5x112", "5x114.3", "5x120", "5x130"], priceByDia: { 19: 720, 20: 790, 21: 880 }, weightLb18: 21.2, finishes: [F.silver, F.anthracite], blurb: "Ten fine spokes that make every wheel look bigger.", url: "https://www.hrewheels.com/" },
  { id: "vossen-hf5", brand: "Vossen", model: "HF-5", design: "split5", construction: "Cast", sizes: [19, 20, 22], widths: [8.5, 9.5, 10.5], offsets: [20, 30, 38, 45], bolts: ["5x112", "5x114.3", "5x120", "6x139.7"], priceByDia: { 19: 480, 20: 530, 22: 640 }, weightLb18: 23.4, finishes: [F.satinSilver, F.black, F.bronze, F.gunmetal], blurb: "Split five-spoke with real visual punch at a mid budget.", url: "https://vossenwheels.com/", fitments: { "chevy-corvette-c8": [{ label: "C8 Stingray staggered", front: { dia: 19, width: 8.5, offset: 30, tire: "245/35ZR19", price: 649, pn: "HF5-9B60" }, rear: { dia: 20, width: 11, offset: 40, tire: "305/30ZR20", price: 799, pn: "HF5-0B18" }, trims: ["Stingray 1LT", "Stingray 2LT", "Stingray 3LT", "Stingray Z51"], source: "https://www.americanmuscle.com/vossen-corvette-hf5-gloss-black-wheel-20x11-hf5-0b18.html", note: "Hub rings 72.56 → 66.9 included by Vossen" }] }  },
  { id: "vossen-hf2", brand: "Vossen", model: "HF-2", design: "mesh", construction: "Flow formed", sizes: [19, 20], widths: [8.5, 11], offsets: [30, 40], bolts: ["5x120"], priceByDia: { 19: 599, 20: 799 }, weightLb18: 21.5, finishes: [F.black], blurb: "Hybrid-forged mesh-inspired design, sold as a direct bolt-on set for the C8.", url: "https://vossenwheels.com/", fitments: { "chevy-corvette-c8": [{ label: "C8 Stingray staggered", front: { dia: 19, width: 8.5, offset: 30, tire: "245/35ZR19", price: 599, pn: "HF2-9B75" }, rear: { dia: 20, width: 11, offset: 40, tire: "305/30ZR20", price: 799, pn: "HF2-0B13" }, trims: ["Stingray 1LT", "Stingray 2LT", "Stingray 3LT", "Stingray Z51"], source: "https://www.americanmuscle.com/vossen-corvette-hf2-gloss-black-wheel-rear-only-20x11-hf2-0b13.html" }] } },
  { id: "apex-ec7", brand: "Apex", model: "EC-7", design: "seven", construction: "Flow formed", sizes: [18, 19], widths: [8.5, 9.5, 10, 10.5], offsets: [22, 25, 35, 45], bolts: ["5x112", "5x120"], priceByDia: { 18: 395, 19: 425 }, weightLb18: 19.9, finishes: [F.anthracite, F.silver, F.matteBlack], blurb: "Thick-spoked track wheel built for curbs and heat cycles.", url: "https://www.apexraceparts.com/" },
  { id: "gram-57cr", brand: "Gram Lights", model: "57CR", design: "y5", construction: "Cast", sizes: [17, 18, 19], widths: [8, 9, 9.5, 10.5], offsets: [22, 35, 38, 45], bolts: ["4x100", "5x100", "5x114.3"], priceByDia: { 17: 360, 18: 410, 19: 460 }, weightLb18: 18.9, finishes: [F.gunmetal, F.white, F.bronze], blurb: "JDM Y-spoke look on a cast budget.", url: "https://www.rayswheels.co.jp/" },
  { id: "forgestar-f14", brand: "Forgestar", model: "F14", design: "seven", construction: "Flow formed", sizes: [18, 19, 20], widths: [8.5, 9.5, 10, 11], offsets: [20, 29, 35, 45, 50], bolts: ["5x114.3", "5x115", "5x120", "6x135", "6x139.7", "5x127"], priceByDia: { 18: 300, 19: 340, 20: 380 }, weightLb18: 20.8, finishes: [F.black, F.silver, F.bronze], blurb: "Seven-spoke staple for muscle cars and trucks.", url: "https://www.forgestar.com/" },
  ...more(),
];

/* Brand line-up. Prices are estimated street prices per wheel (USD) and are labelled "est.";
   live prices come from the Parts page web search. `design` picks the closest parametric 3D rim. */
function more(): WheelModel[] {
  const ALL = ["5x100", "5x108", "5x112", "5x114.3", "5x120", "5x130"];
  const w = (id: string, brand: string, model: string, design: RimDesign, construction: WheelModel["construction"], sizes: number[], p0: number, weight: number, finishes: Finish[], blurb: string, url: string, bolts = ALL): WheelModel => ({
    id, brand, model, design, construction, sizes,
    widths: [8.5, 9, 9.5, 10, 10.5, 11],
    offsets: [20, 25, 30, 35, 40, 45, 50],
    bolts,
    priceByDia: Object.fromEntries(sizes.map((d, i) => [d, Math.round(p0 * (1 + i * 0.09))])),
    weightLb18: weight, finishes, blurb, url,
  });
  return [
    // Apex
    w("apex-sm10", "Apex", "SM-10", "multi10", "Flow formed", [18, 19, 20], 420, 20.6, [F.silver, F.anthracite, F.matteBlack], "Ten-spoke OEM+ look, BMW-first fitments.", "https://www.apexraceparts.com/"),
    { ...w("apex-vs5rs", "Apex", "VS-5RS", "five", "Forged", [18, 19, 20], 980, 17.6, [F.anthracite, F.silver, F.bronze], "Forged five-spoke with a deep concave face.", "https://apexwheels.com/"), fitments: { "bmw-m4-g82": [{ label: "G8X 19\" staggered", front: { dia: 19, width: 9, offset: 25, tire: "275/35ZR19", price: 809 }, rear: { dia: 19, width: 10, offset: 38, tire: "285/35ZR19", price: 809 }, source: "https://www.turnermotorsport.com/BMW-G82/c-1337-bmw-19-inch-wheels", note: "Sold as a set from $3,236 (Turner Motorsport)" }], "bmw-m3-g80": [{ label: "G8X 19\" staggered", front: { dia: 19, width: 9, offset: 25, tire: "275/35ZR19", price: 809 }, rear: { dia: 19, width: 10, offset: 38, tire: "285/35ZR19", price: 809 }, source: "https://www.turnermotorsport.com/BMW-G82/c-1337-bmw-19-inch-wheels", note: "Sold as a set from $3,236 (Turner Motorsport)" }] } },
    { ...w("apex-vs5", "Apex", "VS-5", "five", "Flow formed", [19], 539, 20.9, [F.anthracite, F.silver, F.matteBlack], "Flow-formed version of Apex's five-spoke, sized square for G8X M cars.", "https://apexwheels.com/", ["5x112"]), fitments: { "bmw-m4-g82": [{ label: "G8X 19\" square", front: { dia: 19, width: 10, offset: 12, tire: "275/35ZR19", price: 539 }, rear: { dia: 19, width: 10, offset: 12, tire: "285/35ZR19", price: 539 }, source: "https://www.bimmerworld.com/Wheels-Tires/APEX-VS-5-19-Wheel-G8X-M2-M3-M4.html", note: "Square set — tyres can rotate side to side" }], "bmw-m3-g80": [{ label: "G8X 19\" square", front: { dia: 19, width: 10, offset: 12, tire: "275/35ZR19", price: 539 }, rear: { dia: 19, width: 10, offset: 12, tire: "285/35ZR19", price: 539 }, source: "https://www.bimmerworld.com/Wheels-Tires/APEX-VS-5-19-Wheel-G8X-M2-M3-M4.html" }] } },
    { ...w("apex-vs5rx", "Apex", "VS-5RX", "five", "Forged", [20, 21], 1019, 24.7, [F.anthracite, F.silver, F.matteBlack], "Forged five-spoke engineered for heavy, fast SUVs and big M brakes.", "https://apexwheels.com/", ["5x112"]), fitments: { "bmw-x5-g05": [{ label: "G05 21\" OEM+ staggered", front: { dia: 21, width: 9.5, offset: 22, tire: "275/40R21", price: 1109 }, rear: { dia: 21, width: 10.5, offset: 28, tire: "315/35R21", price: 1109 }, source: "https://apexwheels.com/fitment-guides/bmw/x5/bmw-g05-x5-wheel-and-tire-fitment-guide", note: "Clears all factory X5 brakes, xDrive compatible" }], "bmw-m8-f92": [{ label: "F9X 21\" staggered", front: { dia: 21, width: 9.5, offset: 22, tire: "275/30ZR21", price: 1109 }, rear: { dia: 21, width: 10.5, offset: 36, tire: "295/30ZR21", price: 1109 }, source: "https://www.turnermotorsport.com/p-38890942-21-apex-vs-5rx-forged-wheels-staggered-set-of-four/" }] } },

    w("apex-arc8", "Apex", "ARC-8", "y5", "Flow formed", [18, 19], 440, 19.8, [F.anthracite, F.silver], "Track-focused split spoke with big brake clearance.", "https://www.apexraceparts.com/"),
    // HRE
    w("hre-ff10", "HRE", "FF10 FlowForm", "split5", "Flow formed", [19, 20, 21], 760, 21.0, [F.silver, F.anthracite, F.black], "Split five-spoke FlowForm, the classic HRE look for less.", "https://www.hrewheels.com/"),
    w("hre-p101", "HRE", "P101 Series", "multi10", "Forged", [19, 20, 21], 2600, 18.4, [F.silver, F.anthracite, F.bronze], "Monoblock forged, made to order for your exact offset.", "https://www.hrewheels.com/"),
    w("hre-p200", "HRE", "P200 Series", "y5", "Forged", [19, 20, 21], 2900, 18.1, [F.silver, F.gunmetal, F.black], "Forged Y-spoke with motorsport proportions.", "https://www.hrewheels.com/"),
    w("hre-527m", "HRE", "527M", "five", "Forged", [19, 20, 21], 2400, 17.9, [F.silver, F.black, F.bronze], "Clean forged five-spoke, OEM+ for M cars.", "https://www.hrewheels.com/"),
    // Vossen
    w("vossen-hf3", "Vossen", "HF-3", "y5", "Cast", [19, 20, 22], 490, 23.6, [F.gunmetal, F.black], "Deep directional Y-spoke concave.", "https://vossenwheels.com/"),
    w("vossen-evo4", "Vossen", "EVO-4 Forged", "split5", "Forged", [20, 21, 22], 1850, 20.4, [F.silver, F.black, F.gunmetal], "Forged split-spoke made per car.", "https://vossenwheels.com/"),
    // BBS
    w("bbs-lm", "BBS", "LM", "mesh", "Forged", [18, 19, 20], 1450, 20.0, [F.silver, F.gold, F.polishedLip], "The two-piece mesh legend with polished lip.", "https://www.bbs.com/"),
    w("bbs-fir", "BBS", "FI-R", "y5", "Forged", [19, 20, 21], 2200, 17.2, [F.black, F.silver, F.bronze], "Ultra-light forged one-piece, Y-spoke.", "https://www.bbs.com/"),
    w("bbs-chr", "BBS", "CH-R", "mesh", "Flow formed", [19, 20], 780, 21.4, [F.silver, F.black], "Satin cross-spoke, big-brake friendly.", "https://www.bbs.com/"),
    w("bbs-ria", "BBS", "RI-A", "mesh", "Forged", [17, 18, 19], 1100, 16.5, [F.gold, F.black, F.silver], "Forged motorsport mesh, very light.", "https://www.bbs.com/"),
    // Volk / RAYS
    w("volk-ce28n", "Volk Racing", "CE28N", "multi10", "Forged", [17, 18, 19], 950, 15.9, [F.bronze, F.white, F.black], "Ten thin forged spokes, iconic on JDM track cars.", "https://www.rayswheels.co.jp/"),
    w("volk-ze40", "Volk Racing", "ZE40", "twin5", "Forged", [18, 19, 20], 1150, 17.0, [F.bronze, F.black, F.gunmetal], "Twin-spoke forged with machined edges.", "https://www.rayswheels.co.jp/"),
    w("volk-g025", "Volk Racing", "G025", "y5", "Forged", [19, 20, 21], 1350, 19.0, [F.black, F.silver], "Luxury-sport Y spoke, deep concave.", "https://www.rayswheels.co.jp/"),
    // Enkei
    w("enkei-nt03rr", "Enkei", "NT03RR", "split5", "Flow formed", [17, 18], 430, 17.5, [F.silver, F.matteBlack, F.gold], "Split five-spoke race wheel with a rib design.", "https://www.enkei.com/"),
    w("enkei-ts10", "Enkei", "TS-10", "multi10", "Flow formed", [17, 18, 19], 330, 18.9, [F.black, F.silver], "Ten-spoke daily wheel on a budget.", "https://www.enkei.com/"),
    // Work / Advan / Rotiform
    w("work-cr-kiwami", "Work", "Emotion CR Kiwami", "split5", "Cast", [17, 18, 19], 460, 19.5, [F.white, F.black, F.gold], "JDM split five-spoke with step lip.", "https://www.work-wheels.co.jp/"),
    w("advan-gt", "Advan", "GT Beyond", "five", "Forged", [18, 19, 20], 1300, 18.0, [F.black, F.silver, F.gunmetal], "Forged five-spoke with racing lug pockets.", "https://www.advan.com/"),
    w("advan-rzdf", "Advan", "RZ-DF2", "y5", "Flow formed", [18, 19], 560, 19.3, [F.black, F.white], "Flow-formed Y spoke for track and street.", "https://www.advan.com/"),
    w("rotiform-blq", "Rotiform", "BLQ", "mesh", "Cast", [18, 19, 20], 360, 24.0, [F.silver, F.black, F.gold], "Euro mesh, stance-scene favourite.", "https://www.rotiform.com/"),
    w("rotiform-lasr", "Rotiform", "LAS-R", "multi10", "Cast", [18, 19, 20], 340, 23.4, [F.silver, F.matteBlack], "Turbofan-inspired face.", "https://www.rotiform.com/"),
    // Titan 7 / Forgeline / Vorsteiner / Velgen / Konig
    w("titan7-ts5", "Titan 7", "T-S5", "split5", "Forged", [18, 19, 20], 650, 18.1, [F.bronze, F.black, F.silver], "Forged split five-spoke at a flow-form price.", "https://www.titan-7.com/"),
    w("titan7-td7", "Titan 7", "T-D7", "seven", "Forged", [18, 19], 620, 17.6, [F.bronze, F.silver], "Forged seven-spoke track wheel.", "https://www.titan-7.com/"),
    w("forgeline-gs1r", "Forgeline", "GS1R", "y5", "Forged", [18, 19, 20], 1450, 17.8, [F.black, F.silver, F.bronze], "US-made forged monoblock, motorsport bred.", "https://www.forgeline.com/"),
    w("vorsteiner-vff103", "Vorsteiner", "V-FF 103", "y5", "Flow formed", [19, 20, 21], 640, 21.3, [F.gunmetal, F.black, F.silver], "Directional Y-spoke flow form.", "https://www.vorsteiner.com/"),
    w("vorsteiner-vfn504", "Vorsteiner", "VFN 504", "five", "Forged", [19, 20, 21], 1650, 19.0, [F.silver, F.black], "Forged five-spoke from the aero specialists.", "https://www.vorsteiner.com/"),
    w("velgen-vf5", "Velgen", "VF5", "five", "Flow formed", [18, 19, 20], 380, 21.5, [F.matteBlack, F.gunmetal], "Budget flow-formed five-spoke.", "https://www.velgenwheels.com/"),
    w("konig-hypergram", "Konig", "Hypergram", "six", "Flow formed", [15, 17, 18], 260, 17.9, [F.bronze, F.black, F.white], "Six-spoke tuner classic at entry price.", "https://www.konigwheels.com/"),
    w("fifteen52-tarmac", "fifteen52", "Tarmac", "five", "Cast", [17, 18, 19], 300, 22.0, [F.white, F.black, F.silver], "Rally-inspired five-spoke.", "https://www.fifteen52.com/"),
    w("hre-522m", "HRE", "522M", "split5", "Forged", [19, 20, 21], 2500, 18.2, [F.silver, F.black, F.gunmetal], "Forged split five-spoke from HRE's M-series.", "https://www.hrewheels.com/"),
    w("work-meister-s1", "Work", "Meister S1 3P", "five", "Cast", [17, 18, 19], 900, 21.0, [F.silver, F.black, F.gold], "Three-piece deep-dish five-spoke, JDM stance classic.", "https://www.work-wheels.co.jp/"),
    w("vossen-vfs4", "Vossen", "VFS-4", "twin5", "Flow formed", [19, 20, 21], 520, 22.4, [F.black, F.silver, F.bronze], "Flow-formed twin-spoke with step lip.", "https://vossenwheels.com/"),
    w("rotiform-six", "Rotiform", "SIX", "six", "Cast", [18, 19, 20], 380, 23.8, [F.silver, F.black, F.gold], "Six-spoke with exposed hardware look.", "https://www.rotiform.com/"),
    w("rotiform-kb1", "Rotiform", "KB1", "multi10", "Cast", [18, 19, 20], 360, 23.0, [F.black, F.silver], "Blade-spoke Euro look.", "https://www.rotiform.com/"),
    w("rotiform-zmo", "Rotiform", "ZMO", "twin5", "Cast", [18, 19, 20], 370, 23.2, [F.silver, F.black], "Twin-spoke turbofan-era style.", "https://www.rotiform.com/"),
    w("adv1-adv5", "ADV.1", "ADV5.0 Track", "split5", "Forged", [19, 20, 21], 2800, 18.6, [F.black, F.silver, F.bronze], "Bespoke forged split-spoke.", "https://www.adv1wheels.com/"),
  ];
}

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
  { id: "trunklip", name: "Trunk lip spoiler", price: [150, 500], install: [60, 150], note: "Bolt-on or tape" },
  { id: "swan", name: "Swan-neck GT wing", price: [1200, 3500], install: [300, 700], note: "Trunk drilling usually required" },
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
  { id: "gloss", name: "Gloss", rough: 0.32, metal: 0.02, clear: 1 },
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
  { id: "silver", name: "Silver", hex: "#c9ccd2" },
  { id: "gold", name: "Gold", hex: "#c9a23a" },
  { id: "orange", name: "Orange", hex: "#e8661c" },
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

/* ───────── Brand aero (vehicle-specific). `slot` drives the 3D part; `wing` the wing shape. ───────── */
export type AeroSlot = "lip" | "skirts" | "diffuser" | "wing";
export type AeroProduct = {
  id: string; brand: string; name: string; slot: AeroSlot;
  wing?: "trunklip" | "ducktail" | "gtwing" | "swan";
  finish: "carbon" | "gloss" | "matte" | "paint";
  price: [number, number]; install: [number, number];
  makes?: string[]; // platforms the brand lists (empty = many)
  url: string; note?: string;
};
const ADRO = ["BMW M4", "BMW M3", "BMW M2", "Toyota Supra", "Toyota GR86", "Subaru BRZ", "Tesla Model 3", "Tesla Model Y", "Honda Civic", "Hyundai Elantra N", "Porsche 911"];
const VERUS = ["Toyota GR86", "Subaru BRZ", "Toyota Supra", "Honda Civic", "Ford Mustang", "Mazda MX-5", "Chevrolet Corvette", "Subaru WRX", "Toyota GR Corolla"];
const VORST = ["BMW M4", "BMW M3", "BMW M2", "Porsche 911", "Lamborghini Huracan", "Audi RS5", "Audi A5", "Audi S5", "Mercedes-Benz C-Class", "Toyota Supra"];
export const AERO_PRODUCTS: AeroProduct[] = [
  { id: "adro-lip", brand: "ADRO", name: "Carbon front lip", slot: "lip", finish: "carbon", price: [1100, 1600], install: [150, 300], makes: ADRO, url: "https://www.adro.com/" },
  { id: "adro-skirts", brand: "ADRO", name: "Carbon side skirts", slot: "skirts", finish: "carbon", price: [1300, 1900], install: [200, 350], makes: ADRO, url: "https://www.adro.com/" },
  { id: "adro-diffuser", brand: "ADRO", name: "Carbon rear diffuser", slot: "diffuser", finish: "carbon", price: [1500, 2300], install: [200, 400], makes: ADRO, url: "https://www.adro.com/" },
  { id: "adro-swan", brand: "ADRO", name: "AT-R4 swan-neck wing", slot: "wing", wing: "swan", finish: "carbon", price: [2900, 3800], install: [350, 700], makes: ADRO, url: "https://www.adro.com/", note: "Trunk drilling required" },
  { id: "adro-ducktail", brand: "ADRO", name: "Carbon ducktail", slot: "wing", wing: "ducktail", finish: "carbon", price: [900, 1300], install: [100, 250], makes: ADRO, url: "https://www.adro.com/" },
  { id: "verus-ucw", brand: "Verus Engineering", name: "UCW swan-neck rear wing", slot: "wing", wing: "swan", finish: "matte", price: [1500, 2200], install: [300, 600], makes: VERUS, url: "https://verusengineering.com/", note: "Track-validated downforce" },
  { id: "verus-splitter", brand: "Verus Engineering", name: "Front splitter", slot: "lip", finish: "matte", price: [700, 1100], install: [200, 400], makes: VERUS, url: "https://verusengineering.com/" },
  { id: "verus-diffuser", brand: "Verus Engineering", name: "Rear diffuser", slot: "diffuser", finish: "matte", price: [600, 950], install: [150, 300], makes: VERUS, url: "https://verusengineering.com/" },
  { id: "vorsteiner-lip", brand: "Vorsteiner", name: "Aero front spoiler", slot: "lip", finish: "carbon", price: [1200, 1800], install: [150, 300], makes: VORST, url: "https://www.vorsteiner.com/" },
  { id: "vorsteiner-ducktail", brand: "Vorsteiner", name: "Aero decklid spoiler", slot: "wing", wing: "ducktail", finish: "carbon", price: [800, 1200], install: [100, 250], makes: VORST, url: "https://www.vorsteiner.com/" },
  { id: "vorsteiner-diffuser", brand: "Vorsteiner", name: "Aero rear diffuser", slot: "diffuser", finish: "carbon", price: [1400, 2100], install: [200, 400], makes: VORST, url: "https://www.vorsteiner.com/" },
  { id: "apr-gtc300", brand: "APR Performance", name: "GTC-300 adjustable wing", slot: "wing", wing: "gtwing", finish: "carbon", price: [1100, 1700], install: [300, 600], url: "https://www.aprperformance.com/" },
  { id: "apr-lip", brand: "APR Performance", name: "Front air dam / splitter", slot: "lip", finish: "carbon", price: [600, 1000], install: [150, 300], url: "https://www.aprperformance.com/" },
  { id: "voltex-type7", brand: "Voltex", name: "Type 7 GT wing", slot: "wing", wing: "swan", finish: "carbon", price: [3200, 4500], install: [350, 700], url: "https://www.voltex.jp/" },
  { id: "maxton-lip", brand: "Maxton Design", name: "Front splitter V.2", slot: "lip", finish: "gloss", price: [250, 420], install: [100, 200], url: "https://maxtondesign.com/" },
  { id: "maxton-skirts", brand: "Maxton Design", name: "Side skirts diffusers", slot: "skirts", finish: "gloss", price: [220, 380], install: [100, 200], url: "https://maxtondesign.com/" },
  { id: "maxton-diffuser", brand: "Maxton Design", name: "Rear valance", slot: "diffuser", finish: "gloss", price: [300, 520], install: [100, 250], url: "https://maxtondesign.com/" },
  { id: "maxton-lip-spoiler", brand: "Maxton Design", name: "Trunk lip spoiler", slot: "wing", wing: "trunklip", finish: "gloss", price: [160, 260], install: [60, 150], url: "https://maxtondesign.com/" },
  { id: "oem-lip-spoiler", brand: "OEM Performance", name: "Factory performance trunk spoiler", slot: "wing", wing: "trunklip", finish: "paint", price: [450, 900], install: [100, 250], url: "", note: "M Performance / TRD / Mugen / S line accessory" },
  { id: "generic-gtwing", brand: "Generic", name: "Carbon GT wing (universal)", slot: "wing", wing: "gtwing", finish: "carbon", price: [400, 900], install: [250, 600], url: "" },
];
export const aeroFor = (make?: string, model?: string) => {
  const k = `${make ?? ""} ${model ?? ""}`.toLowerCase();
  return AERO_PRODUCTS.map((p) => ({ ...p, listed: !p.makes || p.makes.some((m) => k.includes(m.toLowerCase()) || m.toLowerCase().includes(k.trim())) }));
};

/* ───────── Factory colours by make (approximate swatches, for "your car's colour") ───────── */
export const MAKE_PAINTS: Record<string, { name: string; hex: string; finish?: "gloss" | "metallic" | "matte" }[]> = {
  BMW: [
    { name: "Isle of Man Green", hex: "#0f5e48", finish: "metallic" }, { name: "São Paulo Yellow", hex: "#e8c21a" }, { name: "Brooklyn Grey", hex: "#8c9091", finish: "metallic" },
    { name: "Portimao Blue", hex: "#1c4f9c", finish: "metallic" }, { name: "Toronto Red", hex: "#9b1a22", finish: "metallic" }, { name: "Alpine White", hex: "#eeeeea" },
    { name: "Black Sapphire", hex: "#0c0d10", finish: "metallic" }, { name: "Skyscraper Grey", hex: "#7b7f86", finish: "metallic" }, { name: "Frozen Portimao Blue", hex: "#2a4a82", finish: "matte" },
  ],
  Audi: [
    { name: "Nardo Grey", hex: "#7d8085" }, { name: "Glacier White", hex: "#eceeee", finish: "metallic" }, { name: "Mythos Black", hex: "#0d0e10", finish: "metallic" },
    { name: "Navarra Blue", hex: "#1b3c78", finish: "metallic" }, { name: "Tango Red", hex: "#9f1218", finish: "metallic" }, { name: "Daytona Grey", hex: "#4a4d52", finish: "metallic" },
    { name: "District Green", hex: "#2f4a3c", finish: "metallic" }, { name: "Ascari Blue", hex: "#1e3a8a", finish: "metallic" }, { name: "Turbo Blue", hex: "#3a86d6" },
  ],
  Toyota: [
    { name: "Track bRED", hex: "#c0141b" }, { name: "Neptune Blue", hex: "#284e8f", finish: "metallic" }, { name: "Halo", hex: "#f1f0ec" },
    { name: "Raven", hex: "#0e0f11" }, { name: "Steel", hex: "#7e8285", finish: "metallic" }, { name: "Trueno Blue", hex: "#3d7cc9", finish: "metallic" },
    { name: "Nitro Yellow", hex: "#e9c51b" }, { name: "Renaissance Red", hex: "#a3121c", finish: "metallic" },
  ],
  Honda: [
    { name: "Championship White", hex: "#f2f1ea" }, { name: "Rallye Red", hex: "#c0141b" }, { name: "Boost Blue", hex: "#2a5bb8", finish: "metallic" },
    { name: "Sonic Grey", hex: "#7c8287" }, { name: "Crystal Black", hex: "#0e0f12", finish: "metallic" }, { name: "Phoenix Yellow", hex: "#f0c419" },
  ],
  Subaru: [{ name: "WR Blue", hex: "#1f3f9c", finish: "metallic" }, { name: "Solar Orange", hex: "#e26a1d" }, { name: "Ice Silver", hex: "#c9ccce", finish: "metallic" }, { name: "Crystal White", hex: "#eeeeea" }],
  Porsche: [{ name: "GT Silver", hex: "#a6a9ad", finish: "metallic" }, { name: "Guards Red", hex: "#c8102e" }, { name: "Shark Blue", hex: "#1d5fb3" }, { name: "Python Green", hex: "#6fbf3c" }, { name: "Chalk", hex: "#d4d1c8" }, { name: "Gentian Blue", hex: "#1c3a6e", finish: "metallic" }, { name: "Lava Orange", hex: "#e2581d" }],
  Ford: [{ name: "Grabber Blue", hex: "#1a6fc4" }, { name: "Race Red", hex: "#c0151d" }, { name: "Oxford White", hex: "#efefea" }, { name: "Shadow Black", hex: "#0d0e10" }, { name: "Eruption Green", hex: "#2f6b4c", finish: "metallic" }, { name: "Twister Orange", hex: "#e0611c", finish: "metallic" }],
  Chevrolet: [{ name: "Torch Red", hex: "#c3121a" }, { name: "Rapid Blue", hex: "#1a64b6" }, { name: "Accelerate Yellow", hex: "#f0c21a", finish: "metallic" }, { name: "Arctic White", hex: "#eeeeea" }, { name: "Black", hex: "#0d0e10" }],
  Nissan: [{ name: "Ikazuchi Yellow", hex: "#ecc21a" }, { name: "Seiran Blue", hex: "#2a5ca8" }, { name: "Passion Red", hex: "#b3141c" }, { name: "Bayside Blue", hex: "#1f4fa0", finish: "metallic" }, { name: "Pearl White", hex: "#f0efe9" }],
  Tesla: [{ name: "Ultra Red", hex: "#a5121a", finish: "metallic" }, { name: "Stealth Grey", hex: "#3f4247", finish: "metallic" }, { name: "Pearl White", hex: "#eeeeea" }, { name: "Deep Blue", hex: "#1c2f62", finish: "metallic" }, { name: "Quicksilver", hex: "#a5a8ab", finish: "metallic" }],
  "Mercedes-Benz": [{ name: "Selenite Grey", hex: "#5a5d61", finish: "metallic" }, { name: "Polar White", hex: "#efefea" }, { name: "Obsidian Black", hex: "#0b0c0e", finish: "metallic" }, { name: "Spectral Blue", hex: "#1f3f78", finish: "metallic" }, { name: "Green Hell Magno", hex: "#40513a", finish: "matte" }],
  Volkswagen: [{ name: "Lapiz Blue", hex: "#1f4fae", finish: "metallic" }, { name: "Kings Red", hex: "#b1141b", finish: "metallic" }, { name: "Pure White", hex: "#efefea" }, { name: "Moonstone Grey", hex: "#8a8e90" }],
  Hyundai: [{ name: "Performance Blue", hex: "#2b6fb8" }, { name: "Cyber Grey", hex: "#7b7f84", finish: "metallic" }, { name: "Ultimate Red", hex: "#b3141c", finish: "metallic" }],
  Mazda: [{ name: "Soul Red Crystal", hex: "#9c0f18", finish: "metallic" }, { name: "Machine Grey", hex: "#6c7075", finish: "metallic" }, { name: "Zircon Sand", hex: "#b9b3a6", finish: "metallic" }],
  Lexus: [{ name: "Infrared", hex: "#b3121b", finish: "metallic" }, { name: "Ultrasonic Blue", hex: "#2f5ea9", finish: "metallic" }, { name: "Nori Green", hex: "#3c4a3c", finish: "metallic" }],
  Ferrari: [{ name: "Rosso Corsa", hex: "#d40000" }, { name: "Giallo Modena", hex: "#f7d117" }, { name: "Nero Daytona", hex: "#0c0c0e", finish: "metallic" }, { name: "Bianco Avus", hex: "#f1f0ea" }, { name: "Blu Tour de France", hex: "#14285a", finish: "metallic" }, { name: "Grigio Silverstone", hex: "#5c6064", finish: "metallic" }, { name: "Verde British", hex: "#12382a" }],
  Lamborghini: [{ name: "Verde Mantis", hex: "#5fbf2a" }, { name: "Giallo Orion", hex: "#f2c40f" }, { name: "Arancio Borealis", hex: "#f06a14" }, { name: "Blu Cepheus", hex: "#1c63c7" }, { name: "Bianco Monocerus", hex: "#f0efea" }, { name: "Nero Noctis", hex: "#0b0b0d" }, { name: "Grigio Telesto", hex: "#6b6f73" }, { name: "Viola Pasifae", hex: "#4b2a7a", finish: "metallic" }],
  McLaren: [{ name: "Papaya Spark", hex: "#f47a16", finish: "metallic" }, { name: "Volcano Orange", hex: "#d9480f", finish: "metallic" }, { name: "Silica White", hex: "#eeeeea" }, { name: "Onyx Black", hex: "#0b0b0d" }, { name: "Paris Blue", hex: "#1b56b0", finish: "metallic" }, { name: "Lantana Purple", hex: "#4a1f6e", finish: "metallic" }],
  "Aston Martin": [{ name: "AM Racing Green", hex: "#0f4a36", finish: "metallic" }, { name: "Magnetic Silver", hex: "#8b8f93", finish: "metallic" }, { name: "Onyx Black", hex: "#0b0b0d" }, { name: "Lime Essence", hex: "#b7d433" }, { name: "Hyper Red", hex: "#b3121b" }],
  "Alfa Romeo": [{ name: "Alfa Rosso", hex: "#b3121b" }, { name: "Misano Blue", hex: "#1f4fae", finish: "metallic" }, { name: "Vesuvio Grey", hex: "#5b5f63", finish: "metallic" }, { name: "Verde Montreal", hex: "#1f6b45", finish: "metallic" }, { name: "Alfa White", hex: "#efefea" }],
  Dodge: [{ name: "TorRed", hex: "#c3121a" }, { name: "Plum Crazy", hex: "#4b1f7a", finish: "metallic" }, { name: "Go Mango", hex: "#e85f10" }, { name: "Sublime", hex: "#8fd22b" }, { name: "Pitch Black", hex: "#0b0b0d" }, { name: "Destroyer Grey", hex: "#7c7f82" }, { name: "B5 Blue", hex: "#1f7fd1", finish: "metallic" }, { name: "White Knuckle", hex: "#efefea" }],
  Jeep: [{ name: "Firecracker Red", hex: "#c3121a" }, { name: "Sarge Green", hex: "#4a5a3a" }, { name: "Hydro Blue", hex: "#1c63c7", finish: "metallic" }, { name: "Bright White", hex: "#efefea" }, { name: "Black", hex: "#0b0b0d" }, { name: "Tuscadero", hex: "#c2186a", finish: "metallic" }],
  Ram: [{ name: "Flame Red", hex: "#c3121a" }, { name: "Hydro Blue", hex: "#1c63c7", finish: "metallic" }, { name: "Granite Crystal", hex: "#55585c", finish: "metallic" }, { name: "Bright White", hex: "#efefea" }, { name: "Diamond Black", hex: "#0b0b0d", finish: "metallic" }],
  GMC: [{ name: "Summit White", hex: "#efefea" }, { name: "Onyx Black", hex: "#0b0b0d" }, { name: "Cardinal Red", hex: "#b3121b" }, { name: "Sterling Metallic", hex: "#8b8f93", finish: "metallic" }, { name: "Downpour", hex: "#3d5a73", finish: "metallic" }],
  Kia: [{ name: "Ceramic Silver", hex: "#aeb2b6", finish: "metallic" }, { name: "HiChroma Red", hex: "#a5121a", finish: "metallic" }, { name: "Ascot Green", hex: "#1f4a3a", finish: "metallic" }, { name: "Aurora Black", hex: "#0b0b0d", finish: "metallic" }, { name: "Snow White Pearl", hex: "#eeeeea" }],
  Acura: [{ name: "Apex Blue Pearl", hex: "#1f63c7", finish: "metallic" }, { name: "Tiger Eye Pearl", hex: "#e08a14", finish: "metallic" }, { name: "Performance Red", hex: "#b3121b", finish: "metallic" }, { name: "Platinum White", hex: "#eeeeea" }, { name: "Majestic Black", hex: "#0b0b0d", finish: "metallic" }, { name: "Liquid Carbon", hex: "#5b5f63", finish: "metallic" }],
  Infiniti: [{ name: "Dynamic Sunstone Red", hex: "#8f1218", finish: "metallic" }, { name: "Iridium Blue", hex: "#1f3f8c", finish: "metallic" }, { name: "Graphite Shadow", hex: "#5b5f63", finish: "metallic" }, { name: "Pure White", hex: "#efefea" }, { name: "Black Obsidian", hex: "#0b0b0d" }],
  Cadillac: [{ name: "Electric Blue", hex: "#1c63c7" }, { name: "Blaze Orange", hex: "#e85f10", finish: "metallic" }, { name: "Velocity Red", hex: "#c3121a" }, { name: "Summit White", hex: "#efefea" }, { name: "Black Raven", hex: "#0b0b0d" }],
  Genesis: [{ name: "Mallorca Blue", hex: "#1f4fae", finish: "metallic" }, { name: "Havana Red", hex: "#8f1218", finish: "metallic" }, { name: "Siberian Ice", hex: "#b8bcc0", finish: "metallic" }, { name: "Vik Black", hex: "#0b0b0d" }, { name: "Uyuni White", hex: "#efefea" }],
  MINI: [{ name: "Chili Red", hex: "#c3121a" }, { name: "British Racing Green", hex: "#12382a", finish: "metallic" }, { name: "Zesty Yellow", hex: "#e8d21a" }, { name: "Midnight Black", hex: "#0b0b0d", finish: "metallic" }, { name: "Nanuq White", hex: "#efefea" }],
  "Land Rover": [{ name: "Pangea Green", hex: "#4a5a3a", finish: "metallic" }, { name: "Santorini Black", hex: "#0b0b0d", finish: "metallic" }, { name: "Fuji White", hex: "#efefea" }, { name: "Eiger Grey", hex: "#6b6f73", finish: "metallic" }, { name: "Tasman Blue", hex: "#3d6f9c" }],
  Mitsubishi: [{ name: "Rally Red", hex: "#c3121a" }, { name: "Octane Blue", hex: "#1c63c7", finish: "metallic" }, { name: "Wicked White", hex: "#efefea" }, { name: "Phantom Black", hex: "#0b0b0d", finish: "metallic" }],
  Volvo: [{ name: "Fusion Red", hex: "#a5121a", finish: "metallic" }, { name: "Denim Blue", hex: "#34506e", finish: "metallic" }, { name: "Crystal White", hex: "#eeeeea" }, { name: "Onyx Black", hex: "#0b0b0d", finish: "metallic" }, { name: "Thunder Grey", hex: "#5b5f63", finish: "metallic" }],
  Jaguar: [{ name: "British Racing Green", hex: "#12382a", finish: "metallic" }, { name: "Firenze Red", hex: "#a5121a", finish: "metallic" }, { name: "Ultra Blue", hex: "#1c4fc7", finish: "metallic" }, { name: "Fuji White", hex: "#efefea" }, { name: "Santorini Black", hex: "#0b0b0d", finish: "metallic" }],
  Rivian: [{ name: "Rivian Blue", hex: "#1c4fa0" }, { name: "Forest Green", hex: "#27402f" }, { name: "Compass Yellow", hex: "#e8b81a" }, { name: "Glacier White", hex: "#efefea" }, { name: "Midnight", hex: "#0e1014", finish: "metallic" }, { name: "Limestone", hex: "#b9b3a6" }],
};
const GENERIC_PAINTS: { name: string; hex: string; finish?: "gloss" | "metallic" | "matte" }[] = [
  { name: "Solid White", hex: "#efefea" }, { name: "Jet Black", hex: "#0b0b0d" }, { name: "Silver Metallic", hex: "#b4b8bc", finish: "metallic" }, { name: "Gunmetal Grey", hex: "#55585c", finish: "metallic" },
  { name: "Racing Red", hex: "#c3121a" }, { name: "Deep Blue", hex: "#1f3f8c", finish: "metallic" }, { name: "Forest Green", hex: "#1f4a3a", finish: "metallic" }, { name: "Sunburst Yellow", hex: "#f0c21a" },
  { name: "Burnt Orange", hex: "#e06a14", finish: "metallic" }, { name: "Champagne", hex: "#c8bca0", finish: "metallic" }, { name: "Burgundy", hex: "#5a1420", finish: "metallic" }, { name: "Sand Beige", hex: "#b9b3a6" },
];
export const makePaints = (make?: string) => (make && MAKE_PAINTS[make]) || GENERIC_PAINTS;
