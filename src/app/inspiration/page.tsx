"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Box, Car, Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/catalog";
import { sourceKind } from "@/lib/ai-prompts";
import { BUILDS } from "@/lib/inspiration";
import { useSpec, useStore } from "@/lib/store";
import { BuildCard } from "@/components/BuildCard";
import { CaseCard, CaseDrawer, CaseItem, caseCost } from "@/components/CaseDrawer";
import { SketchfabEmbed, SfModel, useSketchfab } from "@/components/Sketchfab";
import { SectionHead, useHydrated } from "@/components/ui";

const STYLES = ["Track", "Stance", "OEM+", "Clean", "Show", "Off-road", "Daily"] as const;
const BUDGETS = [
  { id: "any", label: "Any budget", max: Infinity, min: 0 },
  { id: "2k", label: "Under $2k", max: 2000, min: 0 },
  { id: "5k", label: "Under $5k", max: 5000, min: 0 },
  { id: "10k", label: "Under $10k", max: 10000, min: 0 },
  { id: "10k+", label: "$10k+", max: Infinity, min: 10000 },
];

type ScopeCar = { make: string; model: string; label: string; mine?: boolean };

/** Which car's builds: one of my garage cars, any car in the library (searchable), or all cars. */
function CarScope({ value, onChange }: { value: ScopeCar | null; onChange: (v: ScopeCar | null) => void }) {
  const garage = useStore((s) => s.garage);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cars, setCars] = useState<{ make: string; model: string; n: number }[]>([]);
  useEffect(() => { if (open && !cars.length) fetch("/api/cases/cars").then((r) => r.json()).then((j) => setCars(j.cars ?? [])).catch(() => {}); }, [open, cars.length]);
  const ql = q.trim().toLowerCase();
  const hits = cars.filter((c) => !ql || `${c.make} ${c.model}`.toLowerCase().includes(ql)).slice(0, 12);
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-xs font-medium text-black" aria-haspopup="listbox" aria-expanded={open}>
        <Car size={13} /> {value ? value.label : "All cars"} <ChevronDown size={13} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute left-0 top-11 z-50 w-[320px] overflow-hidden rounded-2xl border border-line2 bg-[#111216] shadow-2xl">
              {garage.length > 0 && (
                <div className="border-b border-line p-2">
                  <div className="px-2 pb-1 pt-1 text-[10px] uppercase tracking-[0.2em] text-dim">My garage</div>
                  {garage.map((g) => {
                    const label = `${g.year} ${g.make} ${g.model}`;
                    const on = value?.mine && value.make === g.make && value.model === g.model;
                    return (
                      <button key={g.id ?? label} onClick={() => { onChange({ make: g.make, model: g.model, label, mine: true }); setOpen(false); }} className={`flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-sm hover:bg-white/5 ${on ? "text-accent" : ""}`}>
                        <span>{label}<span className="ml-1 text-xs text-dim">{g.trim}</span></span>{on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="p-2">
                <label className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                  <Search size={13} className="text-muted" />
                  <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any car — Supra, M4, 911…" className="w-full bg-transparent text-sm outline-none placeholder:text-dim" />
                </label>
                <div className="mt-1 max-h-64 overflow-y-auto">
                  <button onClick={() => { onChange(null); setOpen(false); }} className={`flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-sm hover:bg-white/5 ${!value ? "text-accent" : ""}`}>All cars {!value && <Check size={14} />}</button>
                  {hits.map((c) => (
                    <button key={`${c.make}|${c.model}`} onClick={() => { onChange({ make: c.make, model: c.model, label: `${c.make} ${c.model}` }); setOpen(false); }} className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-sm hover:bg-white/5">
                      <span>{c.make} {c.model}</span><span className="text-xs text-dim">{c.n} builds</span>
                    </button>
                  ))}
                  {ql && !hits.length && <div className="px-2 py-3 text-xs text-muted">No builds for “{q}” yet.</div>}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Inner() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const car = useStore((s) => s.car);
  const spec = useSpec();
  const [scope, setScope] = useState<ScopeCar | null | undefined>(undefined); // undefined until we know the user's car
  const [cat, setCat] = useState<Category | "all">((sp.get("cat") as Category) ?? "all");
  const [style, setStyle] = useState<string>(sp.get("style") ?? "all");
  const [budget, setBudget] = useState("any");
  const [src, setSrc] = useState("all");
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [open, setOpen] = useState<CaseItem | null>(null);
  const [sf, setSf] = useState<SfModel | null>(null);

  // default scope: my current car (unless the link asked for every car)
  useEffect(() => {
    if (!h || scope !== undefined) return;
    const mk = sp.get("make"), md = sp.get("model");
    if (mk && md) setScope({ make: mk, model: md, label: `${mk} ${md}` });
    else if (sp.get("scope") === "any" || !car) setScope(null);
    else setScope({ make: car.make, model: car.model, label: `${car.year} ${car.make} ${car.model}`, mine: true });
  }, [h, car, scope, sp]);

  useEffect(() => {
    if (scope === undefined) return;
    const p = new URLSearchParams();
    if (cat !== "all") p.set("cat", cat);
    if (style !== "all") p.set("style", style);
    if (scope && !scope.mine) { p.set("make", scope.make); p.set("model", scope.model); }
    if (!scope) p.set("scope", "any");
    if (q) p.set("q", q);
    router.replace(`/inspiration${p.size ? `?${p}` : ""}`, { scroll: false });
  }, [cat, style, scope, q, router]);

  const [lib, setLib] = useState<{ items: CaseItem[]; loading: boolean }>({ items: [], loading: true });
  useEffect(() => {
    if (scope === undefined) return;
    const p = new URLSearchParams({ limit: "60" });
    if (scope) { p.set("make", scope.make); p.set("model", scope.model); }
    if (cat !== "all") p.set("cat", cat);
    if (style !== "all") p.set("style", style);
    if (q) p.set("q", q);
    setLib((l) => ({ ...l, loading: true }));
    const t = setTimeout(() => {
      fetch(`/api/cases?${p}`).then((r) => r.json()).then((j) => setLib({ items: j.items ?? [], loading: false })).catch(() => setLib({ items: [], loading: false }));
    }, 150);
    return () => clearTimeout(t);
  }, [scope, cat, style, q]);

  const sfq = useSketchfab(scope ? `${scope.make} ${scope.model} kit` : null, scope ? [scope.model.split(" ")[0]] : []);

  const b = BUDGETS.find((x) => x.id === budget)!;
  const feed = useMemo(() => lib.items
    .filter((x) => src === "all" || sourceKind(x.url) === src)
    .filter((x) => {
      if (budget === "any") return true;
      const v = caseCost(x);
      return v !== null && v <= b.max && v >= b.min;
    }), [lib.items, budget, b, src]);

  const curated = useMemo(() => BUILDS.filter((x) => (!spec || x.vehicleId === spec.id) && (style === "all" || x.styles.includes(style as never)) && (budget === "any" || (x.reportedCost !== null && x.reportedCost <= b.max && x.reportedCost >= b.min))), [style, budget, b, spec]);
  const title = scope ? `${scope.mine ? "Real builds of your " : "Real "}${scope.model} ${scope.mine ? "" : "builds"}`.trim() : "Real builds, every car";

  if (!h) return <div className="h-screen" />;
  return (
    <>
      <section className="relative overflow-hidden px-5 pb-6 pt-32 md:px-10 md:pt-40">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,90,31,0.16),transparent)]" />
        <div className="relative mx-auto max-w-[1500px]">
          <div className="hud-label">Discover</div>
          <h1 className="mt-3 text-[32px] font-extrabold leading-[1.05] md:text-[46px]" style={{ fontStretch: "112%" }}>{title}</h1>
          <p className="mt-5 max-w-2xl text-[15px] text-muted">Hand-picked builds from wheel and aero makers&rsquo; galleries, tuner shops, owner forums and features — each with real photos and what was changed. Open one to see the parts, what that look costs on your car, and put it on your car in 3D.</p>
        </div>
      </section>

      {/* filter bar */}
      <div className="sticky top-[78px] z-30 px-3 md:px-10">
        <div className="mx-auto max-w-[1500px] space-y-2 rounded-[22px] border border-line bg-[#0e0f12] p-2 shadow-[0_12px_40px_rgba(0,0,0,.5)]">
          <div className="flex flex-wrap items-center gap-2">
            <CarScope value={scope ?? null} onChange={setScope} />
            <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-full bg-white/5 px-3 py-2">
              <Search size={13} className="text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={scope ? `Search ${scope.model} builds — brand, part, colour` : "Search builds — car, brand or part, e.g. Supra ADRO"} className="w-full bg-transparent text-xs outline-none placeholder:text-dim" />
              {q && <button onClick={() => setQ("")} aria-label="Clear search"><X size={12} /></button>}
            </label>
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className="rounded-full bg-white/5 px-3 py-2 text-xs outline-none" aria-label="Budget">
              {BUDGETS.map((x) => <option key={x.id} value={x.id} className="bg-bg">{x.label}</option>)}
            </select>
            <select value={src} onChange={(e) => setSrc(e.target.value)} className="rounded-full bg-white/5 px-3 py-2 text-xs outline-none" aria-label="Source">
              {[["all", "All sources"], ["maker", "Maker & tuner galleries"], ["forum", "Owner forums"], ["editorial", "Features"], ["video", "Videos"]].map(([id, l]) => <option key={id} value={id} className="bg-bg">{l}</option>)}
            </select>
          </div>
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            <SlidersHorizontal size={12} className="mx-2 shrink-0 text-dim" />
            {[{ id: "all", label: "All parts" }, ...CATEGORIES].map((c) => (
              <button key={c.id} onClick={() => setCat(c.id as Category | "all")} className="relative shrink-0 rounded-full px-3 py-1.5 text-xs">
                {cat === c.id && <motion.span layoutId="disc-cat" className="absolute inset-0 rounded-full bg-accent" />}
                <span className={`relative ${cat === c.id ? "text-black" : "text-muted hover:text-ink"}`}>{c.label}</span>
              </button>
            ))}
            <span className="mx-2 h-4 w-px shrink-0 bg-line2" />
            {["all", ...STYLES].map((s) => (
              <button key={s} onClick={() => setStyle(s)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs transition ${style === s ? "bg-white text-black" : "text-muted hover:text-ink"}`}>{s === "all" ? "Any style" : s}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1500px] space-y-20 px-5 pt-10 md:px-10">
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <div className="hud-label">{scope ? scope.label : "All cars"} · {lib.loading ? "…" : feed.length} builds</div>
              <div className="mt-1 text-sm text-muted">Tap a build for its parts, what it costs on your car, and to put it on your car in 3D.</div>
            </div>
          </div>
          {lib.loading && !feed.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-[22px] bg-white/[0.04]" />)}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {feed.map((c, i) => <CaseCard key={c.url} c={c} i={i} onOpen={setOpen} />)}
            </div>
          )}
          {!feed.length && !lib.loading && (
            <div className="rounded-3xl border border-line p-10 text-center text-sm text-muted">
              No builds match these filters yet. Try “All parts”, another style, or <button onClick={() => setScope(null)} className="text-accent underline-offset-2 hover:underline">all cars</button>.
            </div>
          )}
        </section>

        {scope && (sfq.items?.length ?? 0) > 0 && (
          <section>
            <SectionHead kicker="3D · modified versions" title="KITTED IN 3D" desc={`Community 3D models of modified ${scope.model}s. Spin them in full 3D.`} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {sfq.items!.slice(0, 8).map((m, i) => (
                <motion.button key={m.uid} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }} onClick={() => setSf(m)} className="group overflow-hidden rounded-3xl border border-line bg-bg2 text-left hover:border-line2">
                  <div className="relative aspect-video overflow-hidden">
                    {m.thumb && <img src={m.thumb} alt={m.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
                    <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px]"><Box size={10} /> 3D</span>
                  </div>
                  <div className="p-3">
                    <div className="truncate text-xs font-medium">{m.name}</div>
                    <div className="text-[10px] text-muted">by {m.user}</div>
                  </div>
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {curated.length > 0 && (
          <section>
            <SectionHead kicker="Ready-made looks" title="One-tap starters for your car" desc="Complete looks you can load straight onto your car in the 3D Studio." />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {curated.slice(0, 8).map((x) => <BuildCard key={x.id} b={x} mine={!!spec && spec.id === x.vehicleId} />)}
            </div>
          </section>
        )}

        {!car && (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-line p-10 text-center">
            <div className="text-2xl font-semibold" style={{ fontStretch: "112%" }}>Want builds of your exact car?</div>
            <Link href="/garage" className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-black">Add my car</Link>
          </div>
        )}
      </div>

      <CaseDrawer c={open} onClose={() => setOpen(null)} />
      <AnimatePresence>
        {sf && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur" onClick={() => setSf(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} onClick={(e) => e.stopPropagation()} className="relative h-[80vh] w-full max-w-6xl overflow-hidden rounded-3xl border border-line">
              <SketchfabEmbed m={sf} className="h-full w-full" />
              <button onClick={() => setSf(null)} className="absolute right-3 top-3 rounded-full bg-black/70 p-2" aria-label="Close"><X size={14} /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
