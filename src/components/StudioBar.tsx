"use client";
/* Studio parts bar — OEM-configurator layout: one row of 15 categories, a horizontal strip of real products
   for the active category (filtered to parts that fit this exact car), and a detail sheet for the picked part. */
import { AnimatePresence, motion } from "framer-motion";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Play, Sparkles, X } from "lucide-react";
import { AERO_PRODUCTS, TIRES, WHEELS, aeroFor, makePaints, PAINTS, TINTS, CALIPERS, EXHAUSTS, type Category } from "@/lib/catalog";
import { BuildConfig, FIT_COLOR, STOCK, usd, wheelFit } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { CARBON_PARTS, POWER_MODS, engineFor } from "@/lib/power";
import { WheelThumb } from "@/components/RimIcon";
import { specFor, wingStyleOf, type AeroSpecs, type DiffSpec, type LipSpec, type SkirtSpec, type WingSpec } from "@/lib/aeroSpec";
import type { CamPreset } from "@/components/three/cams";

export type Tab = { id: string; label: string; group: string; cam: CamPreset; kind: "wheels" | "lib" | "aero" | "carbon" | "paint" | "fine"; cat: Category; slot?: "lip" | "skirts" | "diffuser" | "wing" };
export const TABS: Tab[] = [
  { id: "wheels", label: "Wheels", group: "Wheels & chassis", cam: "wheel", kind: "wheels", cat: "wheels" },
  { id: "tires", label: "Tyres", group: "Wheels & chassis", cam: "wheel", kind: "fine", cat: "tires" },
  { id: "height", label: "Suspension", group: "Wheels & chassis", cam: "side", kind: "lib", cat: "height" },
  { id: "brakes", label: "Brakes", group: "Wheels & chassis", cam: "wheel", kind: "lib", cat: "brakes" },
  { id: "lip", label: "Front lip", group: "Body kit", cam: "front", kind: "aero", cat: "aero", slot: "lip" },
  { id: "skirts", label: "Side skirts", group: "Body kit", cam: "side", kind: "aero", cat: "aero", slot: "skirts" },
  { id: "diffuser", label: "Diffuser", group: "Body kit", cam: "rear", kind: "aero", cat: "aero", slot: "diffuser" },
  { id: "wing", label: "Wing", group: "Body kit", cam: "rear", kind: "aero", cat: "aero", slot: "wing" },
  { id: "carbon", label: "Carbon panels", group: "Body kit", cam: "gt", kind: "carbon", cat: "aero" },
  { id: "exhaust", label: "Exhaust", group: "Performance", cam: "exhaust", kind: "lib", cat: "exhaust" },
  { id: "engine", label: "Engine & tune", group: "Performance", cam: "gt", kind: "lib", cat: "engine" },
  { id: "paint", label: "Paint & wrap", group: "Look", cam: "gt", kind: "paint", cat: "paint" },
  { id: "lighting", label: "Lighting", group: "Look", cam: "rear", kind: "lib", cat: "lighting" },
  { id: "tint", label: "Tint & PPF", group: "Look", cam: "front", kind: "lib", cat: "tint" },
  { id: "interior", label: "Interior", group: "Look", cam: "top", kind: "lib", cat: "interior" },
];

type Part = { id: string; brand: string; name: string; price_from: number | null; price_to: number | null; image: string | null; url: string | null; fit?: "fits" | "check" | "no"; fit_note?: string | null; universal?: boolean; sub?: string | null; render?: { slot?: string; wing?: string; carbon?: string; spec?: Record<string, unknown> } | null; effect?: { hp?: number; tq?: number; db?: number; kg?: number; video?: string; videos?: string[]; note?: string } | null; specs?: Record<string, unknown> | null };
export type Item = {
  id: string; brand: string; name: string; image?: string | null; visual?: React.ReactNode; low?: number | null; high?: number | null;
  fit: "fits" | "check" | "no" | "universal"; fitNote?: string | null; effect?: string | null; url?: string | null; drawn: boolean;
  videos?: string[]; specs?: Record<string, unknown> | null; gain?: Part["effect"];
  on: (c: BuildConfig) => boolean; apply: (c: BuildConfig) => BuildConfig; remove: (c: BuildConfig) => BuildConfig;
};

