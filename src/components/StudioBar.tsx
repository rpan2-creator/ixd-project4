"use client";
/* Studio parts bar — OEM-configurator layout: one row of 15 categories, a horizontal strip of real products
   for the active category (filtered to parts that fit this exact car), and a detail sheet for the picked part. */
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Play, Sparkles, X } from "lucide-react";
import { AERO_PRODUCTS, WHEELS, aeroFor, makePaints, PAINTS, type Category } from "@/lib/catalog";
import { BuildConfig, FIT_COLOR, STOCK, usd, wheelFit } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { CARBON_PARTS } from "@/lib/power";
import { WheelThumb } from "@/components/RimIcon";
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

type Part = { id: string; brand: string; name: string; price_from: number | null; price_to: number | null; image: string | null; url: string | null; fit?: "fits" | "check" | "no"; fit_note?: string | null; universal?: boolean; sub?: string | null; render?: { slot?: string; wing?: string; carbon?: string } | null };
export type Item = {
  id: string; brand: string; name: string; image?: string | null; visual?: React.ReactNode; low?: number | null; high?: number | null;
  fit: "fits" | "check" | "no" | "universal"; fitNote?: string | null; effect?: string | null; url?: string | null; drawn: boolean;
  on: (c: BuildConfig) => boolean; apply: (c: BuildConfig) => BuildConfig; remove: (c: BuildConfig) => BuildConfig;
};

function AeroShape({ slot, wing }: { slot: string; wing?: string }) {
  const d = slot === "lip" ? "M8 34 L 92 34 L 86 40 L 14 40 Z M10 30 Q 50 22 90 30" : slot === "skirts" ? "M6 34 L 94 30 L 94 36 L 6 40 Z" : slot === "diffuser" ? "M10 26 L 90 26 L 84 40 L 16 40 Z M30 26 L 26 40 M50 26 L50 40 M70 26 L 74 40" : wing === "ducktail" ? "M10 36 Q 60 34 90 22 L 92 30 Q 60 40 10 40 Z" : wing === "swan" ? "M8 16 L 92 16 L 92 22 L 8 22 Z M30 22 Q 26 32 34 40 M70 22 Q 66 32 74 40" : wing === "trunklip" ? "M10 36 Q 50 34 90 30 L 90 34 Q 50 40 10 40 Z" : "M8 14 L 92 14 L 92 20 L 8 20 Z M32 20 L 32 40 M68 20 L 68 40";
  return <svg viewBox="0 0 100 50" className="h-1/2 w-3/4" fill="#1b1b20" stroke="#1b1b20" strokeWidth="1.6" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}
const meta = (p: Part) => ({ brand: p.brand, name: p.name, low: p.price_from, high: p.price_to, url: p.url, image: p.image });

/** What a product does on the 3D car (null = priced into the build, not drawn). */
export function effectOf(cat: Category, name: string): ((c: BuildConfig) => BuildConfig) | null {
  const n = name.toLowerCase();
  if (cat === "height") return /sway|end link|bar kit/.test(n) ? null : (c) => ({ ...c, height: /air|bag/.test(n) ? "slammed" : /coilover|damper|ddc|v3|v5|clubsport/.test(n) ? "coilovers" : "springs" });
  if (cat === "exhaust") return (c) => ({ ...c, exhaust: { ...c.exhaust, system: /titan/.test(n) ? "titanium" : /axle|slip-on|slip on|muffler/.test(n) ? "axleback" : "catback" } });
  if (cat === "brakes") return /kit|caliper|piston|bbk/.test(n) ? (c) => ({ ...c, brakes: { ...c.brakes, bbk: true } }) : null;
  if (cat === "lighting") {
    if (/tail/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, tails: "smoked" } });
    if (/underglow|glow/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, glow: c.lighting.glow ?? "#2a7bff" } });
    if (/yellow|selective/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, heads: "yellow", on: true } });
    return null;
  }
  if (cat === "tint") return /ppf|film|protect|coating/.test(n) ? null : (c) => ({ ...c, tint: "20" });
  return null;
}
const STOCK_FOR = (cat: Category, c: BuildConfig): BuildConfig =>
  cat === "height" ? { ...c, height: "stock" } : cat === "exhaust" ? { ...c, exhaust: { ...c.exhaust, system: "stock" } } : cat === "brakes" ? { ...c, brakes: { ...c.brakes, bbk: false } } : cat === "lighting" ? { ...c, lighting: { tails: "stock", heads: "stock" } } : cat === "tint" ? { ...c, tint: "none" } : c;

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
  if (c === "tint") return /ppf|protect|film/.test(n) ? "Chip & scratch protection" : "Less heat & glare";
  if (c === "interior") return /seat/.test(n) ? "More support · −5–15 kg" : /wheel/.test(n) ? "Smaller, grippier wheel" : null;
  return null;
}

