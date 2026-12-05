// Curated reference fitment specs for popular US platforms.
// These are reference values for the prototype and are labelled in the UI.
// Production: replaced by the Wheel-Size API (WHEEL_SIZE_API_KEY) via /api/specs.

export type Trim = { name: string; minWheelDia: number; brake: string };
export type VehicleSpec = {
  id: string;
  make: string;
  model: string;
  gen: string;
  years: [number, number];
  body: "coupe" | "sedan" | "hatch" | "suv" | "truck" | "roadster";
  bolt: string;
  centerBore: number;
  oe: { dia: number; width: number; offset: number; tire: string };
  oeRear?: { dia: number; width: number; offset: number; tire: string };
  diaRange: [number, number];
  widthRange: [number, number];
  offsetRange: [number, number];
  trims: Trim[];
  match: string[]; // lowercase model names used to match NHTSA results
};

const t = (name: string, minWheelDia: number, brake = "Standard"): Trim => ({ name, minWheelDia, brake });

export const VEHICLES: VehicleSpec[] = [
  { id: "honda-civic-11", make: "Honda", model: "Civic", gen: "11th gen", years: [2022, 2026], body: "sedan", bolt: "5x114.3", centerBore: 64.1, oe: { dia: 18, width: 8, offset: 50, tire: "235/40R18" }, diaRange: [17, 19], widthRange: [7.5, 9], offsetRange: [35, 50], trims: [t("LX", 16), t("Sport", 17), t("EX", 17), t("Touring", 17), t("Si", 17)], match: ["civic"] },
  { id: "honda-civic-typer-fl5", make: "Honda", model: "Civic Type R", gen: "FL5", years: [2023, 2026], body: "hatch", bolt: "5x120", centerBore: 64.1, oe: { dia: 19, width: 9.5, offset: 60, tire: "265/30ZR19" }, diaRange: [18, 19], widthRange: [9, 10], offsetRange: [40, 60], trims: [t("Type R", 18, "Brembo 4-piston")], match: ["civic type r"] },
  { id: "acura-integra-dc5", make: "Acura", model: "Integra", gen: "DE", years: [2023, 2026], body: "hatch", bolt: "5x114.3", centerBore: 64.1, oe: { dia: 18, width: 8, offset: 50, tire: "235/40R18" }, diaRange: [17, 19], widthRange: [8, 9], offsetRange: [35, 50], trims: [t("Base", 17), t("A-Spec", 17), t("Type S", 18, "Brembo 4-piston")], match: ["integra"] },
  { id: "toyota-gr86", make: "Toyota", model: "GR86", gen: "ZN8", years: [2022, 2026], body: "coupe", bolt: "5x100", centerBore: 56.1, oe: { dia: 18, width: 7.5, offset: 48, tire: "215/40R18" }, diaRange: [17, 19], widthRange: [7.5, 9.5], offsetRange: [35, 48], trims: [t("Base", 17), t("Premium", 17)], match: ["gr86", "86"] },
  { id: "subaru-brz", make: "Subaru", model: "BRZ", gen: "ZD8", years: [2022, 2026], body: "coupe", bolt: "5x100", centerBore: 56.1, oe: { dia: 18, width: 7.5, offset: 48, tire: "215/40R18" }, diaRange: [17, 19], widthRange: [7.5, 9.5], offsetRange: [35, 48], trims: [t("Premium", 17), t("Limited", 17), t("tS", 18, "Brembo")], match: ["brz"] },
  { id: "toyota-supra-a90", make: "Toyota", model: "GR Supra", gen: "A90", years: [2020, 2026], body: "coupe", bolt: "5x112", centerBore: 66.6, oe: { dia: 19, width: 9, offset: 32, tire: "255/35ZR19" }, oeRear: { dia: 19, width: 10, offset: 40, tire: "275/35ZR19" }, diaRange: [18, 20], widthRange: [9, 11], offsetRange: [20, 40], trims: [t("2.0", 18), t("3.0", 18, "Brembo 4-piston"), t("3.0 Premium", 18, "Brembo 4-piston")], match: ["supra", "gr supra"] },
  { id: "toyota-camry-xv70", make: "Toyota", model: "Camry", gen: "XV70", years: [2018, 2024], body: "sedan", bolt: "5x114.3", centerBore: 60.1, oe: { dia: 18, width: 8, offset: 40, tire: "235/45R18" }, diaRange: [17, 20], widthRange: [7.5, 9], offsetRange: [35, 45], trims: [t("LE", 17), t("SE", 17), t("XSE", 17), t("TRD", 17)], match: ["camry"] },
  { id: "toyota-rav4-xa50", make: "Toyota", model: "RAV4", gen: "XA50", years: [2019, 2025], body: "suv", bolt: "5x114.3", centerBore: 60.1, oe: { dia: 18, width: 7.5, offset: 35, tire: "225/60R18" }, diaRange: [17, 20], widthRange: [7, 8.5], offsetRange: [30, 45], trims: [t("LE", 17), t("XLE", 17), t("Adventure", 17), t("TRD Off-Road", 17)], match: ["rav4"] },
  { id: "toyota-tacoma-3", make: "Toyota", model: "Tacoma", gen: "3rd gen", years: [2016, 2023], body: "truck", bolt: "6x139.7", centerBore: 106.1, oe: { dia: 17, width: 7.5, offset: 30, tire: "265/70R17" }, diaRange: [16, 20], widthRange: [7, 9], offsetRange: [0, 30], trims: [t("SR", 16), t("SR5", 16), t("TRD Sport", 17), t("TRD Off-Road", 16), t("TRD Pro", 16)], match: ["tacoma"] },
  { id: "tesla-model3", make: "Tesla", model: "Model 3", gen: "Highland", years: [2024, 2026], body: "sedan", bolt: "5x114.3", centerBore: 64.1, oe: { dia: 18, width: 8.5, offset: 40, tire: "235/45R18" }, diaRange: [18, 20], widthRange: [8.5, 9.5], offsetRange: [30, 45], trims: [t("RWD", 18), t("Long Range AWD", 18), t("Performance", 20, "Performance brakes")], match: ["model 3"] },
  { id: "tesla-modely", make: "Tesla", model: "Model Y", gen: "Juniper", years: [2025, 2026], body: "suv", bolt: "5x114.3", centerBore: 64.1, oe: { dia: 19, width: 9.5, offset: 45, tire: "255/45R19" }, diaRange: [19, 21], widthRange: [9, 10], offsetRange: [35, 45], trims: [t("RWD", 18), t("Long Range AWD", 18), t("Performance", 21, "Performance brakes")], match: ["model y"] },
  { id: "ford-mustang-s650", make: "Ford", model: "Mustang", gen: "S650", years: [2024, 2026], body: "coupe", bolt: "5x114.3", centerBore: 70.5, oe: { dia: 19, width: 9, offset: 45, tire: "255/40R19" }, oeRear: { dia: 19, width: 9.5, offset: 52, tire: "275/40R19" }, diaRange: [18, 20], widthRange: [8.5, 11], offsetRange: [25, 55], trims: [t("EcoBoost", 18), t("GT", 18), t("GT Performance Pack", 19, "Brembo 6-piston"), t("Dark Horse", 19, "Brembo 6-piston")], match: ["mustang"] },
  { id: "ford-f150-14", make: "Ford", model: "F-150", gen: "14th gen", years: [2021, 2026], body: "truck", bolt: "6x135", centerBore: 87.1, oe: { dia: 18, width: 8.5, offset: 44, tire: "275/65R18" }, diaRange: [17, 22], widthRange: [8.5, 10], offsetRange: [0, 44], trims: [t("XL", 17), t("XLT", 17), t("Lariat", 18), t("Raptor", 17)], match: ["f-150", "f150"] },
  { id: "ford-bronco-6", make: "Ford", model: "Bronco", gen: "6th gen", years: [2021, 2026], body: "suv", bolt: "6x139.7", centerBore: 93.1, oe: { dia: 17, width: 8, offset: 30, tire: "255/75R17" }, diaRange: [17, 20], widthRange: [7.5, 9], offsetRange: [-12, 30], trims: [t("Base", 16), t("Big Bend", 17), t("Badlands", 17), t("Wildtrak", 17)], match: ["bronco"] },
  { id: "chevy-camaro-6", make: "Chevrolet", model: "Camaro", gen: "6th gen", years: [2016, 2024], body: "coupe", bolt: "5x120", centerBore: 66.9, oe: { dia: 20, width: 8.5, offset: 35, tire: "245/40R20" }, oeRear: { dia: 20, width: 9.5, offset: 30, tire: "275/35R20" }, diaRange: [18, 20], widthRange: [8.5, 11], offsetRange: [25, 40], trims: [t("1LT", 18), t("SS", 19, "Brembo 4-piston"), t("ZL1", 20, "Brembo 6-piston")], match: ["camaro"] },
  { id: "chevy-corvette-c8", make: "Chevrolet", model: "Corvette", gen: "C8", years: [2020, 2026], body: "coupe", bolt: "5x120", centerBore: 66.9, oe: { dia: 19, width: 8.5, offset: 52, tire: "245/35ZR19" }, oeRear: { dia: 20, width: 11, offset: 64, tire: "305/30ZR20" }, diaRange: [19, 21], widthRange: [8.5, 12], offsetRange: [30, 64], trims: [t("Stingray 1LT", 19, "Brembo 4-piston"), t("Stingray 2LT", 19, "Brembo 4-piston"), t("Stingray 3LT", 19, "Brembo 4-piston"), t("Stingray Z51", 19, "Brembo 4-piston (Z51)"), t("E-Ray", 20, "Brembo carbon-ceramic"), t("Z06", 20, "Brembo 6-piston"), t("ZR1", 20, "Brembo carbon-ceramic")], match: ["corvette"] },
  { id: "chevy-silverado-1500", make: "Chevrolet", model: "Silverado 1500", gen: "T1", years: [2019, 2026], body: "truck", bolt: "6x139.7", centerBore: 78.1, oe: { dia: 20, width: 9, offset: 27, tire: "275/60R20" }, diaRange: [17, 24], widthRange: [8.5, 10], offsetRange: [0, 28], trims: [t("WT", 17), t("LT", 18), t("RST", 20), t("ZR2", 18)], match: ["silverado"] },
  { id: "ram-1500-dt", make: "Ram", model: "1500", gen: "DT", years: [2019, 2026], body: "truck", bolt: "6x139.7", centerBore: 77.8, oe: { dia: 20, width: 9, offset: 19, tire: "275/55R20" }, diaRange: [18, 24], widthRange: [8.5, 10], offsetRange: [0, 25], trims: [t("Tradesman", 18), t("Big Horn", 18), t("Laramie", 20), t("TRX", 18)], match: ["1500", "ram 1500"] },
  { id: "jeep-wrangler-jl", make: "Jeep", model: "Wrangler", gen: "JL", years: [2018, 2026], body: "suv", bolt: "5x127", centerBore: 71.5, oe: { dia: 17, width: 7.5, offset: 44, tire: "245/75R17" }, diaRange: [17, 20], widthRange: [7.5, 9], offsetRange: [-12, 44], trims: [t("Sport", 17), t("Sahara", 18), t("Rubicon", 17)], match: ["wrangler"] },
  { id: "dodge-charger-ld", make: "Dodge", model: "Charger", gen: "LD", years: [2015, 2023], body: "sedan", bolt: "5x115", centerBore: 71.5, oe: { dia: 20, width: 8, offset: 20, tire: "245/45R20" }, diaRange: [18, 22], widthRange: [8, 10], offsetRange: [15, 25], trims: [t("SXT", 18), t("R/T", 20), t("Scat Pack", 20, "Brembo 4-piston"), t("SRT Hellcat", 20, "Brembo 6-piston")], match: ["charger"] },
  { id: "bmw-3-g20", make: "BMW", model: "3 Series", gen: "G20", years: [2019, 2026], body: "sedan", bolt: "5x112", centerBore: 66.6, oe: { dia: 18, width: 8, offset: 27, tire: "225/45R18" }, diaRange: [18, 20], widthRange: [8, 9.5], offsetRange: [25, 40], trims: [t("330i", 17), t("M340i", 18, "M Sport brakes")], match: ["3 series", "330i", "m340i"] },
  { id: "bmw-m4-g82", make: "BMW", model: "M4", gen: "G82", years: [2021, 2026], body: "coupe", bolt: "5x112", centerBore: 66.6, oe: { dia: 19, width: 9.5, offset: 23, tire: "275/35ZR19" }, oeRear: { dia: 20, width: 10.5, offset: 20, tire: "285/30ZR20" }, diaRange: [18, 21], widthRange: [9, 11], offsetRange: [20, 45], trims: [t("Base", 18, "M compound"), t("Competition", 19, "M compound"), t("Competition xDrive · M Carbon", 20, "M carbon-ceramic")], match: ["m4"] },
  { id: "bmw-m8-f92", make: "BMW", model: "M8", gen: "F91/F92/F93", years: [2020, 2026], body: "coupe", bolt: "5x112", centerBore: 66.6, oe: { dia: 20, width: 9.5, offset: 28, tire: "275/35ZR20" }, oeRear: { dia: 20, width: 10.5, offset: 28, tire: "285/35ZR20" }, diaRange: [19, 21], widthRange: [9.5, 10.5], offsetRange: [20, 36], trims: [t("M8", 19, "M compound 6-piston"), t("Competition", 20, "M compound 6-piston"), t("Competition · M Carbon", 20, "M carbon-ceramic")], match: ["m8"] },
  { id: "bmw-x5-g05", make: "BMW", model: "X5", gen: "G05", years: [2019, 2026], body: "suv", bolt: "5x112", centerBore: 66.6, oe: { dia: 20, width: 9, offset: 35, tire: "275/45R20" }, diaRange: [19, 22], widthRange: [9, 10.5], offsetRange: [20, 45], trims: [t("sDrive40i", 19), t("xDrive40i", 19), t("xDrive50e", 20), t("M60i xDrive", 20, "M Sport brakes")], match: ["x5"] },
  { id: "bmw-m3-g80", make: "BMW", model: "M3", gen: "G80", years: [2021, 2026], body: "sedan", bolt: "5x112", centerBore: 66.6, oe: { dia: 19, width: 9.5, offset: 23, tire: "275/35ZR19" }, oeRear: { dia: 20, width: 10.5, offset: 20, tire: "285/30ZR20" }, diaRange: [18, 21], widthRange: [9, 11], offsetRange: [20, 45], trims: [t("Base", 18, "M compound"), t("Competition", 19, "M compound"), t("Competition xDrive · M Carbon", 20, "M carbon-ceramic")], match: ["m3"] },
  { id: "audi-a4-b9", make: "Audi", model: "A4 / S4", gen: "B9", years: [2017, 2025], body: "sedan", bolt: "5x112", centerBore: 66.5, oe: { dia: 18, width: 8, offset: 39, tire: "245/40R18" }, diaRange: [18, 20], widthRange: [8, 9], offsetRange: [30, 45], trims: [t("A4 Premium", 17), t("S4", 18, "S brakes")], match: ["a4", "s4"] },
  { id: "vw-gti-mk8", make: "Volkswagen", model: "Golf GTI", gen: "Mk8", years: [2022, 2026], body: "hatch", bolt: "5x112", centerBore: 57.1, oe: { dia: 18, width: 7.5, offset: 49, tire: "225/40R18" }, diaRange: [17, 19], widthRange: [7.5, 9], offsetRange: [40, 51], trims: [t("S", 17), t("SE", 18), t("Autobahn", 18)], match: ["gti", "golf gti"] },
  { id: "subaru-wrx-vb", make: "Subaru", model: "WRX", gen: "VB", years: [2022, 2026], body: "sedan", bolt: "5x114.3", centerBore: 56.1, oe: { dia: 18, width: 8.5, offset: 55, tire: "245/40R18" }, diaRange: [17, 19], widthRange: [8, 9.5], offsetRange: [40, 55], trims: [t("Base", 17), t("Premium", 18), t("GT", 18, "Brembo 6-piston"), t("tS", 18, "Brembo 6-piston")], match: ["wrx"] },
  { id: "mazda-mx5-nd", make: "Mazda", model: "MX-5 Miata", gen: "ND", years: [2016, 2026], body: "roadster", bolt: "4x100", centerBore: 54.1, oe: { dia: 17, width: 7, offset: 45, tire: "205/45R17" }, diaRange: [16, 17], widthRange: [7, 8.5], offsetRange: [35, 45], trims: [t("Sport", 16), t("Club", 17, "Optional Brembo"), t("Grand Touring", 17)], match: ["mx-5", "miata"] },
  { id: "nissan-z-rz34", make: "Nissan", model: "Z", gen: "RZ34", years: [2023, 2026], body: "coupe", bolt: "5x114.3", centerBore: 66.1, oe: { dia: 19, width: 9.5, offset: 40, tire: "255/40R19" }, oeRear: { dia: 19, width: 10, offset: 30, tire: "275/35R19" }, diaRange: [18, 20], widthRange: [9, 10.5], offsetRange: [20, 40], trims: [t("Sport", 18), t("Performance", 19, "Akebono 4-piston"), t("NISMO", 19, "Akebono 4-piston")], match: ["z", "400z"] },
  { id: "hyundai-elantra-n", make: "Hyundai", model: "Elantra N", gen: "CN7", years: [2022, 2026], body: "sedan", bolt: "5x114.3", centerBore: 67.1, oe: { dia: 19, width: 8, offset: 50, tire: "245/35ZR19" }, diaRange: [18, 19], widthRange: [8, 9], offsetRange: [35, 50], trims: [t("N", 18, "N brakes")], match: ["elantra n"] },
  { id: "porsche-911-992", make: "Porsche", model: "911", gen: "992", years: [2020, 2026], body: "coupe", bolt: "5x130", centerBore: 71.6, oe: { dia: 20, width: 8.5, offset: 53, tire: "245/35ZR20" }, oeRear: { dia: 21, width: 11.5, offset: 67, tire: "305/30ZR21" }, diaRange: [19, 21], widthRange: [8.5, 11.5], offsetRange: [45, 70], trims: [t("Carrera", 19), t("Carrera S", 20, "6-piston"), t("Carrera GTS", 20, "6-piston / PCCB")], match: ["911"] },
  { id: "mb-cclass-w206", make: "Mercedes-Benz", model: "C-Class", gen: "W206", years: [2022, 2026], body: "sedan", bolt: "5x112", centerBore: 66.6, oe: { dia: 18, width: 7.5, offset: 43, tire: "225/45R18" }, diaRange: [18, 20], widthRange: [7.5, 9], offsetRange: [30, 45], trims: [t("C 300", 17), t("AMG C 43", 19, "AMG brakes")], match: ["c-class", "c300", "c 300"] },
  { id: "lexus-is-xe30", make: "Lexus", model: "IS", gen: "XE30", years: [2021, 2026], body: "sedan", bolt: "5x114.3", centerBore: 60.1, oe: { dia: 18, width: 8, offset: 45, tire: "235/40R18" }, diaRange: [18, 19], widthRange: [8, 9.5], offsetRange: [30, 45], trims: [t("IS 300", 17), t("IS 350 F Sport", 18), t("IS 500 F Sport Performance", 19)], match: ["is 300", "is 350", "is 500", "is"] },
  { id: "kia-stinger", make: "Kia", model: "Stinger", gen: "CK", years: [2018, 2023], body: "sedan", bolt: "5x114.3", centerBore: 67.1, oe: { dia: 19, width: 8, offset: 39, tire: "225/40R19" }, oeRear: { dia: 19, width: 8.5, offset: 48, tire: "255/35R19" }, diaRange: [18, 20], widthRange: [8, 9], offsetRange: [35, 45], trims: [t("GT-Line", 18), t("GT", 19, "Brembo 4-piston")], match: ["stinger"] },
];

