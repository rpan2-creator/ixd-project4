"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowRight, Box, Check, HelpCircle, Plus, Search, X } from "lucide-react";
import { usd } from "@/lib/build";
import { PlanItem, useStore } from "@/lib/store";
import { GLOSSARY } from "@/lib/glossary";
import { PartSheet, TABS, useTabItems, type Item, type Tab } from "@/components/StudioBar";
import { useHydrated } from "@/components/ui";

/* Parts: the same fitted library the Studio uses — only parts made for your exact car, with photos,
   prices, what they do, and one tap to see them on your car. */

const ASK: Record<string, string[]> = {
  wheels: ["Which front and rear sizes and offsets are you selling for my car?", "Do I need hub-centric rings or new lug bolts?", "Will it clear my factory brakes — and a big brake kit if I add one later?"],
  height: ["How much drop, and do I need an alignment or camber kit?", "Is the ride OK for daily driving?"],
  brakes: ["Minimum wheel size for this kit?", "Street or track pad compound?"],
  aero: ["Is this made for my exact year and bumper?", "Bolt-on, or drilling / adhesive?", "Pre-preg carbon, wet carbon or ABS?"],
  exhaust: ["Is it legal where I live (noise / emissions)?", "Does it drone at highway speed?", "Does it need a tune?"],
  engine: ["Does it need a tune to run properly?", "Is it emissions legal in my state?"],
  lighting: ["DOT / state legal?", "Plug-and-play or splicing?"],
  tint: ["Legal VLT for front side windows where I live?", "Ceramic or dyed film?"],
  interior: ["Airbag and sensor compatible?", "Lead time?"],
  paint: ["Wrap brand and warranty years?", "Door jambs included?"],
};
const TERMS: Record<string, string[]> = { wheels: ["diameter", "width", "offset", "bolt", "centerbore", "tiresize"], height: ["coilovers", "lowering", "alignment"], aero: ["splitter", "diffuser", "wing"], exhaust: ["catback"], engine: ["tune"], brakes: ["bbk"], tint: ["vlt"] };

