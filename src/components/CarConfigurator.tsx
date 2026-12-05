"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Loader2, Plus, ScanLine, Search, Trash2, X } from "lucide-react";
import { STOCK } from "@/lib/build";
import { makePaints } from "@/lib/catalog";
import { CarColor, MyCar, useStore } from "@/lib/store";
import { POPULAR_MAKES, VehicleSpec, matchSpec } from "@/lib/vehicles";
import type { VehicleConfig } from "@/app/api/vehicle/config/route";
import { MyCarScene } from "@/components/MyCarScene";

const YEARS = Array.from({ length: 27 }, (_, i) => 2026 - i);
type Step = "make" | "model" | "gen" | "year" | "trim" | "color" | null;
type GenRow = { gen: string; chassis?: string | null; year_from: number; year_to: number; body?: string | null; trims: string[]; colours: number; hasModel?: boolean };
const GENERIC_COLORS: CarColor[] = [
  { name: "Black", hex: "#0b0c0e", finish: "metallic" },
  { name: "White", hex: "#eeeeea" },
  { name: "Silver", hex: "#a9acaf", finish: "metallic" },
  { name: "Grey", hex: "#5d6166", finish: "metallic" },
  { name: "Red", hex: "#a4121a", finish: "metallic" },
  { name: "Blue", hex: "#1d3f86", finish: "metallic" },
  { name: "Green", hex: "#1f4a37", finish: "metallic" },
  { name: "Yellow", hex: "#e6c21c" },
  { name: "Orange", hex: "#e2581d" },
];

