/* Per-product aero geometry.
   Every aero part we list gets its own shape parameters, so a Maxton trunk lip, an APR GTC-300 and a
   Voltex swan-neck look different on the 3D car and in their thumbnails. Parameters come from the
   part's `render.spec` (hand-entered from the product photos) and otherwise from its name, with a
   stable per-product variation so two "carbon lips" from different brands are never identical. */

export type WingKind = "lip" | "ducktail" | "highdeck" | "gt" | "swan";
export type WingSpec = {
  kind: WingKind;
  span: number; // fraction of the deck width
  chord: number; // m
  height: number; // m above the deck (uprights)
  aoa: number; // rad
  elements: 1 | 2;
  plate: "none" | "small" | "tall" | "shark";
  gurney: boolean;
  kick: number; // ducktail / lip upturn, m
  centre: boolean; // centre support (e.g. high-deck spoilers with a middle stand)
};
export type LipSpec = { kind: "blade" | "splitter" | "3piece"; depth: number; thick: number; canards: 0 | 1 | 2; fins: boolean; rods: boolean; wrap: number };
export type SkirtSpec = { kind: "blade" | "extension" | "winglet"; depth: number; drop: number; winglet: "none" | "rear" | "both" };
export type DiffSpec = { fins: number; finH: number; depth: number; light: boolean; ramp: number; wide: number };
export type AeroSpecs = { wing?: WingSpec; lip?: LipSpec; skirts?: SkirtSpec; diffuser?: DiffSpec };
type Slot = keyof AeroSpecs;

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** deterministic 0..1 values for one product */
const rng = (seed: string) => {
  let x = hash(seed) || 1;
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function wingKindOf(name: string, hint?: string): WingKind {
  const n = name.toLowerCase();
  if (hint === "swan" || /swan/.test(n)) return "swan";
  if (/ducktail|duck tail|duckbill/.test(n) || hint === "ducktail") return "ducktail";
  if (/gt wing|gt-|gtc|chassis[- ]mount|adjustable wing|time attack|\bwing\b.*(adjust|dual|double|2-element)|high wing|gt7|type 7/.test(n) || hint === "gtwing") return /swan|voltex/.test(n) ? "swan" : "gt";
  if (/high|raised|z06 conversion|z07|zr1|stand|pedestal/.test(n)) return "highdeck";
  if (/lip|trunk|deck ?lid|decklid|boot|tail ?gate|roof/.test(n) || hint === "trunklip") return "lip";
  return hint === "gtwing" ? "gt" : "lip";
}

export function specFor<S extends Slot>(slot: S, name: string, brand = "", hint?: string, override?: Partial<NonNullable<AeroSpecs[S]>>): NonNullable<AeroSpecs[S]> {
  const n = `${brand} ${name}`.toLowerCase();
  const r = rng(`${brand}|${name}|${slot}`);
  let s: NonNullable<AeroSpecs[Slot]>;
  if (slot === "wing") {
    const kind = wingKindOf(n, hint);
    const dual = /dual|double|2-element|two-element|multi-element/.test(n);
    const w: WingSpec = {
      kind,
      span: kind === "lip" ? lerp(0.78, 0.92, r()) : kind === "ducktail" ? lerp(0.8, 0.94, r()) : kind === "highdeck" ? lerp(0.86, 0.98, r()) : lerp(0.92, 1.04, r()),
      chord: kind === "lip" ? lerp(0.05, 0.085, r()) : kind === "ducktail" ? lerp(0.15, 0.22, r()) : kind === "highdeck" ? lerp(0.15, 0.21, r()) : lerp(0.25, 0.34, r()),
      height: kind === "lip" || kind === "ducktail" ? 0 : kind === "highdeck" ? lerp(0.07, 0.12, r()) : kind === "gt" ? lerp(0.19, 0.3, r()) : lerp(0.27, 0.36, r()),
      aoa: kind === "gt" || kind === "swan" ? lerp(0.06, 0.2, r()) : lerp(0.02, 0.08, r()),
      elements: dual || ((kind === "gt" || kind === "swan") && r() > 0.72) ? 2 : 1,
      plate: kind === "lip" || kind === "ducktail" ? "none" : kind === "highdeck" ? (r() > 0.5 ? "small" : "none") : /voltex|shark|apr|gtc/.test(n) ? (r() > 0.5 ? "shark" : "tall") : (["small", "tall", "shark"] as const)[Math.floor(r() * 3)],
      gurney: kind !== "lip" && r() > 0.45,
      kick: kind === "lip" ? lerp(0.012, 0.03, r()) : kind === "ducktail" ? lerp(0.035, 0.075, r()) : 0,
      centre: kind === "highdeck" && /z06|z07|zr1|three|3-post|center/.test(n),
    };
    s = w;
  } else if (slot === "lip") {
    const canards = /canard|dive plane/.test(n) ? 2 : r() > 0.82 ? 1 : 0;
    const kind: LipSpec["kind"] = /3[- ]?piece|three[- ]piece|v\.?2|v2|v3|cup/.test(n) ? "3piece" : /splitter|air dam|track|z07|aero package|wing/.test(n) ? "splitter" : "blade";
    s = {
      kind,
      depth: kind === "splitter" ? lerp(0.1, 0.17, r()) : kind === "3piece" ? lerp(0.06, 0.1, r()) : lerp(0.035, 0.065, r()),
      thick: kind === "splitter" ? lerp(0.012, 0.018, r()) : lerp(0.008, 0.014, r()),
      canards: canards as 0 | 1 | 2,
      fins: /fin|winglet|flick|rally|endplate|end plate/.test(n) || (kind === "splitter" && r() > 0.55),
      rods: kind === "splitter" && (/rod|track|apr|verus|z07/.test(n) || r() > 0.5),
      wrap: lerp(0.15, 0.32, r()),
    } satisfies LipSpec;
  } else if (slot === "skirts") {
    const kind: SkirtSpec["kind"] = /extension|rocker|sill/.test(n) ? "extension" : /winglet|flap|splitter|diffuser|blade/.test(n) ? "winglet" : r() > 0.5 ? "blade" : "extension";
    s = {
      kind,
      depth: kind === "extension" ? lerp(0.035, 0.06, r()) : lerp(0.05, 0.09, r()),
      drop: kind === "extension" ? lerp(0.04, 0.07, r()) : lerp(0.02, 0.045, r()),
      winglet: kind === "winglet" ? (r() > 0.5 ? "both" : "rear") : "none",
    } satisfies SkirtSpec;
  } else {
    const light = /led|f1|brake light|light/.test(n) || r() > 0.7;
    s = {
      fins: /valance/.test(n) ? 0 : Math.round(lerp(1, 3, r())) * 2 + 1,
      finH: lerp(0.06, 0.14, r()),
      depth: lerp(0.22, 0.4, r()),
      light,
      ramp: lerp(0.08, 0.22, r()),
      wide: lerp(0.78, 1, r()),
    } satisfies DiffSpec;
  }
  return { ...(s as object), ...(override ?? {}) } as NonNullable<AeroSpecs[S]>;
}

/** Legacy WingStyle used by the build config (cost, effect lines) for a spec */
export const wingStyleOf = (k: WingKind) => (k === "lip" ? "trunklip" : k === "ducktail" ? "ducktail" : k === "swan" ? "swan" : k === "gt" ? "gtwing" : "ducktail") as "trunklip" | "ducktail" | "gtwing" | "swan";

export type AeroFinishKind = "carbon" | "gloss" | "matte" | "paint";
/** what the part is made of / finished in, from its name */
export function finishOf(name: string, fallback?: AeroFinishKind): AeroFinishKind | undefined {
  const n = name.toLowerCase();
  if (/primed|paint(ed)?|colou?r[- ]match|body[- ]colou?r|oem|factory/.test(n)) return "paint";
  if (/matte|satin|aluminium|aluminum|abs|polyurethane|\bpu\b|frp|fiberglass|textured/.test(n)) return /carbon/.test(n) ? "carbon" : "matte";
  if (/gloss black|piano|black gloss|gloss/.test(n) && !/carbon/.test(n)) return "gloss";
  if (/carbon|cf\b|dry carbon|forged/.test(n)) return "carbon";
  return fallback;
}

type MetaLike = { brand?: string; name?: string; render?: { spec?: Record<string, unknown>; wing?: string } | null } | undefined;
type BuiltIn = { id: string; brand: string; name: string; wing?: string; finish?: string };
type AeroCfg = { lip: boolean; skirts: boolean; diffuser: boolean; wing: string; picks?: Partial<Record<Slot, string>> };
/** specs for whatever is fitted, from the picked product's name / stored render spec */
export function specsFromConfig(aero: AeroCfg, partMeta: Record<string, MetaLike> | undefined, builtIns: BuiltIn[]): { specs: AeroSpecs; finish?: AeroFinishKind; finishes: Partial<Record<Slot, AeroFinishKind>> } {
  const finishes: Partial<Record<Slot, AeroFinishKind>> = {};
  const specs: AeroSpecs = {};
  let finish: AeroFinishKind | undefined;
  for (const slot of ["wing", "lip", "skirts", "diffuser"] as Slot[]) {
    const on = slot === "wing" ? aero.wing !== "none" : (aero as Record<string, unknown>)[slot];
    if (!on) continue;
    const id = aero.picks?.[slot];
    const m = id ? partMeta?.[id] : undefined;
    const b = id ? builtIns.find((x) => x.id === id) : undefined;
    const name = m?.name ?? b?.name ?? (slot === "wing" ? aero.wing : slot);
    const brand = m?.brand ?? b?.brand ?? "";
    const hint = slot === "wing" ? (m?.render?.wing ?? b?.wing ?? aero.wing) : undefined;
    (specs as Record<string, unknown>)[slot] = specFor(slot, name, brand, hint, m?.render?.spec as never);
    const fk = finishOf(name, b?.finish as AeroFinishKind | undefined);
    if (fk) finishes[slot] = fk;
    finish ??= fk;
  }
  return { specs, finish, finishes };
}
