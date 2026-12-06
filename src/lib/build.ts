import { CARBON_PARTS, POWER_MODS } from "./power";
import { AERO, AERO_PRODUCTS, AeroSlot, BRAKES, CALIPERS, DATA_DATE, EXHAUSTS, EXHAUST_TIPS, HEIGHTS, INTERIOR, LEATHERS, LIGHTING, PAINTS, PAINT_FINISHES, PAINT_METHODS, TAILS, TINTS, WHEELS, WheelModel, tireById, wheelById, Category } from "./catalog";
import { findTrim, type VehicleSpec } from "./vehicles";

/* ───────── Build configuration (what the 3D studio renders) ───────── */
export type BuildConfig = {
  wheel: { id: string; dia: number; finish: string } | null; // null = factory wheels
  tire: string | null; // tire model id
  paint: { color: string; finish: "gloss" | "metallic" | "satin" | "matte"; method: "wrap" | "paint" };
  aero: { lip: boolean; skirts: boolean; diffuser: boolean; wing: "none" | "trunklip" | "ducktail" | "gtwing" | "swan"; trim: "stock" | "carbon" | "black"; picks?: Partial<Record<AeroSlot, string>> };
  height: string;
  brakes: { caliper: string; bbk: boolean };
  tint: string;
  exhaust: { system: "stock" | "axleback" | "catback" | "titanium"; tips: string };
  lighting: { tails: string; heads: "stock" | "tinted" | "yellow" | "led"; on?: boolean; tailOn?: boolean; glow?: string | null };
  interior: { leather: string };
  power?: string[]; // engine / performance parts (POWER_MODS ids)
  carbon?: string[]; // carbon body panels (CARBON_PARTS ids)
  partMeta?: Record<string, { brand: string; name: string; low?: number | null; high?: number | null; url?: string | null; image?: string | null; render?: { spec?: Record<string, unknown>; wing?: string } | null; gain?: { hp?: number; tq?: number } | null; mod?: string | null; fit?: string | null }>; // library parts picked in the studio
};

export const STOCK: BuildConfig = {
  wheel: null,
  tire: null,
  paint: { color: "stock", finish: "metallic", method: "wrap" },
  aero: { lip: false, skirts: false, diffuser: false, wing: "none", trim: "stock" },
  height: "stock",
  brakes: { caliper: "stock", bbk: false },
  tint: "none",
  exhaust: { system: "stock", tips: "stock" },
  lighting: { tails: "stock", heads: "stock" },
  interior: { leather: "stock" },
};

/** paint.color: a PAINTS id, "stock", or "hex:#rrggbb|Name" for factory/custom colours. */
export const paintHex = (c: BuildConfig, factory = "#1e2a44") => (c.paint.color.startsWith("hex:") ? c.paint.color.slice(4, 11) : PAINTS.find((p) => p.id === c.paint.color)?.hex || factory);
export const paintName = (c: BuildConfig) => (c.paint.color.startsWith("hex:") ? c.paint.color.split("|")[1] || c.paint.color.slice(4, 11) : PAINTS.find((p) => p.id === c.paint.color)?.name ?? "Factory colour");
export const caliperHex = (c: BuildConfig) => CALIPERS.find((x) => x.id === c.brakes.caliper)?.hex ?? "#55585e";
export const heightDrop = (c: BuildConfig) => HEIGHTS.find((h) => h.id === c.height)?.drop ?? 0;
export const tintVlt = (c: BuildConfig) => TINTS.find((t) => t.id === c.tint)?.vlt ?? null;
export const paintFinish = (c: BuildConfig) => PAINT_FINISHES.find((f) => f.id === c.paint.finish)!;