function Inner() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const car = useStore((s) => s.car);
  const config = useStore((s) => s.config);
  const set = useStore((s) => s.set);
  const items = useStore((s) => s.items);
  const addItem = useStore((s) => s.addItem);
  const removeItem = useStore((s) => s.removeItem);
  const notify = useStore((s) => s.notify);
  const tabs = TABS.filter((t) => t.kind !== "fine");
  const [tabId, setTabId] = useState<string>(sp.get("tab") ?? (sp.get("cat") === "aero" ? "lip" : sp.get("cat")) ?? "wheels");
  const tab: Tab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const { items: all, hidden } = useTabItems(tab);
  const [brand, setBrand] = useState("All");
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [sort, setSort] = useState<"rec" | "low" | "high">("rec");
  const [open, setOpen] = useState<Item | null>(null);

  const base = useMemo(() => (all ?? []).filter((i) => i.fit === "fits"), [all]);
  const notFor = (all ?? []).filter((i) => i.fit !== "fits").length + hidden;
  const brands = useMemo(() => [...new Set(base.map((i) => i.brand))], [base]);
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const l = base.filter((i) => (brand === "All" || i.brand === brand) && (!ql || `${i.brand} ${i.name}`.toLowerCase().includes(ql)));
    if (sort === "low") return [...l].sort((a, b) => (a.low ?? 1e9) - (b.low ?? 1e9));
    if (sort === "high") return [...l].sort((a, b) => (b.low ?? 0) - (a.low ?? 0));
    return [...l].sort((a, b) => Number(!!(b.image || b.visual)) - Number(!!(a.image || a.visual)) || Number(!!b.low) - Number(!!a.low));
  }, [base, brand, q, sort]);
  const inPlan = (i: Item) => items.find((x) => x.name === `${i.brand} ${i.name}` || (i.url && x.url === i.url));
  const togglePlan = (i: Item) => {
    const ex = inPlan(i);
    if (ex) { removeItem(ex.id); notify("Removed from plan"); return; }
    addItem({ category: tab.cat, brand: i.brand, name: i.name, price_usd: i.low ?? null, price_text: i.low ? `${usd(i.low)}${i.high && i.high !== i.low ? `–${usd(i.high)}` : ""}` : null, url: i.url ?? "", retailer: i.url ? new URL(i.url).hostname.replace(/^www\./, "") : "", image: i.image ?? null, fitment: "listed", fitment_note: i.fitNote ?? "Listed for your car", source: "catalog" } as Omit<PlanItem, "id" | "addedAt">);
    notify(`${i.brand} ${i.name} added to your plan`);
  };
  const tryOn = (i: Item) => {
    if (!i.on(config)) set((c) => i.apply(c));
    router.push(`/preview?tab=configure&cat=${tab.cat}`);
  };

  if (!h) return <div className="h-screen" />;
  return (
    <>
      <section className="relative overflow-hidden px-5 pb-6 pt-32 md:px-10 md:pt-40">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,90,31,0.14),transparent)]" />
        <div className="relative mx-auto max-w-[1500px]">
          <div className="hud-label">Parts & fitment</div>
          <h1 className="mt-3 text-[32px] font-extrabold leading-[1.05] md:text-[46px]" style={{ fontStretch: "112%" }}>{car ? `Parts made for your ${car.model}` : "Parts for your car"}</h1>
          <p className="mt-5 max-w-2xl text-[15px] text-muted">
            {car ? <>Only parts listed for a <span className="text-ink">{car.year} {car.make} {car.model}{car.trim ? ` ${car.trim}` : ""}</span> — with photos, prices and what each one does. Tap one for specs and sound clips, or see it on your car in 3D.</> : <>Add your car and we&apos;ll show only the parts made for it. <Link href="/garage?new=1" className="text-accent">Add my car →</Link></>}
          </p>
        </div>
      </section>

      <div className="sticky top-[64px] z-30 px-3 pt-2 md:px-10">
        <div className="mx-auto max-w-[1500px] space-y-2 rounded-[22px] border border-line bg-[#0e0f12] p-2 shadow-[0_12px_40px_rgba(0,0,0,.5)]">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => { setTabId(t.id); setBrand("All"); }} className="relative shrink-0 rounded-full px-3 py-1.5 text-xs">
                {tab.id === t.id && <motion.span layoutId="parts-tab" className="absolute inset-0 rounded-full bg-accent" />}
                <span className={`relative ${tab.id === t.id ? "font-semibold text-black" : "text-muted hover:text-ink"}`}>{t.label}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-full bg-white/5 px-3 py-2">
              <Search size={13} className="text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tab.label.toLowerCase()} — brand or name`} className="w-full bg-transparent text-xs outline-none placeholder:text-dim" />
              {q && <button onClick={() => setQ("")} aria-label="Clear search"><X size={12} /></button>}
            </label>
            <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-full bg-white/5 px-3 py-2 text-xs outline-none" aria-label="Brand">
              {["All", ...brands].map((b) => <option key={b} value={b} className="bg-bg">{b === "All" ? `All brands (${brands.length})` : b}</option>)}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="rounded-full bg-white/5 px-3 py-2 text-xs outline-none" aria-label="Sort">
              <option value="rec" className="bg-bg">Recommended</option>
              <option value="low" className="bg-bg">Price: low to high</option>
              <option value="high" className="bg-bg">Price: high to low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-8 px-5 pt-8 md:px-10 xl:grid-cols-[1fr_300px]">
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div className="hud-label">{tab.label} · {all === null ? "…" : list.length} fit your car{notFor > 0 ? ` · ${notFor} not made for it, hidden` : ""}</div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {all === null && Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-[300px] animate-pulse rounded-2xl bg-white/[0.04]" />)}
            {all !== null && !list.length && (
              <div className="col-span-full rounded-3xl border border-dashed border-line2 p-10 text-center text-sm text-muted">
                {car ? `No ${tab.label.toLowerCase()} in our library is listed for this exact car yet.` : "Add your car to see parts that fit it."}
              </div>
            )}
            {list.map((i) => {
              const on = i.on(config);
              const planned = !!inPlan(i);
              return (
                <motion.div key={i.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`group flex flex-col overflow-hidden rounded-2xl border transition ${on ? "border-accent" : "border-line hover:border-line2"} bg-bg2`}>
                  <button onClick={() => setOpen(i)} className="relative flex h-[150px] items-center justify-center overflow-hidden bg-white text-left" aria-label={`Details: ${i.brand} ${i.name}`}>
                    {i.image ? <img src={i.image} alt={`${i.brand} ${i.name}`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain p-2 transition duration-500 group-hover:scale-105" /> : i.visual ?? <span className="px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-black/35">{i.brand}</span>}
                    <span className="absolute left-2 top-2 rounded-full bg-ok/90 px-1.5 py-0.5 text-[9px] font-semibold text-black">Fits your car</span>
                    {on && <span className="absolute right-2 top-2 flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-semibold text-black"><Check size={9} /> On car</span>}
                  </button>
                  <div className="flex flex-1 flex-col p-3">
                    <div className="truncate text-[10px] uppercase tracking-wider text-muted">{i.brand}</div>
                    <button onClick={() => setOpen(i)} className="line-clamp-2 min-h-[34px] text-left text-[13px] leading-tight hover:text-accent">{i.name}</button>
                    <div className="mt-1.5 font-mono text-[12.5px] tabular-nums text-accent2">{i.low ? `${usd(i.low)}${i.high && i.high !== i.low ? `–${usd(i.high)}` : ""}` : "Price at retailer"}</div>
                    {i.effect && <div className="mt-0.5 truncate text-[11px] text-ok/90">{i.effect}</div>}
                    <div className="mt-auto flex gap-1.5 pt-3">
                      <button onClick={() => tryOn(i)} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-white px-2 py-1.5 text-[11.5px] font-semibold text-black hover:bg-accent"><Box size={12} /> {on ? "View on car" : "Try on car"}</button>
                      <button onClick={() => togglePlan(i)} className={`flex items-center justify-center rounded-full px-2.5 py-1.5 text-[11.5px] ${planned ? "bg-ok text-black" : "hairline text-muted hover:text-ink"}`} aria-label={planned ? "Remove from plan" : "Add to plan"} title={planned ? "In your plan" : "Add to plan"}>{planned ? <Check size={12} /> : <Plus size={12} />}</button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        <aside className="space-y-4 xl:sticky xl:top-[200px] xl:self-start">
          <div className="rounded-3xl border border-line p-5">
            <div className="hud-label mb-2">Before you buy · {tab.label}</div>
            <ul className="space-y-2 text-[13px] text-muted">
              {(ASK[tab.cat] ?? ASK.aero).map((x) => <li key={x} className="flex gap-2"><HelpCircle size={14} className="mt-0.5 shrink-0 text-accent" />{x}</li>)}
            </ul>
          </div>
          {(TERMS[tab.cat] ?? []).filter((k) => GLOSSARY[k]).length > 0 && (
            <div className="rounded-3xl border border-line p-5">
              <div className="hud-label mb-2">Terms, in plain English</div>
              <dl className="space-y-2.5 text-[12.5px]">
                {(TERMS[tab.cat] ?? []).filter((k) => GLOSSARY[k]).map((k) => (
                  <div key={k}><dt className="font-semibold text-ink">{GLOSSARY[k].term}</dt><dd className="mt-0.5 text-muted">{GLOSSARY[k].short}</dd></div>
                ))}
              </dl>
            </div>
          )}
          <Link href="/cost" className="group flex items-center justify-between rounded-3xl border border-line p-5 hover:border-line2">
            <span><span className="hud-label block">Your plan</span><span className="mt-1 block text-sm">{items.length} saved part{items.length === 1 ? "" : "s"} · see the full quote</span></span>
            <ArrowRight size={16} className="text-muted transition group-hover:translate-x-1 group-hover:text-accent" />
          </Link>
        </aside>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] flex items-start justify-end bg-black/50 p-3 pt-24 backdrop-blur-sm md:p-6 md:pt-24" onClick={() => setOpen(null)}>
            <div className="flex max-h-full w-full justify-end md:w-auto" onClick={(e) => e.stopPropagation()}>
              <PartSheet item={open} tab={tab} config={config} set={set} onClose={() => setOpen(null)} />
            </div>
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