/** Line drawing of this exact product's shape (same parameters as the 3D part). */
export function AeroShape({ slot, spec }: { slot: string; spec: AeroSpecs[keyof AeroSpecs] }) {
  const ink = "#16161a";
  let body: React.ReactNode = null;
  if (slot === "wing") {
    const w = spec as WingSpec;
    if (w.kind === "lip" || w.kind === "ducktail") {
      // side profile on a trunk deck
      const c = w.chord * 320, k = w.kick * 420;
      body = <g><path d="M4 40 Q 40 34 60 36 L 96 38" stroke="#bdbdc4" strokeWidth="1.5" fill="none" /><path d={`M${60 - c / 2} 36 Q ${60} ${35 - k * 0.3} ${60 + c / 2} ${34 - k} L ${60 + c / 2 + 1.5} ${36 - k + 3} Q ${60} 39 ${60 - c / 2} 38.5 Z`} fill={ink} /><text x="6" y="14" fontSize="6" fill="#8a8a92">{w.kind === "lip" ? "LIP SPOILER" : "DUCKTAIL"} · {Math.round(w.chord * 1000)} mm</text></g>;
    } else {
      const half = 44 * Math.min(1, w.span), y = 38 - w.height * 70, sx = half * (w.kind === "highdeck" ? 0.68 : 0.54);
      const ph = w.plate === "tall" ? 14 : w.plate === "shark" ? 17 : w.plate === "small" ? 7 : 0;
      body = (
        <g>
          <line x1="4" y1="40" x2="96" y2="40" stroke="#bdbdc4" strokeWidth="1.5" />
          {[sx, -sx, ...(w.centre ? [0] : [])].map((x) => w.kind === "swan"
            ? <path key={x} d={`M${50 + x - 2} 40 Q ${50 + x - 3} ${(40 + y) / 2} ${50 + x} ${y - 3}`} stroke={ink} strokeWidth="2.4" fill="none" />
            : <path key={x} d={`M${50 + x - 3} 40 L ${50 + x + 3} 40 L ${50 + x + 1.2} ${y} L ${50 + x - 1.2} ${y} Z`} fill={ink} />)}
          <rect x={50 - half} y={y - 2.5 - w.chord * 6} width={half * 2} height={2.8 + w.chord * 6} rx="1.2" fill={ink} transform={`skewX(${-w.aoa * 25})`} style={{ transformOrigin: "50px 30px" }} />
          {w.elements === 2 && <rect x={50 - half * 0.985} y={y - 6.5 - w.chord * 6} width={half * 1.97} height="1.8" rx="0.9" fill={ink} />}
          {ph > 0 && [1, -1].map((sd) => w.plate === "shark"
            ? <path key={sd} d={`M${50 + sd * half} ${y + 4} L ${50 + sd * half} ${y - ph} L ${50 + sd * (half + 1.6)} ${y - ph + 3} L ${50 + sd * (half + 1.6)} ${y + 5} Z`} fill={ink} />
            : <rect key={sd} x={sd > 0 ? 50 + half - 0.2 : 50 - half - 1.4} y={y - ph * 0.6} width="1.6" height={ph} fill={ink} />)}
          {w.gurney && <rect x={50 - half} y={y - 4.6 - w.chord * 6} width={half * 2} height="0.8" fill={ink} />}
        </g>
      );
    }
  } else if (slot === "lip") {
    // top view of the bumper with the lip outline
    const l = spec as LipSpec;
    const d = l.depth * 90, wrap = l.wrap * 30;
    const piece = (x0: number, x1: number) => {
      const pts: string[] = [];
      for (let i = 0; i <= 12; i++) { const x = x0 + ((x1 - x0) * i) / 12; const t = (x - 50) / 44; pts.push(`${x},${22 + wrap * t ** 4}`); }
      for (let i = 12; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / 12; const t = (x - 50) / 44; const out = l.kind === "splitter" ? d * (1 - 0.35 * t * t) : d; pts.push(`${x},${22 + wrap * t ** 4 + out + 2}`); }
      return <polygon key={x0} points={pts.join(" ")} fill={ink} />;
    };
    body = (
      <g>
        <path d={`M6 ${22 + wrap} Q 50 ${22 - 8} 94 ${22 + wrap}`} stroke="#bdbdc4" strokeWidth="1.5" fill="none" />
        {l.kind === "3piece" ? [piece(6, 34), piece(35.5, 64.5), piece(66, 94)] : piece(6, 94)}
        {l.canards > 0 && [1, -1].map((sd) => Array.from({ length: l.canards }).map((_, i) => <path key={`${sd}${i}`} d={`M${50 + sd * 40} ${10 + i * 4} l ${sd * 7} ${3} l ${-sd * 7} 1 Z`} fill={ink} />))}
        {l.fins && [1, -1].map((sd) => <rect key={sd} x={50 + sd * 41 - 0.8} y={22 + wrap * 0.85} width="1.6" height={d + 3} fill="#55555c" />)}
        {l.rods && [1, -1].map((sd) => <line key={sd} x1={50 + sd * 20} y1={22} x2={50 + sd * 20} y2={22 + d} stroke="#9a9ca3" strokeWidth="0.8" />)}
      </g>
    );
  } else if (slot === "skirts") {
    const k = spec as SkirtSpec;
    const dr = k.drop * 160;
    body = (
      <g>
        <circle cx="14" cy="30" r="9" fill="none" stroke="#bdbdc4" strokeWidth="1.5" /><circle cx="86" cy="30" r="9" fill="none" stroke="#bdbdc4" strokeWidth="1.5" />
        <path d={`M24 30 L 76 30 L 76 ${30 + dr * 0.7} L 24 ${30 + dr} Z`} fill={ink} />
        {k.winglet !== "none" && <path d={`M76 ${30 + dr * 0.5} l 5 0 l 0 ${-6} Z`} fill={ink} />}
        {k.winglet === "both" && <path d={`M24 ${30 + dr * 0.5} l -5 0 l 0 ${-6} Z`} fill={ink} />}
        <text x="6" y="12" fontSize="6" fill="#8a8a92">{k.kind.toUpperCase()} · −{Math.round(k.drop * 1000)} mm</text>
      </g>
    );
  } else {
    const df = spec as DiffSpec;
    const W = 80 * df.wide, x0 = 50 - W / 2, h = df.finH * 120;
    body = (
      <g>
        <path d={`M${x0} 22 L ${x0 + W} 22 L ${x0 + W - 4} 26 L ${x0 + 4} 26 Z`} fill={ink} />
        {Array.from({ length: df.fins }, (_, i) => { const x = df.fins === 1 ? 50 : x0 + 6 + ((W - 12) * i) / (df.fins - 1); return <rect key={i} x={x - 0.8} y={26} width="1.6" height={h} fill={ink} />; })}
        {df.light && <rect x="47" y="27" width="6" height="3" fill="#ff2a2a" />}
        <text x="6" y="12" fontSize="6" fill="#8a8a92">{df.fins ? `${df.fins} STRAKES` : "VALANCE"}{df.light ? " · F1 LIGHT" : ""}</text>
      </g>
    );
  }
  return <svg viewBox="0 0 100 50" className="h-[80%] w-[90%]" aria-hidden>{body}</svg>;
}
export const engineMod = (name: string) => { const n = name.toLowerCase(); return /tune|flash|ecu|calibrat|hp tuners|trifecta/.test(n) ? "tune" : /intake/.test(n) ? "intake" : /header|manifold/.test(n) ? "headers" : /intercooler/.test(n) ? "intercooler" : /downpipe/.test(n) ? "downpipe" : /e85|flex/.test(n) ? "e85" : null; };
const flatSpecs = (x: unknown): Record<string, unknown> | null => {
  const sh = (x as { sheet?: { specs?: { k: string; v: string }[] } } | null)?.sheet?.specs;
  if (sh?.length) return Object.fromEntries(sh.map((r) => [r.k, r.v]));
  if (!x || typeof x !== "object") return null;
  const o = Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([, v]) => ["string", "number"].includes(typeof v)));
  return Object.keys(o).length ? o : null;
};
const meta = (p: Part, mod?: string | null) => ({ brand: p.brand, name: p.name, low: p.price_from, high: p.price_to, url: p.url, image: p.image, gain: p.effect?.hp || p.effect?.tq ? { hp: p.effect.hp, tq: p.effect.tq } : null, mod: mod ?? null, fit: p.fit ?? null, render: p.render?.spec || p.render?.wing ? { spec: p.render.spec as Record<string, unknown> | undefined, wing: p.render.wing as string | undefined } : null });

