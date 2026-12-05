import { AERO_PRODUCTS, CALIPERS, EXHAUSTS, EXHAUST_TIPS, HEIGHTS, TAILS, TINTS, WHEELS } from "./catalog";
import { BuildConfig, STOCK } from "./build";

export type ApplyResult = {
  wheel?: { id: string; dia: number; finish: string } | null;
  paint?: { hex: string; name: string; finish: BuildConfig["paint"]["finish"] } | null;
  aero?: { lip?: string | null; skirts?: string | null; diffuser?: string | null; wing?: string | null };
  /** generic fitted aero (shaped to the user's car) when the build's exact kit isn't in the library */
  aeroOn?: { lip?: boolean; skirts?: boolean; diffuser?: boolean; wing?: BuildConfig["aero"]["wing"] };
  height?: string | null; tint?: string | null; exhaust?: string | null; tips?: string | null; caliper?: string | null; tails?: string | null;
  matched?: { part: string; as: string }[];
  unmatched?: string[];
};

/** Merge an AI mapping onto a config, ignoring any id not in the catalog. */
export function applyMapping(base: BuildConfig, m: ApplyResult, fresh = true): BuildConfig {
  const c: BuildConfig = structuredClone(fresh ? STOCK : base);
  const w = m.wheel && WHEELS.find((x) => x.id === m.wheel!.id);
  if (w) {
    const dia = w.sizes.includes(m.wheel!.dia) ? m.wheel!.dia : w.sizes.reduce((a, b) => (Math.abs(b - m.wheel!.dia) < Math.abs(a - m.wheel!.dia) ? b : a));
    c.wheel = { id: w.id, dia, finish: w.finishes.some((f) => f.id === m.wheel!.finish) ? m.wheel!.finish : w.finishes[0].id };
    c.tire = c.tire ?? "michelin-ps4s";
  }
  if (m.paint && /^#[0-9a-f]{6}$/i.test(m.paint.hex)) c.paint = { color: `hex:${m.paint.hex}|${m.paint.name}`, finish: ["gloss", "metallic", "satin", "matte"].includes(m.paint.finish) ? m.paint.finish : "gloss", method: "wrap" };
  const picks: NonNullable<BuildConfig["aero"]["picks"]> = {};
  for (const slot of ["lip", "skirts", "diffuser", "wing"] as const) {
    const id = m.aero?.[slot];
    const p = id ? AERO_PRODUCTS.find((x) => x.id === id && x.slot === slot) : undefined;
    if (!p) continue;
    picks[slot] = p.id;
    if (slot === "wing") c.aero.wing = p.wing ?? "gtwing";
    else c.aero[slot] = true;
  }
  if (m.aeroOn) {
    for (const slot of ["lip", "skirts", "diffuser"] as const) if (m.aeroOn[slot] && !picks[slot]) c.aero[slot] = true;
    if (m.aeroOn.wing && m.aeroOn.wing !== "none" && !picks.wing) c.aero.wing = m.aeroOn.wing;
    c.aero.trim = "carbon";
  }
  if (Object.keys(picks).length) {
    c.aero.picks = picks;
    c.aero.trim = AERO_PRODUCTS.find((p) => Object.values(picks).includes(p.id))?.finish === "carbon" ? "carbon" : c.aero.trim;
  }
  if (m.height && HEIGHTS.some((h) => h.id === m.height)) c.height = m.height;
  if (m.tint && TINTS.some((t) => t.id === m.tint)) c.tint = m.tint;
  if (m.exhaust && EXHAUSTS.some((e) => e.id === m.exhaust)) c.exhaust.system = m.exhaust as BuildConfig["exhaust"]["system"];
  if (m.tips && EXHAUST_TIPS.some((e) => e.id === m.tips)) c.exhaust.tips = m.tips;
  if (m.caliper && CALIPERS.some((e) => e.id === m.caliper)) c.brakes.caliper = m.caliper;
  if (m.tails && TAILS.some((e) => e.id === m.tails)) c.lighting.tails = m.tails;
  return c;
}