/* ───────── Fitment rules (deterministic; the AI never decides these) ───────── */
export type FitStatus = "fits" | "confirm" | "nofit" | "nodata";
export const FIT_LABEL: Record<FitStatus, string> = { fits: "Fits", confirm: "Confirm with a pro", nofit: "Doesn't fit", nodata: "No data" };
export const FIT_COLOR: Record<FitStatus, string> = { fits: "var(--ok)", confirm: "var(--warn)", nofit: "var(--bad)", nodata: "var(--none)" };
export type Check = { label: string; ok: boolean | null; mine: string; part: string; term?: string };
export type FitResult = { status: FitStatus; checks: Check[]; questions: string[]; reason: string };

export type WheelVariant = { dia: number; width: number; offset: number; bolt: string; cb: number };

/** Pick the size/offset of a wheel model closest to the vehicle's factory fitment. */
export function bestVariant(w: WheelModel, dia: number, v?: VehicleSpec): WheelVariant | null {
  if (!w.sizes.includes(dia)) return null;
  const bolt = v ? (w.bolts.includes(v.bolt) ? v.bolt : null) : w.bolts[0];
  const cb = bolt === "5x130" ? 71.6 : bolt === "5x112" ? 66.6 : bolt?.startsWith("6x") ? 106.1 : 73.1;
  if (!v) return { dia, width: w.widths[1] ?? w.widths[0], offset: w.offsets[1] ?? w.offsets[0], bolt: bolt!, cb };
  const width = [...w.widths].sort((a, b) => Math.abs(a - (v.oe.width + 0.5)) - Math.abs(b - (v.oe.width + 0.5)))[0];
  const target = Math.min(Math.max(v.oe.offset - 5, v.offsetRange[0]), v.offsetRange[1]);
  const offset = [...w.offsets].sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  return { dia, width, offset, bolt: bolt ?? w.bolts[0], cb };
}