function useParts(cat: Category | null) {
  const car = useStore((s) => s.car);
  const [state, set] = useState<{ cat: Category | null; items: Part[] | null }>({ cat: null, items: null });
  useEffect(() => {
    if (!cat) return;
    let off = false;
    set({ cat, items: null });
    const p = new URLSearchParams({ cat, limit: "400", all: "1" });
    if (car) { p.set("make", car.make); p.set("model", car.model); p.set("year", String(car.year)); if (car.trim) p.set("trim", car.trim); p.set("vehicle", `${car.make} ${car.model}`); }
    fetch(`/api/parts?${p}`).then((r) => r.json()).then((j) => !off && set({ cat, items: j.items ?? [] })).catch(() => !off && set({ cat, items: [] }));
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
          visual: <WheelThumb id={w.id} design={w.design} color={w.finishes[0].hex === "#0e0e10" || w.finishes[0].hex === "#141416" ? "#55575d" : w.finishes[0].hex} size={86} />,
          low: Math.min(...Object.values(w.priceByDia)) * 4, high: Math.max(...Object.values(w.priceByDia)) * 4,
          fit: f.status === "fits" ? "fits" : f.status === "nofit" ? "no" : "check", fitNote: f.reason, effect: `${w.sizes[0]}–${w.sizes[w.sizes.length - 1]}″ · ${w.finishes.length} finishes`, url: w.url ?? null,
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
      const photo: Item[] = (parts ?? []).filter((p) => p.fit !== "no" && !p.universal && p.image).map((p) => {
        const w = nearest(p.name, p.brand);
        const dia = spec ? w.sizes.reduce((a, b) => (Math.abs(b - spec.oe.dia) < Math.abs(a - spec.oe.dia) ? b : a)) : w.sizes[0];
        const key = `pick:wheels`;
        return {
          id: p.id, brand: p.brand, name: p.name, image: p.image, low: p.price_from, high: p.price_to, fit: fitOf(p), fitNote: p.fit_note, effect: `3D shows the closest design (${w.design})`, url: p.url, drawn: true,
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
      const mk = (id: string, brand: string, name: string, low: number | null | undefined, high: number | null | undefined, fit: Item["fit"], wing: string | undefined, extra: Partial<Item> = {}, m?: Part): Item => ({
        id, brand, name, low, high, fit, drawn: true, effect: effectLine(tab, name, wing), visual: <AeroShape slot={slot} wing={wing} />, ...extra,
        on: (c) => c.aero.picks?.[slot] === id && (slot === "wing" ? c.aero.wing !== "none" : !!c.aero[slot]),
        apply: (c) => {
          const picks = { ...(c.aero.picks ?? {}), [slot]: id };
          const partMeta = m ? { ...(c.partMeta ?? {}), [id]: meta(m) } : c.partMeta;
          if (slot === "wing") return { ...c, partMeta, aero: { ...c.aero, picks, wing: (wing ?? AERO_PRODUCTS.find((x) => x.id === id)?.wing ?? "gtwing") as BuildConfig["aero"]["wing"] } };
          return { ...c, partMeta, aero: { ...c.aero, picks, [slot]: true } };
        },
        remove: (c) => {
          const picks = { ...(c.aero.picks ?? {}), [slot]: undefined };
          return slot === "wing" ? { ...c, aero: { ...c.aero, picks, wing: "none" } } : { ...c, aero: { ...c.aero, picks, [slot]: false } };
        },
      });
      const fromLib = lib.filter((p) => p.fit !== "no").map((p) => mk(p.id, p.brand, p.name, p.price_from, p.price_to, fitOf(p), p.render?.wing, { image: p.image, url: p.url, fitNote: p.fit_note }, p));
      const builtIn = aeroFor(car?.make, car?.model).filter((p) => p.slot === slot).map((p) => mk(p.id, p.brand, p.name, p.price[0], p.price[1], p.listed && !/universal/i.test(p.name) ? "fits" : "universal", p.wing, { url: p.url, fitNote: p.note ?? (p.listed ? null : "Not listed for your model — needs a custom-fit version") }));
      return { items: [...fromLib, ...builtIn], hidden };
    }
    // library categories
    const all = parts ?? [];
    const hidden = all.filter((p) => p.fit === "no").length;
    return {
      items: all.filter((p) => p.fit !== "no").map((p) => {
        const eff = effectOf(tab.cat, p.name);
        const pick = `pick:${tab.cat}`, extra = `extra:${tab.cat}:${p.id}`;
        return {
          id: p.id, brand: p.brand, name: p.name, image: p.image, low: p.price_from, high: p.price_to, fit: fitOf(p), fitNote: p.fit_note, url: p.url, drawn: !!eff, effect: effectLine(tab, p.name),
          on: (c) => (eff ? c.partMeta?.[pick]?.name === p.name : !!c.partMeta?.[extra]),
          apply: (c) => (eff ? { ...eff(c), partMeta: { ...(c.partMeta ?? {}), [pick]: meta(p) } } : { ...c, partMeta: { ...(c.partMeta ?? {}), [extra]: meta(p) } }),
          remove: (c) => { const pm = { ...(c.partMeta ?? {}) }; if (eff) { delete pm[pick]; return { ...STOCK_FOR(tab.cat, c), partMeta: pm }; } delete pm[extra]; return { ...c, partMeta: pm }; },
        } as Item;
      }),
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
  const [scope, setScope] = useState<"mine" | "universal">("mine");
  const [brand, setBrand] = useState("All");
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { setBrand("All"); setScope("mine"); row.current?.scrollTo({ left: 0 }); }, [tab.id]);
  const base = (items ?? []).filter((i) => (scope === "mine" ? i.fit !== "universal" : i.fit === "universal"));
  const brands = [...new Set(base.map((i) => i.brand))].slice(0, 16);
  const list = base.filter((i) => brand === "All" || i.brand === brand).sort((a, b) => Number(b.on(config)) - Number(a.on(config)) || RANK[a.fit] - RANK[b.fit] || Number(!!(b.image || b.visual)) - Number(!!(a.image || a.visual)));
  const nUniversal = (items ?? []).filter((i) => i.fit === "universal").length;
  const scroll = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="pointer-events-auto">
      <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-[11px]">
        <div className="flex rounded-full bg-black/60 p-0.5 backdrop-blur">
          {(["mine", "universal"] as const).map((s) => (
            <button key={s} onClick={() => { setScope(s); setBrand("All"); }} className={`rounded-full px-3 py-1 ${scope === s ? "bg-white text-black" : "text-white/60 hover:text-white"}`}>
              {s === "mine" ? `For ${car ? `${car.year} ${car.model}${car.trim ? ` ${car.trim}` : ""}` : "my car"}` : `Universal${nUniversal ? ` · ${nUniversal}` : ""}`}
            </button>
          ))}
        </div>
        <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {["All", ...brands].map((b) => <button key={b} onClick={() => setBrand(b)} className={`shrink-0 rounded-full px-2.5 py-1 backdrop-blur ${brand === b ? "bg-white/90 text-black" : "bg-black/50 text-white/60 hover:text-white"}`}>{b}</button>)}
        </div>
        {hidden > 0 && <span className="text-white/40">{hidden} for other generations hidden</span>}
        <div className="hidden gap-1 md:flex">
          <button onClick={() => scroll(-1)} className="rounded-full bg-black/60 p-1.5 text-white/70 hover:text-white" aria-label="Scroll left"><ArrowLeft size={14} /></button>
          <button onClick={() => scroll(1)} className="rounded-full bg-black/60 p-1.5 text-white/70 hover:text-white" aria-label="Scroll right"><ArrowRight size={14} /></button>
        </div>
      </div>
      <div ref={row} className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
        {items === null && Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[214px] w-[176px] shrink-0 animate-pulse rounded-2xl bg-white/[0.06]" />)}
        {items && !list.length && (
          <div className="flex h-[214px] w-full items-center justify-center rounded-2xl border border-dashed border-white/15 px-6 text-center text-[12px] text-white/55">
            {scope === "mine" ? `No ${tab.label.toLowerCase()} in our library listed for this exact car yet — we've logged the request. Try “Universal”.` : "No universal parts in this category."}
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
        {tab.cat === "exhaust" && <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.brand} ${item.name} ${car ? `${car.make} ${car.model}` : ""} sound`)}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2.5 text-[12px] hover:bg-white/10"><Play size={13} /> Watch real sound clips of this exhaust</a>}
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