export const vehicleSpec = (id?: string) => VEHICLES.find((v) => v.id === id);

export function matchSpec(make: string, model: string, year: number): VehicleSpec | undefined {
  const mk = make.toLowerCase();
  const md = model.toLowerCase();
  const cands = VEHICLES.filter((v) => v.make.toLowerCase() === mk && year >= v.years[0] && year <= v.years[1]);
  // prefer the most specific (longest) match
  return cands
    .filter((v) => v.match.some((m) => md === m || md.includes(m)))
    .sort((a, b) => Math.max(...b.match.map((m) => (md.includes(m) ? m.length : 0))) - Math.max(...a.match.map((m) => (md.includes(m) ? m.length : 0))))[0];
}

export const POPULAR_MAKES = [
  "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Buick", "Cadillac", "Chevrolet", "Chrysler", "Dodge", "Ferrari", "Fiat", "Ford",
  "Genesis", "GMC", "Honda", "Hyundai", "Infiniti", "Jaguar", "Jeep", "Kia", "Lamborghini", "Land Rover", "Lexus", "Lincoln", "Lotus", "Lucid",
  "Maserati", "Mazda", "McLaren", "Mercedes-Benz", "MINI", "Mitsubishi", "Nissan", "Polestar", "Pontiac", "Porsche", "Ram", "Rivian", "Rolls-Royce",
  "Scion", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo",
];

/** Match a user's trim label to the spec's trim list ("Stingray Z51" → "Stingray Z51", "2LT" → "Stingray 2LT"). */
export function findTrim(v: VehicleSpec, name?: string | null): Trim | undefined {
  if (!name) return undefined;
  const n = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const want = n(name);
  return v.trims.find((t) => n(t.name) === want) ?? v.trims.find((t) => n(t.name).includes(want) || want.includes(n(t.name))) ?? v.trims.find((t) => want.split(" ").some((w) => w.length > 1 && n(t.name).split(" ").includes(w)));
}