export function wheelFit(w: WheelModel, dia: number, v?: VehicleSpec, trimName?: string, height = "stock"): FitResult & { variant: WheelVariant | null } {
  if (!v) return { status: "nodata", checks: [], questions: ["Add your car to check fitment"], reason: "No vehicle data", variant: bestVariant(w, dia) };
  // brand-published fitment for this exact car wins: those sizes are what the brand sells for it
  const fits = w.fitments?.[v.id]?.filter((f) => !f.trims || !trimName || f.trims.some((t) => findTrim({ ...v, trims: [{ name: t, minWheelDia: 0, brake: "" }] }, trimName)));
  if (fits?.length) {
    const f = fits.find((x) => x.front.dia === dia || x.rear?.dia === dia) ?? fits[0];
    const fr = f.front, re = f.rear;
    const checks: Check[] = [
      { label: "Bolt pattern", ok: true, mine: v.bolt, part: v.bolt, term: "bolt" },
      { label: "Front", ok: true, mine: `${v.oe.dia}x${v.oe.width} ET${v.oe.offset}`, part: `${fr.dia}x${fr.width} ET${fr.offset}`, term: "offset" },
      ...(re ? [{ label: "Rear", ok: true, mine: v.oeRear ? `${v.oeRear.dia}x${v.oeRear.width} ET${v.oeRear.offset}` : "—", part: `${re.dia}x${re.width} ET${re.offset}`, term: "offset" } as Check] : []),
    ];
    return { status: "fits", checks, questions: f.note ? [f.note] : [], reason: `${w.brand} ${f.label}: ${fr.dia}x${fr.width} ET${fr.offset}${re ? ` / ${re.dia}x${re.width} ET${re.offset}` : ""}`, variant: { dia: fr.dia, width: fr.width, offset: fr.offset, bolt: v.bolt, cb: v.centerBore } };
  }
  if (v.oeRear && (v.oeRear.width - v.oe.width >= 1 || v.oeRear.dia !== v.oe.dia)) {
    // staggered cars need a matched front/rear set made for them — a generic size never fits
    return { status: "nofit", checks: [{ label: "Staggered set", ok: false, mine: `${v.oe.dia}x${v.oe.width} / ${v.oeRear.dia}x${v.oeRear.width}`, part: "Not made for this car" }], questions: [], reason: `${w.brand} doesn't list a ${v.make} ${v.model} ${v.gen} set`, variant: null };
  }
  const variant = bestVariant(w, dia, v);
  const checks: Check[] = [];
  const questions: string[] = [];
  const boltOk = w.bolts.includes(v.bolt);
  checks.push({ label: "Bolt pattern", ok: boltOk, mine: v.bolt, part: boltOk ? v.bolt : `Available: ${w.bolts.join(", ")}`, term: "bolt" });
  if (!variant || !boltOk) {
    if (!boltOk) questions.push("This design isn't made in your bolt pattern. Adapters are not recommended — choose another wheel.");
    return { status: "nofit", checks, questions, reason: `Not offered in ${v.bolt}`, variant };
  }
  const cbOk = variant.cb >= v.centerBore;
  checks.push({ label: "Center bore", ok: cbOk, mine: `${v.centerBore} mm`, part: `${variant.cb} mm`, term: "centerbore" });
  if (cbOk && Math.abs(variant.cb - v.centerBore) > 0.2) questions.push(`Order hub-centric rings ${variant.cb} → ${v.centerBore} mm`);
  const diaOk = dia >= v.diaRange[0] && dia <= v.diaRange[1];
  checks.push({ label: "Diameter", ok: diaOk, mine: `${v.diaRange[0]}–${v.diaRange[1]} in`, part: `${dia} in`, term: "diameter" });
  const trim = findTrim(v, trimName);
  let brakeOk: boolean | null = null;
  if (trim) {
    brakeOk = dia >= trim.minWheelDia;
    checks.push({ label: "Brake clearance", ok: brakeOk, mine: `${trim.brake}: ≥ ${trim.minWheelDia} in`, part: `${dia} in`, term: "diameter" });
  } else {
    // trim unknown: only pass if the wheel clears the biggest brake package offered on this car
    const need = Math.max(...v.trims.map((t) => t.minWheelDia));
    brakeOk = dia >= need;
    checks.push({ label: "Brake clearance", ok: brakeOk, mine: `All ${v.model} brake packages: ≥ ${need} in`, part: `${dia} in`, term: "diameter" });
  }
  const wOk = variant.width >= v.widthRange[0] && variant.width <= v.widthRange[1];
  checks.push({ label: "Width", ok: wOk ? true : null, mine: `${v.widthRange[0]}–${v.widthRange[1]} in`, part: `${variant.width} in`, term: "width" });
  const oOk = variant.offset >= v.offsetRange[0] && variant.offset <= v.offsetRange[1];
  const oNear = !oOk && variant.offset >= v.offsetRange[0] - 5 && variant.offset <= v.offsetRange[1] + 5;
  checks.push({ label: "Offset", ok: oOk ? true : oNear ? null : false, mine: `ET${v.offsetRange[0]}–${v.offsetRange[1]}`, part: `ET${variant.offset}`, term: "offset" });
  if (oNear) questions.push(`ET${variant.offset} is at the edge of the range — ask about fender rolling or camber`);
  if (height !== "stock") questions.push("Car is lowered — confirm fender clearance at full lock and compression");
  questions.push("Confirm clearance with a test fit before tires are mounted");
  let status: FitStatus = "fits";
  if (!diaOk || brakeOk === false || (!oOk && !oNear) || !cbOk) status = "nofit";
  else if (oNear || !wOk) status = "confirm";
  const reason = status === "fits" ? "All checks pass on reference data" : status === "confirm" ? "Passes, with items to confirm" : checks.find((c) => c.ok === false)?.label + " out of range";
  return { status, checks, questions, reason, variant };
}

/* ───────── Tire sizing: keep overall diameter within ±3 % of factory ───────── */
const parseTire = (s: string) => {
  const m = s.match(/(\d+)\/(\d+)Z?R(\d+)/);
  return m ? { w: +m[1], a: +m[2], d: +m[3] } : null;
};
export const overallMm = (w: number, a: number, d: number) => d * 25.4 + (2 * w * a) / 100;