/** OEM-configurator style car picker: the 3D car updates live as you pick model, year and colour. */
export function CarConfigurator({ onSaved, startNew = false }: { onSaved?: (c: MyCar) => void; startNew?: boolean }) {
  const router = useRouter();
  const active = useStore((s) => s.car);
  const garage = useStore((s) => s.garage);
  const addCar = useStore((s) => s.addCar);
  const switchCar = useStore((s) => s.switchCar);
  const removeCar = useStore((s) => s.removeCar);
  const notify = useStore((s) => s.notify);

  const seed = startNew ? undefined : active;
  const [editingId, setEditingId] = useState<string | undefined>(seed?.id);
  const [make, setMake] = useState(seed?.make ?? "");
  const [model, setModel] = useState(seed?.model ?? "");
  const [year, setYear] = useState(seed?.year ?? 2024);
  const [trim, setTrim] = useState(seed?.trim ?? "");
  const [color, setColor] = useState<CarColor | undefined>(seed?.color);
  const [step, setStep] = useState<Step>(seed ? null : "make");
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setStep(null); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const [models, setModels] = useState<string[] | null>(null);
  const [q, setQ] = useState("");
  const [spec, setSpec] = useState<{ spec?: VehicleSpec; source: MyCar["specSource"] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [vinOpen, setVinOpen] = useState(false);
  const [vcfg, setVcfg] = useState<VehicleConfig | null | "loading">(null);
  const [ourModels, setOurModels] = useState<string[]>([]);
  const [gens, setGens] = useState<GenRow[] | null>(null);
  useEffect(() => {
    if (!make) return setOurModels([]);
    let off = false;
    fetch(`/api/vehicle/gens?make=${encodeURIComponent(make)}`).then((r) => r.json()).then((j) => !off && setOurModels(j.models ?? [])).catch(() => {});
    return () => { off = true; };
  }, [make]);
  useEffect(() => {
    if (!make || !model) return setGens(null);
    let off = false;
    setGens(null);
    fetch(`/api/vehicle/gens?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`).then((r) => r.json()).then((j) => !off && setGens(j.gens ?? [])).catch(() => !off && setGens([]));
    return () => { off = true; };
  }, [make, model]);
  const curGen = gens?.find((g) => year >= g.year_from && year <= g.year_to);

  const loadCar = (c?: MyCar) => {
    setEditingId(c?.id);
    setMake(c?.make ?? "");
    setModel(c?.model ?? "");
    setYear(c?.year ?? 2024);
    setTrim(c?.trim ?? "");
    setColor(c?.color);
    setStep(c ? null : "make");
  };

  // models for make + year (NHTSA)
  useEffect(() => {
    if (!make) return setModels(null);
    let off = false;
    setModels(null);
    fetch(`/api/vehicle?make=${encodeURIComponent(make)}&year=${year}`).then((r) => r.json()).then((j) => !off && setModels(j.models ?? [])).catch(() => !off && setModels([]));
    return () => { off = true; };
  }, [make, year]);

  // specs (trims, wheel fitment) as soon as the car is known
  useEffect(() => {
    if (!make || !model) return setSpec(null);
    const curated = matchSpec(make, model, year);
    if (curated) return setSpec({ spec: curated, source: "curated" });
    let off = false;
    setSpec(null);
    (async () => {
      try {
        const a = await fetch(`/api/specs?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&year=${year}`).then((r) => r.json());
        if (a.spec) return !off && setSpec({ spec: a.spec, source: "api" });
        const w = await fetch("/api/ai/specs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ car: { year, make, model } }) }).then((r) => r.json());
        if (!off) setSpec(w.spec ? { spec: w.spec, source: "web" } : { source: "none" });
      } catch {
        if (!off) setSpec({ source: "none" });
      }
    })();
    return () => { off = true; };
  }, [make, model, year]);

  // every trim + factory colour + performance figures for this generation (database first, researched once if missing)
  useEffect(() => {
    if (!make || !model) return setVcfg(null);
    let off = false;
    setVcfg("loading");
    fetch(`/api/vehicle/config?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&year=${year}`).then((r) => r.json()).then((j) => !off && setVcfg(j.config ?? null)).catch(() => !off && setVcfg(null));
    return () => { off = true; };
  }, [make, model, year]);
  const cfg = vcfg && vcfg !== "loading" ? vcfg : null;
  const trimRow = cfg?.trims.find((t) => t.name === trim);
  const trimSpec = trimRow ? { hp: trimRow.engine?.hp, tq_lbft: trimRow.engine?.tq_lbft, disp_cc: trimRow.engine?.disp_cc, cyl: trimRow.engine?.cyl, layout: trimRow.engine?.layout, aspiration: trimRow.engine?.aspiration, drive: trimRow.drive, trans: trimRow.trans, weight_kg: trimRow.weight_kg, zero60_s: trimRow.zero60_s, wheels: trimRow.wheels?.front, tires: trimRow.tires?.front, price_usd: trimRow.price_usd } : undefined;
  const draft: MyCar | null = make && model ? { id: editingId, year, make, model, trim, color, gen: cfg?.gen, distinctTrim: !!trimRow?.distinct_body, trimSpec, specSource: spec?.source ?? "none", specId: spec?.source === "curated" ? spec.spec?.id : undefined, apiSpec: spec?.source !== "curated" ? spec?.spec : undefined, location: active?.location ?? "Los Angeles, CA", mods: active?.id === editingId ? active?.mods ?? [] : [] } : null;
  const trimPalette = (cfg as { trim_colors?: Record<string, NonNullable<typeof cfg>["colors"]> } | null)?.trim_colors?.[trim];
  const cfgColours = (trimPalette ?? cfg?.colors ?? []).filter((c) => !c.years?.length || c.years.includes(year)).map((c) => ({ name: c.name, hex: c.hex, finish: (c.finish === "matte" ? "matte" : c.finish === "solid" ? "gloss" : "metallic") as CarColor["finish"], extra: c.extra_cost_usd }));
  const paints = cfgColours.length ? cfgColours : makePaints(make);
  const trims = cfg?.trims.length ? cfg.trims.filter((t) => !t.years?.length || t.years.includes(year)).map((t) => t.name) : spec?.spec?.trims?.map((t) => t.name) ?? [];
  const makes = POPULAR_MAKES.filter((m) => m.toLowerCase().includes(q.toLowerCase()));
  const modelList = [...ourModels, ...(models ?? []).filter((m) => !ourModels.some((o) => o.toLowerCase().replace(/[^a-z0-9]/g, "") === m.toLowerCase().replace(/[^a-z0-9]/g, "")))].filter((m) => m.toLowerCase().includes(q.toLowerCase()));
  const preview = useMemo(() => STOCK, []);

  const save = () => {
    if (!draft) return;
    setSaving(true);
    const c = addCar(draft);
    setEditingId(c.id);
    notify(`${c.year} ${c.make} ${c.model} is in your garage`);
    setSaving(false);
    onSaved?.(c);
  };

  const Card = ({ id, label, value, disabled }: { id: Exclude<Step, null>; label: string; value: React.ReactNode; disabled?: boolean }) => (
    <button
      disabled={disabled}
      onClick={() => { setQ(""); setStep(step === id ? null : id); }}
      className={`group flex min-w-[130px] flex-1 flex-col items-start rounded-2xl border px-4 py-3 text-left transition disabled:opacity-35 ${step === id ? "border-accent bg-accent/10" : "border-line bg-black/40 hover:border-line2"}`}
      data-cursor="hover"
    >
      <span className="hud-label">{label}</span>
      <span className="mt-1 truncate text-sm font-semibold" style={{ fontStretch: "112%" }}>{value}</span>
    </button>
  );

  return (
    <section className="relative h-[100svh] min-h-[720px] overflow-hidden bg-[#060608]">
      {/* stage */}
      <motion.div key={draft ? `${make}${model}${year}` : "empty"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="absolute inset-0">
        {draft ? (
          <MyCarScene forCar={draft} config={preview} className="h-full w-full" initial="profile" autoRotate={false} scrollZoom={false} />
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-[2px] w-[min(70vw,760px)] rounded-full bg-gradient-to-r from-transparent via-white/15 to-transparent" /><div className="mx-auto mt-3 h-24 w-[min(60vw,640px)] rounded-[50%] border border-white/[0.06]" />
            </div>
          </div>
        )}
      </motion.div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black via-black/70 to-transparent" />

      {/* title */}
      <div className="pointer-events-none absolute left-5 top-28 z-10 md:left-10">
        <div className="hud-label">{editingId ? "My garage · edit" : "My garage · add a car"}</div>
        <AnimatePresence mode="wait">
          <motion.h1 key={`${make}${model}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="font-display mt-2 text-[clamp(40px,6.5vw,104px)]">
            {make || "Pick"} <span className="text-accent">{model || (make ? "" : "your car")}</span>
          </motion.h1>
        </AnimatePresence>
        <div className="mt-2 text-sm text-white/60">{draft ? `${year}${trim ? ` · ${trim}` : ""}${color ? ` · ${color.name}` : ""}` : "Make, model, year, trim and colour — the 3D model follows every choice."}</div>
      </div>

      {/* specs */}
      {spec?.spec && !step && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass absolute right-5 top-28 z-10 hidden w-64 rounded-2xl p-4 text-xs md:right-10 lg:block">
          <div className="hud-label mb-2">Factory fitment {spec.source === "web" && <span className="text-warn">· from the web</span>}</div>
          {[
            ...(trimSpec?.hp ? [["Power", `${trimSpec.hp} hp${trimSpec.tq_lbft ? ` · ${trimSpec.tq_lbft} lb-ft` : ""}`], ["Engine", [trimSpec.disp_cc && `${(trimSpec.disp_cc / 1000).toFixed(1)} L`, trimSpec.cyl && `${trimSpec.layout === "V" ? "V" : trimSpec.layout === "flat" ? "F" : "I"}${trimSpec.cyl}`, trimSpec.aspiration].filter(Boolean).join(" ")], ["Drive", trimSpec.drive ?? "—"], ...(trimSpec.trans ? [["Gearbox", trimSpec.trans.split(" / ")[0]]] : []), ...(trimSpec.zero60_s ? [["0–60 mph", `${trimSpec.zero60_s} s`]] : [])] : []),
            ["Generation", cfg?.gen ?? spec.spec.gen],
            ["Bolt pattern", spec.spec.bolt],
            ["Center bore", `${spec.spec.centerBore} mm`],
            ["Factory wheel", `${spec.spec.oe.dia}x${spec.spec.oe.width} ET${spec.spec.oe.offset}`],
            ["Factory tire", spec.spec.oe.tire],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-line py-1.5 last:border-0"><span className="shrink-0 text-muted">{k}</span><span className="truncate text-right tabular-nums">{v}</span></div>
          ))}
        </motion.div>
      )}

      {/* my cars */}
      {garage.length > 0 && !step && (
        <div className="absolute left-5 top-[52%] z-10 hidden flex-col gap-2 md:left-10 md:flex">
          <div className="hud-label">My cars</div>
          {garage.map((g) => (
            <div key={g.id} className={`group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-xs transition ${editingId === g.id ? "bg-white text-black" : "bg-black/50 text-white/80 hairline hover:bg-white/10"}`}>
              <button onClick={() => { loadCar(g); switchCar(g.id!); }} className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full border border-white/20" style={{ background: g.color?.hex ?? "#333" }} />
                {g.year} {g.make} {g.model}
              </button>
              <button onClick={() => { if (confirm(`Remove ${g.year} ${g.make} ${g.model} from your garage?`)) { removeCar(g.id!); if (editingId === g.id) loadCar(undefined); } }} aria-label="Remove" className="opacity-0 transition group-hover:opacity-60 hover:!opacity-100"><Trash2 size={11} /></button>
            </div>
          ))}
          <button onClick={() => loadCar(undefined)} className="flex items-center gap-2 rounded-full bg-black/50 py-1.5 pl-1.5 pr-3 text-xs text-white/70 hairline hover:text-white">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-black"><Plus size={11} /></span> Add another car
          </button>
        </div>
      )}

      {/* option sheet */}
      <AnimatePresence>
        {step && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-x-3 bottom-[148px] z-20 border border-line bg-[#0c0d11]/[0.97] shadow-[0_30px_80px_rgba(0,0,0,.6)] backdrop-blur-xl mx-auto max-h-[46vh] max-w-5xl overflow-y-auto rounded-3xl p-4 md:inset-x-10">
            <div className="mb-3 flex items-center gap-2">
              {(step === "make" || step === "model") && (
                <label className="flex flex-1 items-center gap-2 rounded-full bg-white/5 px-3 py-2">
                  <Search size={13} className="text-muted" />
                  <input ref={(el) => el?.focus({ preventScroll: true })} value={q} onChange={(e) => setQ(e.target.value)} placeholder={step === "make" ? "Search makes" : `Search ${make} models`} className="w-full bg-transparent text-sm outline-none placeholder:text-dim" />
                </label>
              )}
              {step !== "make" && step !== "model" && <div className="hud-label flex-1">{step === "gen" ? `${make} ${model} · generation` : step === "year" ? `Model year${curGen ? ` · ${curGen.gen}` : ""}` : step === "trim" ? `${model} trims${cfg?.gen ? ` · ${cfg.gen}` : ""}` : cfgColours.length ? `${year} ${model} factory colours · ${cfgColours.length}` : `${make} colours`}</div>}
              <button onClick={() => setStep(null)} className="rounded-full p-2 text-muted hover:text-ink" aria-label="Close"><X size={15} /></button>
            </div>
            {step === "make" && (
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-7">
                {makes.map((m) => (
                  <button key={m} onClick={() => { setMake(m); setModel(""); setTrim(""); setColor(undefined); setQ(""); setStep("model"); }} className={`rounded-xl px-3 py-3 text-left text-sm transition ${make === m ? "bg-white text-black" : "bg-white/5 hover:bg-white/10"}`}>{m}</button>
                ))}
              </div>
            )}
            {step === "model" && (
              models === null ? (
                <div className="flex items-center gap-2 p-4 text-sm text-muted"><Loader2 size={14} className="animate-spin" /> Loading {year} {make} models…</div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
                  {modelList.map((m) => (
                    <button key={m} onClick={() => { setModel(m); setTrim(""); setColor(undefined); setQ(""); setStep("gen"); }} className={`flex flex-col items-start rounded-xl px-3 py-3 text-left text-sm transition ${model === m ? "bg-white text-black" : "bg-white/5 hover:bg-white/10"}`}>{m}{ourModels.includes(m) && <span className={`mt-0.5 text-[9.5px] ${model === m ? "text-black/50" : "text-accent"}`}>All generations · trims · colours</span>}</button>
                  ))}
                  {!modelList.length && <div className="col-span-full p-3 text-sm text-muted">No {year} {make} models match. Try another year.</div>}
                </div>
              )
            )}
            {step === "gen" && (
              gens === null ? (
                <div className="flex items-center gap-2 p-4 text-sm text-muted"><Loader2 size={14} className="animate-spin" /> Loading {model} generations…</div>
              ) : gens.length ? (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {gens.map((g) => {
                    const on = curGen?.year_from === g.year_from;
                    return (
                      <button key={g.year_from} onClick={() => { setYear(Math.min(g.year_to, Math.max(g.year_from, Math.min(2026, g.year_to)))); setTrim(""); setColor(undefined); setStep("year"); }} className={`rounded-2xl border p-4 text-left transition ${on ? "border-accent bg-accent/10" : "border-line bg-white/[0.03] hover:border-line2"}`}>
                        <div className="flex items-baseline justify-between gap-3"><span className="font-display text-xl">{g.gen}</span><span className="text-[12px] tabular-nums text-white/60">{g.year_from}–{g.year_to >= 2026 ? "today" : g.year_to}</span></div>
                        <div className="mt-1 text-[11.5px] text-white/50">{[g.chassis && g.chassis !== g.gen ? g.chassis : null, g.body].filter(Boolean).join(" · ")}</div>
                        <div className="mt-3 line-clamp-2 text-[11.5px] text-white/70">{g.trims.join(" · ")}</div>
                        <div className="mt-3 flex gap-3 text-[10.5px] text-white/45"><span>{g.trims.length} trims</span><span>{g.colours} colours</span><span className={g.hasModel ? "text-ok" : "text-warn"}>{g.hasModel ? "3D ready" : "3D coming"}</span></div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 text-sm text-muted">We don't hold generation data for the {make} {model} yet — we've noted it. <button onClick={() => setStep("year")} className="text-accent underline">Pick the model year instead</button></div>
              )
            )}
            {step === "year" && (
              <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9">
                {(curGen ? YEARS.filter((y) => y >= curGen.year_from && y <= curGen.year_to) : YEARS).map((y) => (
                  <button key={y} onClick={() => { setYear(y); setStep(trims.length ? "trim" : "color"); }} className={`rounded-xl py-3 text-sm tabular-nums transition ${year === y ? "bg-accent text-black" : "bg-white/5 hover:bg-white/10"}`}>{y}</button>
                ))}
              </div>
            )}
            {step === "trim" && (
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {trims.map((t) => {
                    const r = cfg?.trims.find((x) => x.name === t);
                    const on = trim === t;
                    return (
                      <button key={t} onClick={() => { setTrim(t); setStep("color"); }} className={`rounded-2xl border p-4 text-left transition ${on ? "border-accent bg-accent/10" : "border-line bg-white/[0.03] hover:border-line2"}`}>
                        <div className="flex items-baseline justify-between gap-2"><span className="text-[15px] font-semibold">{t}</span>{r?.distinct_body && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] uppercase tracking-wider text-white/70">Own bodywork</span>}</div>
                        {r?.price_usd ? <div className="mt-0.5 text-[11.5px] text-white/55">From ${r.price_usd.toLocaleString()}</div> : null}
                        <div className="mt-2 flex flex-wrap gap-1">{[r?.drive, r?.engine?.aspiration, r?.trans?.split(" / ")[0]].filter(Boolean).map((c) => <span key={c} className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] text-white/70">{c}</span>)}</div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          {[[r?.engine?.hp, "hp"], [r?.zero60_s, "s 0–60"], [r?.engine?.tq_lbft, "lb-ft"]].map(([v, l]) => <div key={String(l)}><div className="text-[17px] font-semibold tabular-nums">{v ?? "—"}</div><div className="text-[9.5px] text-white/45">{l}</div></div>)}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <input placeholder="Other trim…" defaultValue={trims.includes(trim) ? "" : trim} onBlur={(e) => e.target.value && setTrim(e.target.value)} className="rounded-full bg-white/5 px-4 py-2.5 text-sm outline-none placeholder:text-dim" />
                {vcfg === "loading" && <span className="flex items-center gap-2 px-2 text-xs text-muted"><Loader2 size={12} className="animate-spin" /> Loading every {model} trim…</span>}
              </div>
            )}
            {step === "color" && (
              <div className="space-y-3">
                {(() => {
                  const list = (paints.length ? paints : GENERIC_COLORS) as (CarColor & { extra?: number })[];
                  const groups: [string, (CarColor & { extra?: number })[]][] = [["Solid", list.filter((p) => p.finish === "gloss")], ["Metallic & pearl", list.filter((p) => p.finish === "metallic" || !p.finish)], ["Matte", list.filter((p) => p.finish === "matte")]].filter(([, l]) => (l as unknown[]).length) as [string, (CarColor & { extra?: number })[]][];
                  return groups.map(([g, l]) => (
                    <div key={g}>
                      <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-white/50">{g} <span className="rounded-full bg-white/10 px-1.5 text-[10px]">{l.length}</span></div>
                      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-9">
                        {l.map((p) => {
                          const on = color?.hex === p.hex && color?.name === p.name;
                          return (
                            <button key={p.name} onClick={() => setColor(p)} className="flex flex-col items-center gap-1.5" aria-pressed={on}>
                              <motion.span animate={{ scale: on ? 1.12 : 1 }} className={`block h-12 w-12 rounded-full border-2 ${on ? "border-accent" : "border-white/15"}`} style={{ background: p.finish === "matte" ? p.hex : `radial-gradient(circle at 30% 25%, #ffffff70, ${p.hex} 50%, #000 125%)` }} />
                              <span className="text-center text-[10px] leading-tight text-white/70">{p.name}</span>
                              <span className="text-[9px] text-white/40">{p.extra ? `+$${p.extra.toLocaleString()}` : "$0"}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ));
                })()}
                <label className="flex items-center gap-3 text-xs text-muted">
                  Not listed? <input type="color" value={color?.hex ?? "#333333"} onChange={(e) => setColor({ name: "Custom", hex: e.target.value, finish: "metallic" })} className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent" />
                </label>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* dock */}
      <div className="absolute inset-x-3 bottom-5 z-20 mx-auto max-w-5xl md:inset-x-10">
        <div className="glass flex flex-col gap-2 rounded-[26px] p-2 md:flex-row md:items-stretch">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
            <Card id="make" label="Make" value={make || "Choose"} />
            <Card id="model" label="Model" value={model || "Choose"} disabled={!make} />
            <Card id="gen" label="Generation" value={curGen?.gen ?? (gens?.length ? "Choose" : "—")} disabled={!model} />
            <Card id="year" label="Year" value={year} disabled={!model} />
            <Card id="trim" label="Trim" value={trim || "Optional"} disabled={!model} />
            <Card id="color" label="Colour" value={<span className="flex items-center gap-2">{color && <span className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: color.hex }} />}{color?.name ?? "Choose"}</span>} disabled={!model} />
          </div>
          <button disabled={!draft || saving} onClick={save} className="group flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-4 text-sm font-semibold text-black transition disabled:opacity-40" data-cursor="hover">
            {saving ? <Loader2 size={15} className="animate-spin" /> : editingId && garage.some((g) => g.id === editingId) ? <Check size={15} /> : <Plus size={15} />}
            {editingId && garage.some((g) => g.id === editingId) ? "Update my car" : "Add to my garage"}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-white/50">
          <button onClick={() => setVinOpen(true)} className="flex items-center gap-1.5 hover:text-white"><ScanLine size={12} /> Decode a VIN instead</button>
          {active && (
            <button onClick={() => router.push("/preview?tab=configure")} className="flex items-center gap-1.5 text-white/80 hover:text-white">Open {active.model} in the 3D Studio <ArrowRight size={12} /></button>
          )}
        </div>
      </div>

      <AnimatePresence>{vinOpen && <VinSheet onClose={() => setVinOpen(false)} onCar={(y, mk, md) => { setYear(y); setMake(mk); setModel(md); setVinOpen(false); setStep("color"); }} />}</AnimatePresence>
    </section>
  );
}