/** What a product does on the 3D car (null = priced into the build, not drawn). */
export function effectOf(cat: Category, name: string): ((c: BuildConfig) => BuildConfig) | null {
  const n = name.toLowerCase();
  if (cat === "height") return /sway|end link|bar kit/.test(n) ? null : (c) => ({ ...c, height: /air|bag/.test(n) ? "slammed" : /coilover|damper|ddc|v3|v5|clubsport/.test(n) ? "coilovers" : "springs" });
  if (cat === "exhaust") {
    // tip finish from the product name, so two systems never look identical on the car
    const tips = /black|diamond|ceramic/.test(n) ? "black" : /titan|burnt|blue/.test(n) ? "titanium" : /carbon/.test(n) ? "carbon" : /polish|chrome|silver|stainless|npp|s-type/.test(n) ? "polished" : "polished";
    return (c) => ({ ...c, exhaust: { ...c.exhaust, system: /titan/.test(n) ? "titanium" : /axle|slip-on|slip on|muffler/.test(n) ? "axleback" : "catback", tips } });
  }
  if (cat === "brakes") return /big brake|caliper|piston|bbk/.test(n) ? (c) => ({ ...c, brakes: { ...c.brakes, bbk: true, caliper: (n.match(/\b(red|yellow|black|blue|green|silver|gold|orange)\b/)?.[1] ?? (/brembo/.test(n) ? "red" : c.brakes.caliper)) as BuildConfig["brakes"]["caliper"] } }) : null;
  if (cat === "lighting") {
    // every lighting product changes the car: lenses tint, lamps switch on, underglow lights the floor
    if (/underglow|glow kit|rgb.*under|under.*rgb/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, glow: /red/.test(n) ? "#ff2a3a" : /green/.test(n) ? "#2aff7a" : /purple|violet/.test(n) ? "#a03aff" : "#2a7bff" } });
    const tailish = /tail|rear lamp|brake light|third brake|reverse/.test(n);
    const headish = /head ?light|headlamp|projector|halo|demon|drl|daytime|hid|xenon|\bbulbs?\b|fog|led unit|luxx|nova|night breaker|ultinon|ledriving|retrofit/.test(n);
    const lens = /blackout|black ?out|dark/.test(n) ? "dark" : /smoke|tint/.test(n) ? "smoked" : "stock";
    if (tailish) return (c) => ({ ...c, lighting: { ...c.lighting, tails: /clear/.test(n) && lens === "stock" ? "stock" : lens === "stock" && /film/.test(n) ? "smoked" : lens, tailOn: /led|sequential|dynamic|full/.test(n) ? true : c.lighting.tailOn } });
    if (/yellow|selective|amber fog/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, heads: "yellow", on: true } });
    if (/tint film|smoke film/.test(n) && /head/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, heads: "tinted" } });
    if (headish) return (c) => ({ ...c, lighting: { ...c.lighting, heads: /led|hid|xenon|laser|projector|luxx|nova|ultinon|night breaker|ledriving|retrofit/.test(n) ? "led" : c.lighting.heads === "tinted" ? "tinted" : "stock", on: true } });
    // mirror indicators, side markers and other small lamps: show the car with its lights on
    return (c) => ({ ...c, lighting: { ...c.lighting, on: true } });
  }
  if (cat === "tint") { if (/ppf|paint protection|protect|coating/.test(n)) return null; const vlt = Number(n.match(/(\d{1,2})\s*%/)?.[1] ?? 20); const id = [70, 35, 20, 5].reduce((a, b) => (Math.abs(b - vlt) < Math.abs(a - vlt) ? b : a)); return (c) => ({ ...c, tint: String(id) }); }
  return null;
}
const STOCK_FOR = (cat: Category, c: BuildConfig): BuildConfig =>
  cat === "height" ? { ...c, height: "stock" } : cat === "exhaust" ? { ...c, exhaust: { ...c.exhaust, system: "stock", tips: "stock" } } : cat === "brakes" ? { ...c, brakes: { ...c.brakes, bbk: false } } : cat === "lighting" ? { ...c, lighting: { tails: "stock", heads: "stock", on: false, tailOn: false, glow: null } } : cat === "tint" ? { ...c, tint: "none" } : c;

export function effectLine(tab: Tab, name: string, wing?: string): string | null {
  const n = name.toLowerCase();
  if (tab.slot === "lip") return "≈ +15–30 kg front downforce @ 120 mph";
  if (tab.slot === "diffuser") return "≈ +10–25 kg rear downforce";
  if (tab.slot === "skirts") return "Lower side profile · seals airflow";
  if (tab.slot === "wing") return wing === "swan" || wing === "gtwing" ? "≈ +60–120 kg rear downforce @ 120 mph" : wing === "ducktail" ? "≈ +15–35 kg rear downforce" : "≈ +5–15 kg rear downforce";
  const c = tab.cat;
  if (c === "height") return /sway|bar/.test(n) ? "Less body roll" : /air|bag/.test(n) ? "−60–100 mm parked · adjustable" : /coilover|v3|v5/.test(n) ? "−20–40 mm · adjustable damping" : "−25–30 mm drop";
  if (c === "exhaust") return /titan/.test(n) ? "+6–10 dB · −8–14 kg" : /axle|muffler/.test(n) ? "+3–5 dB" : /\+(\d+) hp/.test(n) ? `+${n.match(/\+(\d+) hp/)![1]} hp · +4–8 dB` : "+4–8 dB · +1–3% power";
  if (c === "brakes") return /pad/.test(n) ? "More bite · less fade" : /line/.test(n) ? "Firmer pedal" : "−2–4 m stopping 60–0";
  if (c === "engine") return /tune|stage|ecu|flash/.test(n) ? "+15–30% power (turbo cars)" : /intake/.test(n) ? "+1–3% power · induction sound" : /intercooler/.test(n) ? "Holds power when hot" : /downpipe/.test(n) ? "+5–10% with tune" : null;
  if (c === "lighting") return /tail/.test(n) ? "New rear signature" : /head/.test(n) ? "Brighter, sharper beam" : null;
  if (c === "tint") return /ppf|paint protection|coating/.test(n) ? "Chip & scratch protection" : "Less heat & glare";
  if (c === "interior") return /seat/.test(n) ? "More support · −5–15 kg" : /wheel/.test(n) ? "Smaller, grippier wheel" : null;
  return null;
}

/** Card thumbnails: show the lightest finish so dark wheels don't read as a black disc on the white card. */
function thumbHex(fs: { hex: string }[]) {
  const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const best = [...fs].sort((a, b) => lum(b.hex) - lum(a.hex))[0]?.hex ?? "#8a8d93";
  return lum(best) < 0.32 ? "#6a6d73" : best;
}
const LOGO_IMG = /logo|placeholder|no[-_]?image|favicon|icon|badge|banner|bogo|_W_|\.svg(\?|$)/i;
function useParts(cat: Category | null) {
  const car = useStore((s) => s.car);
  const [state, set] = useState<{ cat: Category | null; items: Part[] | null }>({ cat: null, items: null });
  useEffect(() => {
    if (!cat) return;
    let off = false;
    set({ cat, items: null });
    const p = new URLSearchParams({ cat, limit: "400", all: "1" });
    if (car) { p.set("make", car.make); p.set("model", car.model); p.set("year", String(car.year)); if (car.trim) p.set("trim", car.trim); p.set("vehicle", `${car.make} ${car.model}`); }
    fetch(`/api/parts?${p}`).then((r) => r.json()).then((j) => !off && set({ cat, items: ((j.items ?? []) as Part[]).map((x) => (x.image && LOGO_IMG.test(x.image) ? { ...x, image: null } : x)) })).catch(() => !off && set({ cat, items: [] }));
    return () => { off = true; };
  }, [cat, car?.make, car?.model, car?.year, car?.trim, car]);
  return state.cat === cat ? state.items : null;
}