export function recommendTire(v: VehicleSpec | undefined, dia: number, wheelWidth: number): { size: string; diffPct: number } {
  const oe = v ? parseTire(v.oe.tire) : { w: 245, a: 40, d: 19 };
  const target = oe ? overallMm(oe.w, oe.a, oe.d) : 660;
  const idealW = Math.round((wheelWidth * 25.4 + 20) / 10) * 10 + 5; // ≈ wheel width + 20 mm
  let best = { size: "", diffPct: 99 };
  for (const w of [205, 215, 225, 235, 245, 255, 265, 275, 285, 295, 305].filter((x) => Math.abs(x - idealW) <= 20))
    for (const a of [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75]) {
      const d = ((overallMm(w, a, dia) - target) / target) * 100;
      if (Math.abs(d) < Math.abs(best.diffPct) || (Math.abs(Math.abs(d) - Math.abs(best.diffPct)) < 0.3 && Math.abs(w - idealW) < 10)) best = { size: `${w}/${a}R${dia}`, diffPct: Math.round(d * 10) / 10 };
    }
  return best;
}

/* ───────── Line items & cost ───────── */
export type Line = { cat: Category; name: string; detail: string; qty: number; low: number; high: number; install: [number, number]; fit: FitStatus; reason: string; source: string; buy?: string; partId?: string };