function VinSheet({ onClose, onCar }: { onClose: () => void; onCar: (y: number, make: string, model: string) => void }) {
  const [vin, setVin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setErr("");
    if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin)) return setErr("A VIN is 17 characters (no I, O or Q).");
    setBusy(true);
    try {
      const j = await fetch(`/api/vehicle?vin=${vin}`).then((r) => r.json());
      if (!j.make) throw new Error(j.error ?? "Not found");
      const mk = POPULAR_MAKES.find((m) => m.toLowerCase() === String(j.make).toLowerCase()) ?? String(j.make).toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase());
      onCar(j.year, mk, j.model);
    } catch (e) {
      setErr(String((e as Error).message));
    }
    setBusy(false);
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4 backdrop-blur" onClick={onClose}>
      <motion.div initial={{ y: 20 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-md rounded-3xl p-6">
        <div className="hud-label">Decode VIN</div>
        <input autoFocus value={vin} onChange={(e) => setVin(e.target.value.toUpperCase())} placeholder="17-character VIN" className="mt-3 w-full rounded-2xl bg-white/5 px-4 py-3 font-mono tracking-widest outline-none" maxLength={17} />
        {err && <div className="mt-2 text-xs text-bad">{err}</div>}
        <button onClick={go} disabled={busy} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-semibold text-black">{busy && <Loader2 size={14} className="animate-spin" />} Decode</button>
      </motion.div>
    </motion.div>
  );
}
