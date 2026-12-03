import { BuildConfig, STOCK } from "./build";

export const img = (id: string, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export type Style = "OEM+" | "Track" | "Stance" | "Daily" | "Show" | "Off-road";
export const STYLES: Style[] = ["OEM+", "Track", "Stance", "Daily", "Show", "Off-road"];

export type InspoBuild = {
  id: string;
  title: string;
  vehicleId: string;
  year: number;
  trim: string;
  styles: Style[];
  photo: string;
  owner: string;
  city: string;
  story: string;
  reportedCost: number | null;
  costType: "Owner-reported" | "Shop quote";
  measured: boolean;
  config: BuildConfig;
  likes: number;
};

const C = (p: Partial<BuildConfig>): BuildConfig => ({ ...STOCK, ...p, exhaust: { ...STOCK.exhaust, ...(p.exhaust ?? {}) }, lighting: { ...STOCK.lighting, ...(p.lighting ?? {}) }, interior: { ...STOCK.interior, ...(p.interior ?? {}) }, aero: { ...STOCK.aero, ...(p.aero ?? {}) }, paint: { ...STOCK.paint, ...(p.paint ?? {}) }, brakes: { ...STOCK.brakes, ...(p.brakes ?? {}) } });

// Sample content for the prototype — clearly labelled "Sample build" in the UI.
export const BUILDS: InspoBuild[] = [
  { id: "b01", title: "Bronze six-spoke daily", vehicleId: "porsche-911-992", year: 2022, trim: "Carrera S", styles: ["OEM+", "Daily"], photo: "photo-1503376780353-7e6692767b70", owner: "@m.carrera", city: "Brooklyn, NY", story: "Kept factory height and swapped to bronze forged six-spokes. Zero rubbing, daily-driven through winter on a second set.", reportedCost: 7900, costType: "Owner-reported", measured: true, likes: 2140,
    config: C({ wheel: { id: "volk-te37-ultra", dia: 20, finish: "bronze" }, tire: "michelin-ps4s", paint: { color: "obsidian", finish: "gloss", method: "wrap" }, brakes: { caliper: "yellow", bbk: false }, exhaust: { system: "catback", tips: "titanium" } }) },
  { id: "b02", title: "Track-day M4", vehicleId: "bmw-m4-g82", year: 2023, trim: "Competition", styles: ["Track"], photo: "photo-1617531653332-bd46c24f2068", owner: "@jk.g82", city: "Queens, NY", story: "Dedicated track set on 19s with semi-slicks, carbon lip and wing. Street set stays factory.", reportedCost: 6400, costType: "Owner-reported", measured: true, likes: 1890,
    config: C({ wheel: { id: "apex-ec7", dia: 19, finish: "anthracite" }, tire: "toyo-r888r", paint: { color: "rosso", finish: "gloss", method: "wrap" }, aero: { lip: true, skirts: false, diffuser: true, wing: "gtwing", trim: "carbon" }, height: "coilovers", brakes: { caliper: "red", bbk: false }, exhaust: { system: "titanium", tips: "titanium" }, lighting: { tails: "smoked", heads: "stock" } }) },
  { id: "b03", title: "Nardo OEM+ M3", vehicleId: "bmw-m3-g80", year: 2022, trim: "Competition", styles: ["OEM+"], photo: "photo-1580273916550-e323be2ae537", owner: "@noah.m3", city: "Long Island, NY", story: "Satin Nardo wrap, mesh wheels and a carbon trim package. Looks factory, just better.", reportedCost: 9800, costType: "Shop quote", measured: true, likes: 1260,
    config: C({ wheel: { id: "bbs-cir", dia: 20, finish: "silver" }, tire: "michelin-ps4s", paint: { color: "nardo", finish: "satin", method: "wrap" }, aero: { lip: true, skirts: true, diffuser: false, wing: "ducktail", trim: "carbon" }, height: "springs", brakes: { caliper: "blue", bbk: false } }) },
  { id: "b04", title: "Mustang on seven-spokes", vehicleId: "ford-mustang-s650", year: 2024, trim: "GT Performance Pack", styles: ["Daily", "Stance"], photo: "photo-1494976388531-d1058494cdd8", owner: "@tb.s650", city: "Yonkers, NY", story: "Gloss-black seven-spokes and lowering springs. Owner says no rub with Brembos; not measured by us.", reportedCost: 3900, costType: "Owner-reported", measured: false, likes: 1320,
    config: C({ wheel: { id: "forgestar-f14", dia: 20, finish: "black" }, tire: "conti-dws06", paint: { color: "obsidian", finish: "gloss", method: "wrap" }, aero: { lip: true, skirts: false, diffuser: false, wing: "ducktail", trim: "black" }, height: "springs", brakes: { caliper: "red", bbk: false }, tint: "35", exhaust: { system: "catback", tips: "black" }, lighting: { tails: "dark", heads: "stock" } }) },
  { id: "b05", title: "Range-friendly Model 3", vehicleId: "tesla-model3", year: 2024, trim: "Long Range AWD", styles: ["Daily", "OEM+"], photo: "photo-1560958089-b8a1929cea89", owner: "@priya.m3", city: "Hoboken, NJ", story: "19-inch flow-formed with all-seasons. Owner measured about 3% range loss.", reportedCost: 2900, costType: "Owner-reported", measured: true, likes: 2410,
    config: C({ wheel: { id: "hre-ff04", dia: 19, finish: "anthracite" }, tire: "michelin-psas4", paint: { color: "arctic", finish: "gloss", method: "wrap" }, aero: { lip: false, skirts: false, diffuser: false, wing: "none", trim: "black" }, tint: "35" }) },
  { id: "b06", title: "Miami Blue show car", vehicleId: "porsche-911-992", year: 2021, trim: "Carrera", styles: ["Show", "Stance"], photo: "photo-1614162692292-7ac56d7f7f1e", owner: "@elena.992", city: "Stamford, CT", story: "Air suspension, polished-lip mesh and full carbon aero. Built for shows, not potholes.", reportedCost: null, costType: "Owner-reported", measured: false, likes: 640,
    config: C({ wheel: { id: "bbs-cir", dia: 20, finish: "black-lip" }, tire: "michelin-ps4s", paint: { color: "miami", finish: "gloss", method: "paint" }, aero: { lip: true, skirts: true, diffuser: true, wing: "gtwing", trim: "carbon" }, height: "slammed", brakes: { caliper: "yellow", bbk: false }, tint: "20" }) },
  { id: "b07", title: "White Z on Y-spokes", vehicleId: "nissan-z-rz34", year: 2023, trim: "Performance", styles: ["Track", "Daily"], photo: "photo-1568605117036-5fe5e7bab0b7", owner: "@dee.z", city: "Newark, NJ", story: "Bronze 57CRs in 19s, coilovers and a ducktail. Owner measured clearance at full lock.", reportedCost: 4300, costType: "Owner-reported", measured: true, likes: 980,
    config: C({ wheel: { id: "gram-57cr", dia: 19, finish: "bronze" }, tire: "michelin-ps4s", paint: { color: "arctic", finish: "gloss", method: "wrap" }, aero: { lip: true, skirts: true, diffuser: false, wing: "ducktail", trim: "black" }, height: "coilovers" }) },
  { id: "b08", title: "Papaya Civic Si", vehicleId: "honda-civic-11", year: 2023, trim: "Si", styles: ["Daily", "Track"], photo: "photo-1619767886558-efdc259cde1a", owner: "@civic.si", city: "Philadelphia, PA", story: "RPF1s in 18x9.5, lowering springs, and a papaya wrap. Daily driver, autocross on weekends.", reportedCost: 5200, costType: "Owner-reported", measured: true, likes: 870,
    config: C({ wheel: { id: "enkei-rpf1", dia: 18, finish: "silver" }, tire: "conti-dws06", paint: { color: "papaya", finish: "gloss", method: "wrap" }, aero: { lip: true, skirts: false, diffuser: false, wing: "none", trim: "black" }, height: "springs" }) },
];

export const buildById = (id: string) => BUILDS.find((b) => b.id === id);