export function lineItems(c: BuildConfig, v?: VehicleSpec, trim?: string): Line[] {
  const L: Line[] = [];
  // every option the Studio offers is already filtered to this car, so its quote line is the car-specific version
  const genericConfirm: FitStatus = v ? "fits" : "nodata";
  const carName = v ? `${v.make} ${v.model} ${v.gen}` : "";
  if (c.wheel) {
    const w = wheelById(c.wheel.id)!;
    const f = wheelFit(w, c.wheel.dia, v, trim, c.height);
    const vr = f.variant;
    const fm = v ? w.fitments?.[v.id]?.[0] : undefined;
    const p = w.priceByDia[c.wheel.dia] ?? 500;
    const fin = w.finishes.find((x) => x.id === c.wheel!.finish)?.name;
    const t = tireById(c.tire ?? "michelin-psas4")!;
    if (fm) {
      // staggered set the brand sells for this car: 2 front + 2 rear, factory tyre sizes
      const pf = fm.front.price ?? p, pr = fm.rear?.price ?? pf;
      L.push({ cat: "wheels", name: `${w.brand} ${w.model}`, detail: `${fm.front.dia}x${fm.front.width} ET${fm.front.offset}${fm.rear ? ` / ${fm.rear.dia}x${fm.rear.width} ET${fm.rear.offset}` : ""} · ${v!.bolt} · ${fin}`, qty: 4, low: pf * 2 + pr * 2, high: Math.round((pf * 2 + pr * 2) * 1.05), install: [100, 180], fit: "fits", reason: f.reason, source: "Retailer price", buy: `${w.brand} ${w.model} ${v!.make} ${v!.model} ${v!.gen}`, partId: w.id });
      const tf = t.base + t.pricePerInch * fm.front.dia, tr = t.base + t.pricePerInch * (fm.rear?.dia ?? fm.front.dia);
      L.push({ cat: "tires", name: `${t.brand} ${t.model}`, detail: `${fm.front.tire}${fm.rear ? ` / ${fm.rear.tire}` : ""} · sizes for this set`, qty: 4, low: tf * 2 + tr * 2, high: Math.round((tf * 2 + tr * 2) * 1.12), install: [0, 0], fit: "fits", reason: "Tyre sizes the brand lists for this set", source: "Est. retail", buy: `${t.brand} ${t.model} ${fm.front.tire}`, partId: t.id });
    } else {
    L.push({ cat: "wheels", name: `${w.brand} ${w.model}`, detail: vr ? `${vr.dia}x${vr.width} ET${vr.offset} · ${vr.bolt} · ${fin}` : `${c.wheel.dia} in`, qty: 4, low: p * 4, high: Math.round(p * 4 * 1.08), install: [100, 180], fit: f.status, reason: f.reason, source: "Est. retail", buy: `${w.brand} ${w.model} ${c.wheel.dia}`, partId: w.id });
    const rec = recommendTire(v, c.wheel.dia, vr?.width ?? 9);
    const tp = t.base + t.pricePerInch * c.wheel.dia;
    if (c.partMeta?.["pick:wheels"] && v?.oeRear) {
      const tf = t.base + t.pricePerInch * v.oe.dia, tr = t.base + t.pricePerInch * v.oeRear.dia;
      L.push({ cat: "tires", name: `${t.brand} ${t.model}`, detail: `${v.oe.tire} / ${v.oeRear.tire} · factory sizes`, qty: 4, low: tf * 2 + tr * 2, high: Math.round((tf * 2 + tr * 2) * 1.12), install: [0, 0], fit: "fits", reason: "Wheel set is made in the factory sizes", source: "Est. retail", buy: `${t.brand} ${t.model} ${v.oe.tire}`, partId: t.id });
    } else
    L.push({ cat: "tires", name: `${t.brand} ${t.model}`, detail: `${rec.size} · ${rec.diffPct >= 0 ? "+" : ""}${rec.diffPct}% vs factory`, qty: 4, low: tp * 4, high: Math.round(tp * 4 * 1.12), install: [0, 0], fit: v ? "fits" : "nodata", reason: `Sized to your wheel · overall diameter ${rec.diffPct >= 0 ? "+" : ""}${rec.diffPct}%`, source: "Est. retail", buy: `${t.brand} ${t.model} ${rec.size}`, partId: t.id });
    }
    L.push({ cat: "wheels", name: "Lug nuts / bolts (conical seat)", detail: "Aftermarket wheels usually need 60° seat hardware", qty: 1, low: 70, high: 110, install: [0, 0], fit: v ? "fits" : "nodata", reason: "Shop matches thread size to your hubs", source: "Est. retail", buy: "conical seat lug nuts kit" });
    if (vr && v && vr.cb - v.centerBore > 0.2) L.push({ cat: "wheels", name: "Hub-centric rings", detail: `${vr.cb} → ${v.centerBore} mm`, qty: 4, low: 20, high: 35, install: [0, 0], fit: "fits", reason: "Matches center bore", source: "Est. retail", buy: `hub centric rings ${vr.cb} ${v.centerBore}` });
    L.push({ cat: "wheels", name: "TPMS transfer & relearn", detail: "Move factory sensors to new wheels", qty: 1, low: 40, high: 100, install: [0, 0], fit: v ? "fits" : "nodata", reason: "Service", source: "Shop average" });
  } else if (c.tire) {
    const t = tireById(c.tire)!;
    const dia = v?.oe.dia ?? 18;
    const tp = t.base + t.pricePerInch * dia;
    L.push({ cat: "tires", name: `${t.brand} ${t.model}`, detail: `${v?.oe.tire ?? `${dia} in`} (factory size)`, qty: 4, low: tp * 4, high: Math.round(tp * 4 * 1.12), install: [100, 180], fit: v ? "fits" : "nodata", reason: "Factory size", source: "Est. retail", buy: `${t.brand} ${t.model} ${v?.oe.tire ?? ""}`, partId: t.id });
  }
  const a = c.aero;
  const aeroOn: string[] = [...(a.lip ? ["lip"] : []), ...(a.skirts ? ["skirts"] : []), ...(a.diffuser ? ["diffuser"] : []), ...(a.wing !== "none" ? [a.wing] : []), ...(a.trim === "carbon" ? ["trim-carbon"] : a.trim === "black" ? ["trim-black"] : [])];
  const slotOf = (id: string): AeroSlot | null => (id === "lip" || id === "skirts" || id === "diffuser" ? id : ["trunklip", "ducktail", "gtwing", "swan"].includes(id) ? "wing" : null);
  for (const id of aeroOn) {
    const slot = slotOf(id);
    const pick = slot ? AERO_PRODUCTS.find((p) => p.id === a.picks?.[slot]) : undefined;
    const meta = slot && a.picks?.[slot] ? c.partMeta?.[a.picks[slot]!] : undefined;
    if (!pick && meta) {
      const lo = meta.low ?? 600, hi = meta.high ?? meta.low ?? 1500;
      L.push({ cat: "aero", name: `${meta.brand} ${meta.name}`, detail: "From the OFFSET parts library", qty: 1, low: lo, high: hi, install: [150, 400], fit: meta.fit === "fits" ? "fits" : genericConfirm, reason: meta.fit === "fits" ? `Listed for your ${v ? `${v.make} ${v.model}` : "car"}` : v ? `Ordered as the ${carName} version` : "Add your car", source: "Retailer price", buy: `${meta.brand} ${meta.name}` });
      continue;
    }
    if (pick) {
      L.push({ cat: "aero", name: `${pick.brand} ${pick.name}`, detail: pick.note ?? `${pick.finish} finish`, qty: 1, low: pick.price[0], high: pick.price[1], install: pick.install, fit: genericConfirm, reason: v ? `Ordered as the ${carName} version` : "Add your car", source: "Est. range", buy: `${pick.brand} ${v ? `${v.make} ${v.model} ` : ""}${pick.name}` });
      continue;
    }
    const o0 = AERO.find((x) => x.id === id)!;
    // a "ducktail" on an SUV / hatch / wagon is a roof spoiler
    const o = id === "ducktail" && v && ["suv", "hatch", "wagon", "truck"].includes(v.body) ? { ...o0, name: "Carbon roof spoiler", note: "Bonds to the tailgate's top edge" } : o0;
    L.push({ cat: "aero", name: o.name, detail: o.note ?? "", qty: 1, low: o.price[0], high: o.price[1], install: o.install, fit: genericConfirm, reason: v ? `Priced as the ${carName}-specific part` : "Add your car", source: "Est. range", buy: `${v ? `${v.make} ${v.model} ${v.gen} ` : ""}${o.name}` });
  }
  if (c.paint.color !== "stock") {
    const m = PAINT_METHODS.find((x) => x.id === c.paint.method)!;
    const pf = PAINT_FINISHES.find((x) => x.id === c.paint.finish)!;
    L.push({ cat: "paint", name: m.name, detail: `${paintName(c)} · ${pf.name}`, qty: 1, low: m.price[0], high: m.price[1], install: m.install, fit: v ? "fits" : "nodata", reason: m.note ?? "", source: "Shop average" });
  }
  const h = HEIGHTS.find((x) => x.id === c.height)!;
  if (h.id !== "stock") {
    L.push({ cat: "height", name: h.name, detail: h.note ?? "", qty: 1, low: h.price[0], high: h.price[1], install: h.install, fit: genericConfirm, reason: v ? `Priced as the ${carName} kit` : "Vehicle-specific kit", source: "Est. range", buy: `${v ? `${v.make} ${v.model} ` : ""}${h.name.split(" (")[0]}` });
  }
  if (c.brakes.bbk) {
    const b = BRAKES.find((x) => x.id === "bbk")!;
    const dia = c.wheel?.dia ?? v?.oe.dia ?? 18;
    const ok = dia >= (b.minDia ?? 0);
    L.push({ cat: "brakes", name: b.name, detail: `Wheels: ${dia} in`, qty: 1, low: b.price[0], high: b.price[1], install: b.install, fit: ok ? genericConfirm : "nofit", reason: ok ? `Kit sized for the ${carName} and your ${dia}" wheels` : `Needs ≥ ${b.minDia} in wheels`, source: "Est. range", buy: `${v ? `${v.make} ${v.model} ` : ""}big brake kit` });
  } else if (c.brakes.caliper !== "stock") {
    const b = BRAKES.find((x) => x.id === "paint")!;
    L.push({ cat: "brakes", name: b.name, detail: CALIPERS.find((x) => x.id === c.brakes.caliper)!.name, qty: 1, low: b.price[0], high: b.price[1], install: b.install, fit: v ? "fits" : "nodata", reason: "Cosmetic", source: "Shop average" });
  }
  const tn = TINTS.find((x) => x.id === c.tint)!;
  if (tn.id !== "none") L.push({ cat: "tint", name: tn.name, detail: "Side + rear glass", qty: 1, low: tn.price[0], high: tn.price[1], install: tn.install, fit: v ? "fits" : "nodata", reason: tn.vlt! < 70 ? "Cut for your glass · legal note: many states (incl. CA, NY) require ≥ 70% on the front side windows — check yours" : "Cut for your glass · meets the strictest front-side rules (70% VLT)", source: "Shop average" });
  if (c.exhaust.system !== "stock") {
    const e = EXHAUSTS.find((x) => x.id === c.exhaust.system)!;
    L.push({ cat: "exhaust", name: e.name, detail: `${EXHAUST_TIPS.find((x) => x.id === c.exhaust.tips)?.name ?? "Factory tips"} · ${e.note}`, qty: 1, low: e.price[0], high: e.price[1], install: e.install, fit: genericConfirm, reason: v ? `Priced as the ${carName} system` : "Add your car", source: "Est. range", buy: `${v ? `${v.make} ${v.model} ` : ""}${e.name}` });
  }
  if (c.lighting.glow) L.push({ cat: "lighting", name: "LED underglow kit", detail: "App-controlled RGB, 4 strips", qty: 1, low: 120, high: 450, install: [150, 400], fit: v ? "fits" : "nodata", reason: "Universal kit · legal note: colours and use while driving vary by state", source: "Est. range", buy: "underglow LED kit" });
  const productMods = new Set(Object.values(c.partMeta ?? {}).map((m) => m.mod).filter(Boolean));
  for (const id of c.power ?? []) {
    if (productMods.has(id)) continue; // an exact product covers it (its own line below)
    const m = POWER_MODS.find((x) => x.id === id);
    if (m) L.push({ cat: "engine", name: m.name, detail: `${m.what} · install ${m.hours}`, qty: 1, low: m.price[0], high: m.price[1], install: m.install, fit: genericConfirm, reason: m.needs === "tune" && !(c.power ?? []).includes("tune") ? "Needs an ECU tune to run properly — add one" : m.note, source: "Est. range", buy: `${v ? `${v.make} ${v.model} ` : ""}${m.name}` });
  }
  for (const id of c.carbon ?? []) {
    const m = CARBON_PARTS.find((x) => x.id === id);
    if (m) L.push({ cat: "aero", name: m.name, detail: `Weight ${m.weight}`, qty: 1, low: m.price[0], high: m.price[1], install: m.install, fit: genericConfirm, reason: m.note, source: "Est. range", buy: `${v ? `${v.make} ${v.model} ` : ""}${m.name}` });
  }
  if (c.lighting.tails !== "stock") {
    const o = LIGHTING.find((x) => x.id === "tails")!;
    L.push({ cat: "lighting", name: o.name, detail: TAILS.find((x) => x.id === c.lighting.tails)?.name ?? "", qty: 1, low: o.price[0], high: o.price[1], install: o.install, fit: genericConfirm, reason: v ? `${carName} lamps · legal note: check state rules for tinted lamps` : "Add your car", source: "Est. range", buy: `${v ? `${v.make} ${v.model} ` : ""}smoked tail lights` });
  }
  if (c.lighting.heads !== "stock") {
    const o = LIGHTING.find((x) => x.id === "heads")!;
    L.push({ cat: "lighting", name: o.name, detail: c.lighting.heads === "yellow" ? "Yellow lamp film" : "Light smoke", qty: 1, low: o.price[0], high: o.price[1], install: o.install, fit: genericConfirm, reason: "Cut for your lamps · legal note: reduces light output", source: "Shop average" });
  }
  if (c.interior.leather !== "stock") {
    const o = INTERIOR[0];
    L.push({ cat: "interior", name: o.name, detail: LEATHERS.find((x) => x.id === c.interior.leather)?.name ?? "", qty: 1, low: o.price[0], high: o.price[1], install: o.install, fit: v ? "fits" : "nodata", reason: "Upholstery shop work", source: "Shop average" });
  }
  // the exact product the user picked from the parts library replaces the generic line for that category,
  // and library parts with no 3D effect (intake, tune, seats, film…) are added as their own lines
  for (const [key, m] of Object.entries(c.partMeta ?? {})) {
    if (key.startsWith("pick:")) {
      const cat = key.slice(5) as Category;
      const i = L.findIndex((l) => l.cat === cat);
      if (i >= 0) L[i] = { ...L[i], name: `${m.brand} ${m.name}`, low: m.low ?? L[i].low, high: m.high ?? m.low ?? L[i].high, source: m.low ? "Retailer price" : L[i].source, buy: `${m.brand} ${m.name}`, ...(m.fit === "fits" ? { fit: "fits" as FitStatus, reason: `Listed for your ${v ? `${v.make} ${v.model}` : "car"}` } : {}) };
    } else if (key.startsWith("extra:")) {
      const [, cat] = key.split(":");
      L.push({ cat: cat as Category, name: `${m.brand} ${m.name}`, detail: "From the OFFSET parts library", qty: 1, low: m.low ?? 0, high: m.high ?? m.low ?? 0, install: [100, 400], fit: m.fit === "fits" ? "fits" : genericConfirm, reason: m.fit === "fits" ? `Listed for your ${v ? `${v.make} ${v.model}` : "car"}` : v ? `Ordered as the ${carName} version` : "Add your car", source: m.low ? "Retailer price" : "See retailer", buy: `${m.brand} ${m.name}` });
    }
  }
  return L;
}

