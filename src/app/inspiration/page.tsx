"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Box, Car, Loader2, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/catalog";
import { sourceKind } from "@/lib/ai-prompts";
import { BUILDS } from "@/lib/inspiration";
import { useSpec, useStore } from "@/lib/store";
import { useAi, youtubeSearch } from "@/lib/useAi";
import { BuildCard } from "@/components/BuildCard";
import { CaseCard, CaseDrawer, CaseItem, caseCost } from "@/components/CaseDrawer";
import { KeyNotice, Searching, YouTube } from "@/components/LiveBits";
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
const VIDEO_TOPIC: Partial<Record<Category, string>> = { exhaust: "exhaust sound clip comparison", wheels: "aftermarket wheels fitment walkaround", aero: "carbon body kit install before after", height: "lowered on coilovers", paint: "wrap color change before after", lighting: "smoked tail lights before after", interior: "interior upgrade", brakes: "big brake kit install", tires: "tire review", tint: "window tint before after" };

function Inner() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const car = useStore((s) => s.car);
  const spec = useSpec();
  const [scope, setScope] = useState<"mine" | "any">(sp.get("scope") === "any" ? "any" : "mine");
  const [cat, setCat] = useState<Category | "all">((sp.get("cat") as Category) ?? "all");
  const [style, setStyle] = useState<string>(sp.get("style") ?? "all");
  const [budget, setBudget] = useState("any");
  const [src, setSrc] = useState("all");
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [open, setOpen] = useState<CaseItem | null>(null);
  const [sf, setSf] = useState<SfModel | null>(null);
  const [textOnly, setTextOnly] = useState(false);
  const mine = scope === "mine" && !!car;

  useEffect(() => {
    const p = new URLSearchParams();
    if (cat !== "all") p.set("cat", cat);
    if (style !== "all") p.set("style", style);
    if (scope === "any") p.set("scope", "any");
    if (q) p.set("q", q);
    router.replace(`/inspiration${p.size ? `?${p}` : ""}`, { scroll: false });
  }, [cat, style, scope, q, router]);

  // library (everything people have searched before)
  const [lib, setLib] = useState<{ items: CaseItem[]; loading: boolean }>({ items: [], loading: true });
  useEffect(() => {
    const p = new URLSearchParams({ limit: "48" });
    if (mine) {
      p.set("make", car!.make);
      p.set("model", car!.model);
    }
    if (cat !== "all") p.set("cat", cat);
    if (style !== "all") p.set("style", style);
    if (q) p.set("q", q);
    setLib((l) => ({ ...l, loading: true }));
    const t = setTimeout(() => {
      fetch(`/api/cases?${p}`).then((r) => r.json()).then((j) => setLib({ items: j.items ?? [], loading: false })).catch(() => setLib({ items: [], loading: false }));
    }, 200);
    return () => clearTimeout(t);
  }, [mine, car, cat, style, q]);

  // live web search for my exact car (fills the library too)
  const carBody = mine ? { year: car!.year, make: car!.make, model: car!.model, trim: car!.trim, gen: spec?.gen } : null;
  const live = useAi<CaseItem>("/api/ai/cases", carBody ? { car: carBody, category: cat === "all" ? "all" : cat } : null, [cat, carBody?.model, carBody?.year]);
  const videos = useAi<{ id: string; title: string }>("/api/ai/videos", carBody && cat !== "all" ? { car: carBody, topic: VIDEO_TOPIC[cat] } : null, [cat, carBody?.model]);
  const sfq = useSketchfab(mine ? `${car!.make} ${car!.model} kit` : null, mine ? [car!.model.split(" ")[0]] : []);

  const b = BUDGETS.find((x) => x.id === budget)!;
  const feed = useMemo(() => {
    const seen = new Set<string>();
    const all = [...live.items.map((x) => ({ ...x, make: x.make ?? car?.make, model: x.model ?? car?.model, year: x.year ?? car?.year })), ...lib.items];
    return all
      .filter((x) => (seen.has(x.url) ? false : (seen.add(x.url), true)))
      .filter((x) => textOnly || x.image || x.video_id)
      .filter((x) => src === "all" || sourceKind(x.url) === src)
      .filter((x) => style === "all" || !x.styles?.length || x.styles.includes(style))
      .filter((x) => {
        if (budget === "any") return true;
        const v = caseCost(x);
        return v !== null && v <= b.max && v >= b.min;
      })
      .sort((p, r) => Number(!!(r.image || r.video_id)) - Number(!!(p.image || p.video_id)));
  }, [live.items, lib.items, style, budget, b, car, textOnly, src]);

  const curated = useMemo(() => BUILDS.filter((x) => (!spec || x.vehicleId === spec.id) && (style === "all" || x.styles.includes(style as never)) && (budget === "any" || (x.reportedCost !== null && x.reportedCost <= b.max && x.reportedCost >= b.min))), [style, budget, b, spec]);

  if (!h) return <div className="h-screen" />;
  return (
    <>
      <section className="relative overflow-hidden px-5 pb-6 pt-32 md:px-10 md:pt-40">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,90,31,0.16),transparent)]" />
        <div className="relative mx-auto max-w-[1500px]">
          <div className="hud-label">Discover</div>
          <h1 className="mt-3 text-[32px] font-extrabold leading-[1.05] md:text-[46px]" style={{ fontStretch: "112%" }}>Real builds of your car</h1>
          <p className="mt-5 max-w-xl text-[15px] text-muted">Pulled live from wheel and aero makers&rsquo; own galleries, tuner shops and the owner forums for your model — photos, part lists and what it cost. Open any build and put it on your own car in 3D.</p>
        </div>
      </section>

      {/* filter bar */}
      <div className="sticky top-[78px] z-30 px-3 md:px-10">
        <div className="mx-auto max-w-[1500px] space-y-2 rounded-[22px] border border-line bg-[#0e0f12] p-2 shadow-[0_12px_40px_rgba(0,0,0,.5)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full bg-white/5 p-1">
              <button onClick={() => (car ? setScope("mine") : router.push("/garage"))} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${mine ? "bg-white text-black" : "text-muted"}`}>
                <Car size={12} /> {car ? `My ${car.model}` : "Add my car"}
              </button>
              <button onClick={() => setScope("any")} className={`rounded-full px-3 py-1.5 text-xs ${!mine ? "bg-white text-black" : "text-muted"}`}>Any car</button>
            </div>
            <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-full bg-white/5 px-3 py-1.5">
              <Search size={13} className="text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={mine ? "Search within these builds" : "Search any car, part or brand — e.g. Supra ADRO, Civic Volk"} className="w-full bg-transparent text-xs outline-none placeholder:text-dim" />
              {q && <button onClick={() => setQ("")} aria-label="Clear"><X size={12} /></button>}
            </label>
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className="rounded-full bg-white/5 px-3 py-2 text-xs outline-none" aria-label="Budget">
              {BUDGETS.map((x) => <option key={x.id} value={x.id} className="bg-bg">{x.label}</option>)}
            </select>
            <select value={src} onChange={(e) => setSrc(e.target.value)} className="rounded-full bg-white/5 px-3 py-2 text-xs outline-none" aria-label="Source">
              {[["all", "All sources"], ["maker", "Maker & tuner galleries"], ["forum", "Owner forums"], ["editorial", "Features"], ["video", "Videos"]].map(([id, l]) => <option key={id} value={id} className="bg-bg">{l}</option>)}
            </select>
            {mine && (
              <button onClick={live.reload} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-muted hairline hover:text-ink" title="Search the web again">
                {live.loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} Live search
              </button>
            )}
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
              <div className="hud-label">{mine ? `${car!.year} ${car!.make} ${car!.model}` : "All cars"} · {feed.length} builds</div>
              <div className="mt-1 text-sm text-muted">Tap a build to see the parts, cost and put it on your car.</div>
            </div>
          </div>
          {live.needsKey && mine && <KeyNotice what="builds" links={[]} />}
          {live.loading && !feed.length && <Searching label={`Searching the web for ${car?.model ?? ""} builds…`} />}
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4 [&>*]:mb-4 [&>*]:break-inside-avoid">
            {feed.map((c, i) => <CaseCard key={c.url} c={c} i={i} onOpen={setOpen} />)}
          </div>
          {!feed.length && !live.loading && !lib.loading && (
            <div className="rounded-3xl border border-line p-10 text-center text-sm text-muted">
              No builds match these filters yet. {mine ? "Try “All parts” or a different style." : "Pick your car to search the web for builds of it."}
            </div>
          )}
          <button onClick={() => setTextOnly((v) => !v)} className="mt-4 text-xs text-muted hover:text-ink">{textOnly ? "Hide builds without photos" : "Also show builds without photos (forum threads, articles)"}</button>
          {live.loading && feed.length > 0 && <div className="mt-4 flex items-center gap-2 text-xs text-muted"><Loader2 size={12} className="animate-spin" /> Searching the web for more {car?.model} builds…</div>}
        </section>

        {mine && cat !== "all" && (
          <section>
            <SectionHead kicker={`Videos · ${CATEGORIES.find((x) => x.id === cat)?.label}`} title={cat === "exhaust" ? "HEAR IT FIRST" : "SEE IT MOVING"} desc={cat === "exhaust" ? "Sound clips of exhausts on your model — headphones on." : "Walkarounds, installs and before/after clips of your model."} />
            {videos.needsKey ? (
              <KeyNotice what="videos" links={[{ label: "Search YouTube", href: youtubeSearch(`${car!.year} ${car!.make} ${car!.model} ${VIDEO_TOPIC[cat] ?? ""}`) }]} />
            ) : videos.loading ? (
              <Searching label="Finding videos…" />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {videos.items.map((v) => <YouTube key={v.id} id={v.id} title={v.title} />)}
              </div>
            )}
          </section>
        )}

        {mine && (sfq.items?.length ?? 0) > 0 && (
          <section>
            <SectionHead kicker="3D · modified versions" title="KITTED IN 3D" desc={`Community 3D models of modified ${car!.model}s. Spin them in full 3D.`} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {sfq.items!.slice(0, 8).map((m, i) => (
                <motion.button key={m.uid} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }} onClick={() => setSf(m)} className="group overflow-hidden rounded-3xl border border-line bg-bg2 text-left hover:border-line2">
                  <div className="relative aspect-video overflow-hidden">
                    {m.thumb && <img src={m.thumb} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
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
            <div className="font-display text-2xl">Want builds of your exact car?</div>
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