export function useTabItems(tab: Tab | null): { items: Item[] | null; hidden: number } {
  const car = useStore((s) => s.car);
  const spec = useSpec();
  const parts = useParts(tab ? (tab.kind === "carbon" ? "aero" : tab.kind === "wheels" ? "wheels" : tab.cat) : null);
  return useMemo(() => {
    if (!tab) return { items: null, hidden: 0 };
    const fitOf = (p: Part): Item["fit"] => (p.fit === "no" ? "no" : p.universal ? "universal" : p.fit ?? "check");
    if (tab.kind === "wheels") {
      const list: Item[] = WHEELS.map((w) => {
        const dia = spec ? w.sizes.reduce((a, b) => (Math.abs(b - spec.oe.dia) < Math.abs(a - spec.oe.dia) ? b : a)) : w.sizes[0];
        const f = wheelFit(w, dia, spec, car?.trim);
        return {
          id: w.id, brand: w.brand, name: `${w.model} · ${w.construction}`, drawn: true,
          visual: <WheelThumb id={w.id} design={w.design} color={thumbHex(w.finishes)} size={86} />,
          high: Math.max(...Object.values(w.priceByDia)) * 4,
          fit: f.status === "fits" ? "fits" : f.status === "nofit" ? "no" : "check", fitNote: f.reason, effect: (() => { const fm = spec ? w.fitments?.[spec.id]?.[0] : undefined; return fm ? `${fm.front.dia}/${fm.rear?.dia ?? fm.front.dia}″ staggered set · ${w.finishes.length} finish${w.finishes.length > 1 ? "es" : ""}` : `${w.sizes[0]}–${w.sizes[w.sizes.length - 1]}″ · ${w.finishes.length} finishes`; })(), url: w.url ?? null,
          low: (() => { const fm = spec ? w.fitments?.[spec.id]?.[0] : undefined; return fm ? (fm.front.price ?? 0) * 2 + (fm.rear?.price ?? fm.front.price ?? 0) * 2 : Math.min(...Object.values(w.priceByDia)) * 4; })(),
          ...(spec?.id && w.fitments?.[spec.id] ? { high: undefined } : {}),
          on: (c) => c.wheel?.id === w.id,
          apply: (c) => ({ ...c, wheel: { id: w.id, dia: c.wheel?.id === w.id ? c.wheel.dia : dia, finish: c.wheel?.id === w.id ? c.wheel.finish : w.finishes[0].id }, tire: c.tire ?? "michelin-psas4" }),
          remove: (c) => ({ ...c, wheel: null }),
        };
      });
      // brand wheels we only have photos of: draw the closest spoke design so the car visibly changes
      const nearest = (name: string, brand: string) => {
        const n = `${brand} ${name}`.toLowerCase();
        const exact = WHEELS.find((w) => n.includes(w.model.toLowerCase().split(" ")[0]) && n.includes(w.brand.toLowerCase().split(" ")[0]));
        if (exact) return exact;
        const by = (d: string) => WHEELS.find((w) => w.design === d);
        return (/mesh|\blm\b|ch-r|ci-r|\brs\b|cross|lattice|y-spoke/.test(n) && by("mesh")) || (/te37|6-spoke|six|\b6\b/.test(n) && by("six")) || (/10-spoke|multi|ff04|ff10|sm-10|ten/.test(n) && by("multi10")) || (/split|twin|double/.test(n) && by("split5")) || (/7-spoke|seven|ec-7/.test(n) && by("seven")) || (/5-spoke|five|57/.test(n) && by("y5")) || WHEELS.find((w) => w.brand.toLowerCase() === brand.toLowerCase()) || by("split5") || WHEELS[0];
      };
      const photo: Item[] = (parts ?? []).filter((p) => p.fit !== "no" && !p.universal && p.image && !/front only|rear only/i.test(p.name)).map((p) => {
        const w = nearest(p.name, p.brand);
        const named = Number(p.name.match(/\b(1[5-9]|2[0-4])\s?(?:x|["″]|-?inch|in\b)/i)?.[1] ?? 0);
        const dia = named || (spec ? Math.max(spec.oe.dia, w.sizes.reduce((a, b) => (Math.abs(b - spec.oe.dia) < Math.abs(a - spec.oe.dia) ? b : a))) : w.sizes[0]);
        const key = `pick:wheels`;
        return {
          id: p.id, brand: p.brand, name: p.name, image: p.image, low: p.price_from, high: p.price_to, fit: fitOf(p), fitNote: p.fit_note, effect: "3D reads the spoke design and colour from the product photo", url: p.url, drawn: true,
          on: (c) => c.partMeta?.[key]?.name === p.name,
          apply: (c) => ({ ...c, wheel: { id: w.id, dia, finish: w.finishes[0].id }, tire: c.tire ?? "michelin-psas4", partMeta: { ...(c.partMeta ?? {}), [key]: meta(p) } }),
          remove: (c) => { const pm = { ...(c.partMeta ?? {}) }; delete pm[key]; return { ...c, wheel: null, partMeta: pm }; },
        } as Item;
      });
      const clearPhoto = (c: BuildConfig) => { const pm = { ...(c.partMeta ?? {}) }; delete pm["pick:wheels"]; return { ...c, partMeta: pm }; };
      for (const l of list) { const a = l.apply; l.apply = (c) => a(clearPhoto(c)); const o = l.on; l.on = (c) => o(c) && !c.partMeta?.["pick:wheels"]; }
      return { items: [...photo, ...list], hidden: 0 };
    }
    if (tab.kind === "paint") {
      const oem = makePaints(car?.make).map((p) => ({ id: `hex:${p.hex}|${p.name}`, name: p.name, hex: p.hex, finish: (p.finish ?? "gloss") as BuildConfig["paint"]["finish"], method: "paint" as const, brand: `${car?.make ?? "Factory"} colour` }));
      const wraps = PAINTS.filter((p) => p.id !== "stock").map((p) => ({ id: p.id, name: p.name, hex: p.hex, finish: "gloss" as const, method: "wrap" as const, brand: "Wrap / respray" }));
      return {
        items: [...oem, ...wraps].map((p) => ({
          id: p.id, brand: p.brand, name: p.name, drawn: true, fit: "fits" as const, low: p.method === "wrap" ? 3500 : 6000, high: p.method === "wrap" ? 6500 : 12000,
          effect: p.method === "wrap" ? "Full wrap · reversible" : "Full respray",
          visual: <span className="block h-20 w-20 rounded-full" style={{ background: `radial-gradient(circle at 30% 25%, #ffffff88, ${p.hex} 48%, #000 125%)` }} />,
          on: (c) => c.paint.color === p.id, apply: (c) => ({ ...c, paint: { ...c.paint, color: p.id, finish: p.finish, method: p.method } }), remove: (c) => ({ ...c, paint: { ...c.paint, color: "stock" } }),
        })),
        hidden: 0,
      };
    }
    if (tab.kind === "carbon") {
      return {
        items: CARBON_PARTS.map((cp) => {
          const brandParts = (parts ?? []).filter((p) => p.render?.carbon === cp.id && p.fit !== "no");
          const hero = brandParts.find((p) => p.image) ?? brandParts[0];
          return {
            id: cp.id, brand: hero?.brand ?? "Carbon", name: cp.name, image: hero?.image, low: cp.price[0], high: cp.price[1], fit: hero ? fitOf(hero) : ("universal" as const), effect: cp.weight, url: hero?.url, drawn: true,
            visual: hero?.image ? undefined : <span className="text-[11px] uppercase tracking-[0.2em] text-black/40">{cp.name}</span>,
            on: (c) => (c.carbon ?? []).includes(cp.id),
            apply: (c) => ({ ...c, carbon: [...new Set([...(c.carbon ?? []), cp.id])], partMeta: hero ? { ...(c.partMeta ?? {}), [`carbon:${cp.id}`]: meta(hero) } : c.partMeta }),
            remove: (c) => ({ ...c, carbon: (c.carbon ?? []).filter((x) => x !== cp.id) }),
          } as Item;
        }),
        hidden: 0,
      };
    }
    if (tab.kind === "aero") {
      const slot = tab.slot!;
      const lib = (parts ?? []).filter((p) => (p.render?.slot === slot || p.sub === slot || (p.sub === "kit" && p.render?.slot === slot)));
      const hidden = lib.filter((p) => p.fit === "no").length;
      const mk = (id: string, brand: string, name: string, low: number | null | undefined, high: number | null | undefined, fit: Item["fit"], hint: string | undefined, extra: Partial<Item> = {}, m?: Part): Item => {
        const spec = specFor(slot, name, brand, hint, m?.render?.spec as never);
        const wing = slot === "wing" ? wingStyleOf((spec as WingSpec).kind) : undefined;
        return {
        id, brand, name, low, high, fit, drawn: true, effect: effectLine(tab, name, wing), visual: <AeroShape slot={slot} spec={spec} />, ...extra,
        on: (c) => c.aero.picks?.[slot] === id && (slot === "wing" ? c.aero.wing !== "none" : !!c.aero[slot]),
        apply: (c) => {
          const picks = { ...(c.aero.picks ?? {}), [slot]: id };
          const partMeta = m ? { ...(c.partMeta ?? {}), [id]: meta(m) } : c.partMeta;
          if (slot === "wing") return { ...c, partMeta, aero: { ...c.aero, picks, wing: wing as BuildConfig["aero"]["wing"] } };
          return { ...c, partMeta, aero: { ...c.aero, picks, [slot]: true } };
        },
        remove: (c) => {
          const picks = { ...(c.aero.picks ?? {}), [slot]: undefined };
          return slot === "wing" ? { ...c, aero: { ...c.aero, picks, wing: "none" } } : { ...c, aero: { ...c.aero, picks, [slot]: false } };
        },
      }; };
      const fromLib = lib.filter((p) => p.fit !== "no").map((p) => mk(p.id, p.brand, p.name, p.price_from, p.price_to, fitOf(p), p.render?.wing, { image: p.image, url: p.url, fitNote: p.fit_note }, p));
      const builtIn = aeroFor(car?.make, car?.model).filter((p) => p.slot === slot).map((p) => mk(p.id, p.brand, p.name, p.price[0], p.price[1], "universal", p.wing, { url: p.url, fitNote: p.note ?? "Generic style reference — not a product listed for your exact car. Check the brand for a model-specific version." }));
      return { items: [...fromLib, ...builtIn], hidden };
    }
    // library categories
    const all = parts ?? [];
    const hidden = all.filter((p) => p.fit === "no").length;
    // window film is cut to your glass by the installer, so every shade fits every car
    const shades: Item[] = tab.cat === "tint" ? TINTS.filter((t) => t.id !== "none").map((t) => ({
      id: `tint-${t.id}`, brand: "Ceramic film", name: t.name, low: t.price[0], high: t.price[1], fit: "fits" as const, drawn: true,
      fitNote: "Cut by the installer for your exact glass", effect: t.vlt! <= 20 ? "Privacy shade · blocks ≈ 99% UV and most heat" : "Light shade · blocks ≈ 99% UV and much of the heat",
      visual: <span className="flex h-full w-full items-center justify-center" style={{ background: `linear-gradient(135deg, rgba(20,22,26,${1 - t.vlt! / 100}) 0%, rgba(20,22,26,${Math.max(0.05, 0.85 - t.vlt! / 100)}) 100%), #dfe6ee` }}><span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-black">{t.vlt}% VLT</span></span>,
      on: (c) => c.tint === t.id && !c.partMeta?.["pick:tint"],
      apply: (c) => { const pm = { ...(c.partMeta ?? {}) }; delete pm["pick:tint"]; return { ...c, tint: t.id, partMeta: pm }; },
      remove: (c) => ({ ...c, tint: "none" }),
    })) : [];
    // caliper colour fits every car; a big brake kit is ordered as the version made for this car
    const brakes: Item[] = tab.cat === "brakes" ? [
      ...CALIPERS.filter((k) => k.id !== "stock").map((k) => ({
        id: `cal-${k.id}`, brand: "Caliper paint", name: `${k.name} calipers`, low: 250, high: 600, fit: "fits" as const, drawn: true,
        fitNote: "Painted or covered on your factory calipers", effect: "Looks only — braking unchanged",
        visual: <span className="flex h-full w-full items-center justify-center bg-[#e9eaec]"><span className="h-14 w-10 rounded-[10px] shadow-inner" style={{ background: k.hex }} /></span>,
        on: (c: BuildConfig) => c.brakes.caliper === k.id, apply: (c: BuildConfig) => ({ ...c, brakes: { ...c.brakes, caliper: k.id } }), remove: (c: BuildConfig) => ({ ...c, brakes: { ...c.brakes, caliper: "stock" } }),
      })),
      ...(spec ? [{
        id: "bbk-generic", brand: "Big brake kit", name: `6-piston front kit for the ${spec.make} ${spec.model}`, low: 2600, high: 4200, fit: "fits" as const, drawn: true,
        fitNote: `Ordered as the ${spec.make} ${spec.model} ${spec.gen} kit — confirm wheel clearance with the seller`, effect: "Bigger rotors · less fade on track",
        visual: <span className="flex h-full w-full items-center justify-center bg-[#e9eaec] text-[11px] font-semibold uppercase tracking-wider text-black/45">6-piston</span>,
        on: (c: BuildConfig) => c.brakes.bbk, apply: (c: BuildConfig) => ({ ...c, brakes: { ...c.brakes, bbk: true, caliper: c.brakes.caliper === "stock" ? "red" : c.brakes.caliper } }), remove: (c: BuildConfig) => ({ ...c, brakes: { ...c.brakes, bbk: false } }),
      } as Item] : []),
    ] : [];
    // exhaust: the car-specific system in each common spec, so the tips on the 3D car change with the pick
    const exhaustOpts: Item[] = tab.cat === "exhaust" && spec ? ([
      ["catback", "polished", "Valved stainless cat-back · polished tips"],
      ["catback", "black", "Valved stainless cat-back · black-chrome tips"],
      ["titanium", "titanium", "Titanium cat-back · burnt titanium tips"],
      ["axleback", "carbon", "Axle-back · carbon-wrapped tips"],
    ] as const).map(([sys, tips, name]) => {
      const o = EXHAUSTS.find((x) => x.id === sys)!;
      return {
        id: `exh-${sys}-${tips}`, brand: `${spec.make} ${spec.model}`, name, low: o.price[0], high: o.price[1], fit: "fits" as const, drawn: true,
        fitNote: `Ordered as the ${spec.make} ${spec.model} ${spec.gen} system`, effect: o.note ?? null,
        visual: <span className="flex h-full w-full items-center justify-center gap-2 bg-[#e9eaec]">{[0, 1].map((k) => <span key={k} className="h-9 w-9 rounded-full border-[5px]" style={{ borderColor: tips === "polished" ? "#d9dce1" : tips === "black" ? "#1b1c1f" : tips === "titanium" ? "#6b5aa8" : "#2a2b2f", background: "#111" }} />)}</span>,
        on: (c: BuildConfig) => c.exhaust.system === sys && c.exhaust.tips === tips && !c.partMeta?.["pick:exhaust"],
        apply: (c: BuildConfig) => { const pm = { ...(c.partMeta ?? {}) }; delete pm["pick:exhaust"]; return { ...c, exhaust: { ...c.exhaust, system: sys, tips }, partMeta: pm }; },
        remove: (c: BuildConfig) => ({ ...c, exhaust: { ...c.exhaust, system: "stock", tips: "stock" } }),
      } as Item;
    }) : [];
    // engine: the generic power mods that apply to this engine type, each priced as the car-specific part
    const eng = engineFor(car?.make, car?.model);
    const engineOpts: Item[] = tab.cat === "engine" && spec && !eng?.ev ? POWER_MODS.filter((m) => (eng?.turbo === false ? !m.turboOnly : true) && m.id !== "turbo").map((m) => ({
      id: `pm-${m.id}`, brand: m.brands.split(" · ")[0], name: `${m.name} for the ${spec.make} ${spec.model}`, low: m.price[0], high: m.price[1], fit: "fits" as const, drawn: false,
      fitNote: `Ordered as the ${spec.make} ${spec.model} ${spec.gen} part · ${m.note}`, effect: m.what,
      visual: <span className="flex h-full w-full items-center justify-center bg-[#e9eaec] px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-black/45">{m.name}</span>,
      on: (c: BuildConfig) => (c.power ?? []).includes(m.id), apply: (c: BuildConfig) => ({ ...c, power: [...new Set([...(c.power ?? []), m.id])] }), remove: (c: BuildConfig) => ({ ...c, power: (c.power ?? []).filter((x) => x !== m.id) }),
    } as Item)) : [];
    return {
      items: [...shades, ...brakes, ...exhaustOpts, ...engineOpts, ...all.filter((p) => p.fit !== "no").map((p) => {
        const eff = effectOf(tab.cat, p.name);
        const pick = `pick:${tab.cat}`, extra = `extra:${tab.cat}:${p.id}`;
        const mod = tab.cat === "engine" ? engineMod(p.name) : null;
        const gains = p.effect?.hp ? `+${p.effect.hp} hp${p.effect.tq ? ` · +${p.effect.tq} lb-ft` : ""}${p.effect.db ? ` · +${p.effect.db} dB` : ""}` : p.effect?.db ? `+${p.effect.db} dB${p.effect.kg ? ` · −${p.effect.kg} kg` : ""}` : p.effect?.note ?? null;
        return {
          id: p.id, brand: p.brand, name: p.name, image: p.image, low: p.price_from, high: p.price_to, fit: fitOf(p), fitNote: p.fit_note, url: p.url, drawn: !!eff, effect: gains ?? effectLine(tab, p.name),
          videos: p.effect?.videos ?? (p.effect?.video ? [p.effect.video] : undefined), specs: flatSpecs(p.specs), gain: p.effect ?? null,
          on: (c) => (eff ? c.partMeta?.[pick]?.name === p.name : !!c.partMeta?.[extra]),
          apply: (c) => (eff ? { ...eff(c), partMeta: { ...(c.partMeta ?? {}), [pick]: meta(p) } } : { ...c, power: mod ? [...new Set([...(c.power ?? []), mod])] : c.power, partMeta: { ...(c.partMeta ?? {}), [extra]: meta(p, mod) } }),
          remove: (c) => {
            const pm = { ...(c.partMeta ?? {}) };
            if (eff) { delete pm[pick]; return { ...STOCK_FOR(tab.cat, c), partMeta: pm }; }
            delete pm[extra];
            const still = mod && Object.values(pm).some((m) => m.mod === mod);
            return { ...c, power: mod && !still ? (c.power ?? []).filter((x) => x !== mod) : c.power, partMeta: pm };
          },
        } as Item;
      })],
      hidden,
    };
  }, [tab, parts, car, spec]);
}

const RANK: Record<Item["fit"], number> = { fits: 0, check: 1, universal: 2, no: 3 };
const FIT_LABEL: Record<Item["fit"], string> = { fits: "Fits your car", check: "Check fitment", universal: "Universal", no: "Doesn't fit" };
const FIT_CLS: Record<Item["fit"], string> = { fits: "bg-ok/90 text-black", check: "bg-warn/90 text-black", universal: "bg-white/80 text-black", no: "bg-bad/90 text-white" };

export function PartStrip({ tab, config, set, onPick, picked }: { tab: Tab; config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void; onPick: (i: Item) => void; picked: string | null }) {
  const { items, hidden } = useTabItems(tab);
  const car = useStore((s) => s.car);
  const scope = "mine" as const;
  const [brand, setBrand] = useState("All");
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { setBrand("All"); row.current?.scrollTo({ left: 0 }); }, [tab.id]);
  // only parts made for this exact car are offered — nothing reaches the quote that doesn't fit
  const base = (items ?? []).filter((i) => i.fit === "fits");
  const notForCar = (items ?? []).filter((i) => i.fit !== "fits").length + hidden;
  const brands = [...new Set(base.map((i) => i.brand))].slice(0, 16);
  const list = base.filter((i) => brand === "All" || i.brand === brand).sort((a, b) => Number(b.on(config)) - Number(a.on(config)) || RANK[a.fit] - RANK[b.fit] || Number(!!(b.image || b.visual)) - Number(!!(a.image || a.visual)));
  const scroll = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="pointer-events-auto">
      <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-[11px]">
        <span className="rounded-full bg-white px-3 py-1 text-black">{car ? `Fits your ${car.year} ${car.model}${car.trim ? ` ${car.trim}` : ""}` : "Add your car"} · {base.length}</span>
        <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {["All", ...brands].map((b) => <button key={b} onClick={() => setBrand(b)} className={`shrink-0 rounded-full px-2.5 py-1 backdrop-blur ${brand === b ? "bg-white/90 text-black" : "bg-black/50 text-white/60 hover:text-white"}`}>{b}</button>)}
        </div>
        {notForCar > 0 && <span className="text-white/40">{notForCar} not made for your car — hidden</span>}
        <div className="hidden gap-1 md:flex">
          <button onClick={() => scroll(-1)} className="rounded-full bg-black/60 p-1.5 text-white/70 hover:text-white" aria-label="Scroll left"><ArrowLeft size={14} /></button>
          <button onClick={() => scroll(1)} className="rounded-full bg-black/60 p-1.5 text-white/70 hover:text-white" aria-label="Scroll right"><ArrowRight size={14} /></button>
        </div>
      </div>
      <div ref={row} className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
        {items === null && Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[214px] w-[176px] shrink-0 animate-pulse rounded-2xl bg-white/[0.06]" />)}
        {items && !list.length && (
          <div className="flex h-[214px] w-full items-center justify-center rounded-2xl border border-dashed border-white/15 px-6 text-center text-[12px] text-white/55">
            {`No ${tab.label.toLowerCase()} in our library is listed for this exact car yet — we've logged the request.`}
          </div>
        )}
        {list.map((i) => {
          const on = i.on(config);
          return (
            <motion.button layout key={i.id} onClick={() => { set((c) => (on ? i.remove(c) : i.apply(c))); onPick(i); }} className={`group relative w-[176px] shrink-0 snap-start overflow-hidden rounded-2xl border text-left transition ${on ? "border-accent bg-[#1d130e]" : picked === i.id ? "border-white/50 bg-[#141417]" : "border-white/10 bg-[#111114]/90 hover:border-white/30"}`}>
              <div className="relative flex h-[112px] items-center justify-center overflow-hidden bg-white">
                {i.image ? <img src={i.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain p-1.5 transition duration-500 group-hover:scale-105" /> : i.visual ?? <span className="px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-black/35">{i.brand}</span>}
                <span className={`absolute left-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${FIT_CLS[i.fit]}`}>{FIT_LABEL[i.fit]}</span>
                {on && <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-semibold text-black"><Check size={9} /> On car</span>}
                {!i.drawn && <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] text-white/80">Priced only</span>}
              </div>
              <div className="p-2.5">
                <div className="truncate text-[9.5px] uppercase tracking-wider text-white/45">{i.brand}</div>
                <div className="line-clamp-2 min-h-[30px] text-[11.5px] leading-tight text-white/90">{i.name}</div>
                <div className="mt-1 text-[11px] tabular-nums text-accent2">{i.low ? `${usd(i.low)}${i.high && i.high !== i.low ? `–${usd(i.high)}` : ""}` : "Price at retailer"}</div>
                {i.effect && <div className="mt-0.5 truncate text-[10px] text-ok/90">{i.effect}</div>}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function PartSheet({ item, tab, config, set, onClose, children }: { item: Item; tab: Tab; config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void; onClose: () => void; children?: React.ReactNode }) {
  const car = useStore((s) => s.car);
  const on = item.on(config);
  const ask = () => {
    (window as unknown as { __advisorQ?: string }).__advisorQ = `Is the ${item.brand} ${item.name} a good choice for my ${car ? `${car.year} ${car.make} ${car.model} ${car.trim ?? ""}` : "car"}? What does it change, what else do I need with it, and what does fitting cost?`;
    window.dispatchEvent(new Event("open-advisor"));
  };
  return (
    <motion.aside initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="glass pointer-events-auto flex max-h-full w-full flex-col overflow-hidden rounded-3xl md:w-[340px]">
      <div className="relative flex h-40 shrink-0 items-center justify-center bg-white">
        {item.image ? <img src={item.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-contain p-3" /> : item.visual}
        <button onClick={onClose} className="absolute right-2.5 top-2.5 rounded-full bg-black/70 p-1.5 text-white" aria-label="Close details"><X size={14} /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/45">{tab.label} · {item.brand}</div>
          <div className="mt-1 text-[15px] font-semibold leading-snug">{item.name}</div>
          <div className="mt-1 font-mono text-[14px] text-accent2">{item.low ? `${usd(item.low)}${item.high && item.high !== item.low ? `–${usd(item.high)}` : ""}` : "Price at retailer"}</div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-white/[0.05] p-2.5"><div className="text-white/45">Fitment</div><div className="mt-0.5 flex items-center gap-1.5 font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: item.fit === "fits" ? FIT_COLOR.fits : item.fit === "no" ? FIT_COLOR.nofit : FIT_COLOR.confirm }} />{FIT_LABEL[item.fit]}</div></div>
          <div className="rounded-xl bg-white/[0.05] p-2.5"><div className="text-white/45">What it does</div><div className="mt-0.5 font-semibold text-ok">{item.effect ?? "Looks / feel"}</div></div>
          <div className="col-span-2 rounded-xl bg-white/[0.05] p-2.5"><div className="text-white/45">On the 3D car</div><div className="mt-0.5">{item.drawn ? "Shown on your car — the shape is representative of this part type." : "Priced into your build; not drawn on the 3D car."}</div></div>
        </div>
        {item.fitNote && <p className="rounded-xl border border-warn/30 bg-warn/10 p-2.5 text-[11px] text-warn">{item.fitNote}</p>}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => set((c) => (on ? item.remove(c) : item.apply(c)))} className={`flex-1 rounded-full px-4 py-2.5 text-[12.5px] font-semibold ${on ? "border border-white/25 text-white" : "bg-accent text-black"}`}>{on ? "Remove from car" : "Put on my car"}</button>
          {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-2.5 text-[12px] hover:border-white/50">Store <ExternalLink size={12} /></a>}
        </div>
        {item.specs && Object.keys(item.specs).length > 0 && (
          <div className="rounded-xl bg-white/[0.05] p-2.5 text-[11px]">
            <div className="mb-1 text-white/45">Specs</div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">{Object.entries(item.specs).slice(0, 8).map(([k, v]) => <Fragment key={k}><dt className="text-white/45">{k}</dt><dd className="text-white/85">{String(v)}</dd></Fragment>)}</dl>
          </div>
        )}
        {item.videos?.length ? <SoundClips urls={item.videos} title={tab.cat === "exhaust" ? "Real sound clips" : "Video"} /> : null}
        {tab.cat === "exhaust" && <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.brand} ${item.name} ${car ? `${car.make} ${car.model}` : ""} sound`)}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2.5 text-[12px] hover:bg-white/10"><Play size={13} /> {item.videos?.length ? "More sound clips on YouTube" : "Watch real sound clips of this exhaust"}</a>}
        <button onClick={ask} className="flex w-full items-center gap-2 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-2.5 text-left text-[12px] text-fuchsia-100 hover:bg-fuchsia-500/20"><Sparkles size={14} /> Ask OFFSET AI about this part</button>
        {children && (
          <details className="group rounded-2xl border border-white/10" open={tab.kind === "fine" || tab.kind === "wheels" || tab.kind === "paint"}>
            <summary className="cursor-pointer list-none px-3.5 py-2.5 text-[12px] text-white/60 hover:text-white">Fine-tune size, finish &amp; options <span className="float-right transition group-open:rotate-180">⌄</span></summary>
            <div className="border-t border-white/10 p-3.5">{children}</div>
          </details>
        )}
      </div>
    </motion.aside>
  );
}

export { STOCK };
export const TAB_GROUPS = [...new Set(TABS.map((t) => t.group))];
export function AnimatePresenceWrap({ children }: { children: React.ReactNode }) { return <AnimatePresence>{children}</AnimatePresence>; }

const ytId = (u: string) => u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1] ?? null;
/** Owner-posted clips of this exact part, played in place (privacy-enhanced embed, loads on click). */
function SoundClips({ urls, title }: { urls: string[]; title: string }) {
  const ids = urls.map(ytId).filter(Boolean) as string[];
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(false);
  useEffect(() => { setI(0); setPlay(false); }, [urls]);
  if (!ids.length) return null;
  const id = ids[Math.min(i, ids.length - 1)];
  return (
    <div className="overflow-hidden rounded-xl border border-white/10">
      <div className="flex items-center justify-between px-3 py-2 text-[11px] text-white/60"><span className="flex items-center gap-1.5"><Play size={12} /> {title}</span>{ids.length > 1 && <span className="flex gap-1">{ids.map((_, k) => <button key={k} onClick={() => { setI(k); setPlay(true); }} className={`h-5 w-5 rounded-full text-[10px] ${k === i ? "bg-white text-black" : "bg-white/10"}`}>{k + 1}</button>)}</span>}</div>
      <div className="relative aspect-video bg-black">
        {play ? (
          <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title="Sound clip" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <button onClick={() => setPlay(true)} className="group absolute inset-0" aria-label="Play clip">
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />
            <span className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent text-black"><Play size={18} /></span>
          </button>
        )}
      </div>
    </div>
  );
}

/** Fitted sizes for the wheel on the car: only what is sold for this exact car can be chosen. */
export function WheelSetPanel({ config, set }: { config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void }) {
  const car = useStore((s) => s.car);
  const spec = useSpec();
  const w = config.wheel ? WHEELS.find((x) => x.id === config.wheel!.id) : undefined;
  if (!w || !config.wheel) return <p className="text-[11.5px] text-white/55">This wheel is sold as a set for your car in the sizes shown above. Size and offset are fixed by the brand&apos;s fitment.</p>;
  const fm = spec ? w.fitments?.[spec.id] : undefined;
  const sizes = fm ? [] : w.sizes.filter((d) => wheelFit(w, d, spec, car?.trim).status === "fits");
  const row = (k: string, a: { dia: number; width: number; offset: number; tire: string; pn?: string }) => (
    <div key={k} className="flex items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2 text-[11.5px]"><span className="text-white/45">{k}</span><span className="font-mono">{a.dia}x{a.width} ET{a.offset}</span><span className="text-white/60">{a.tire}</span></div>
  );
  return (
    <div className="space-y-3">
      {fm ? (
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/45">Fitted set for your {spec!.make} {spec!.model}</div>
          {row("Front ×2", fm[0].front)}
          {fm[0].rear && row("Rear ×2", fm[0].rear)}
          <a href={fm[0].source} target="_blank" rel="noreferrer" className="block text-[10.5px] text-white/40 underline-offset-2 hover:underline">Fitment source</a>
        </div>
      ) : (
        <div>
          <div className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-white/45">Diameter (sizes that fit your car)</div>
          <div className="flex gap-1.5">{sizes.map((d) => <button key={d} onClick={() => set((c) => ({ ...c, wheel: { ...c.wheel!, dia: d } }))} className={`rounded-full px-3 py-1.5 text-[12px] ${config.wheel!.dia === d ? "bg-accent text-black" : "bg-white/[0.07] text-white/80"}`}>{d}″</button>)}</div>
        </div>
      )}
      <div>
        <div className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-white/45">Finish</div>
        <div className="flex flex-wrap gap-2">{w.finishes.map((fi) => (
          <button key={fi.id} onClick={() => set((c) => ({ ...c, wheel: { ...c.wheel!, finish: fi.id } }))} className="flex flex-col items-center gap-1 text-[10px] text-white/60">
            <span className={`block h-8 w-8 rounded-full border-2 ${config.wheel!.finish === fi.id ? "border-accent" : "border-transparent"}`} style={{ background: `radial-gradient(circle at 30% 30%, #fff8, ${fi.hex} 55%)`, boxShadow: fi.lip ? `inset 0 0 0 3px ${fi.lip}` : undefined }} />{fi.name}
          </button>))}</div>
      </div>
      <div>
        <div className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-white/45">Tyres</div>
        <div className="grid grid-cols-1 gap-1">{TIRES.slice(0, 5).map((t) => (
          <button key={t.id} onClick={() => set((c) => ({ ...c, tire: t.id }))} className={`flex justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] ${config.tire === t.id ? "bg-accent/20 text-white" : "bg-white/[0.04] text-white/70"}`}><span>{t.brand} {t.model}</span><span className="text-white/45">{t.type}</span></button>))}</div>
      </div>
    </div>
  );
}