export const ALIGNMENT: [number, number] = [120, 220];

export function totals(lines: Line[]) {
  const parts = lines.reduce((s, l) => [s[0] + l.low, s[1] + l.high], [0, 0]);
  const labor = lines.reduce((s, l) => [s[0] + l.install[0], s[1] + l.install[1]], [0, 0]);
  const needsAlign = lines.some((l) => l.cat === "wheels" || l.cat === "height");
  const align = needsAlign ? ALIGNMENT : [0, 0];
  return { parts, labor, align, low: parts[0] + labor[0] + align[0], high: parts[1] + labor[1] + align[1] };
}

export function fitSummary(lines: Line[]) {
  const c = { fits: 0, confirm: 0, nofit: 0, nodata: 0 } as Record<FitStatus, number>;
  lines.forEach((l) => c[l.fit]++);
  const worst: FitStatus = c.nofit ? "nofit" : c.confirm ? "confirm" : c.nodata ? "nodata" : "fits";
  return { counts: c, worst };
}

export const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
export const META = { currency: "USD", region: "US", date: DATA_DATE };

/* share-able state */
export function encodeConfig(c: BuildConfig) {
  return typeof window === "undefined" ? "" : btoa(JSON.stringify(c)).replace(/=+$/, "");
}
export function decodeConfig(s?: string | null): BuildConfig | null {
  if (!s) return null;
  try {
    const p = JSON.parse(atob(s));
    return { ...STOCK, ...p, exhaust: { ...STOCK.exhaust, ...(p.exhaust ?? {}) }, lighting: { ...STOCK.lighting, ...(p.lighting ?? {}) }, interior: { ...STOCK.interior, ...(p.interior ?? {}) } };
  } catch {
    return null;
  }
}

export const allWheels = () => WHEELS;

/* Labour estimates for parts added from the web (per category, USD). */
export const LABOR: Record<string, [number, number]> = { wheels: [100, 180], tires: [100, 180], aero: [150, 400], paint: [0, 0], height: [400, 900], exhaust: [150, 350], lighting: [0, 150], interior: [0, 0], brakes: [400, 800], tint: [0, 0] };
