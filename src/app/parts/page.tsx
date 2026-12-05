"use client";
import { AnimatePresence, motion } from "framer-motion";
import { PartSheet } from "@/components/PartSheet";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Box, Check, Columns2, ExternalLink, HelpCircle, Loader2, Plus, Sparkles, X } from "lucide-react";
import { CATEGORIES, Category, WHEELS, ebayUrl, searchUrl } from "@/lib/catalog";
import { BuildConfig, lineItems, usd } from "@/lib/build";
import { PlanItem, useSpec, useStore } from "@/lib/store";
import { useAi } from "@/lib/useAi";
import { GLOSSARY } from "@/lib/glossary";
import { ErrorBox, KeyNotice, Searching, SourceLink } from "@/components/LiveBits";
import { FitBadge, PageHero, useHydrated } from "@/components/ui";

type Product = { brand: string; name: string; subcategory: string; price_usd: number | null; price_text: string | null; retailer: string; url: string; fitment: "listed" | "universal" | "unclear"; fitment_note: string; specs: Record<string, string>; highlight: string; image?: string | null };

const FITMENT_UI = {
  listed: { label: "Listed for your car", c: "var(--ok)" },
  universal: { label: "Universal — confirm", c: "var(--warn)" },
  unclear: { label: "Fitment unclear", c: "var(--warn)" },
} as const;

const ASK: Partial<Record<Category, string[]>> = {
  wheels: ["Exact bolt pattern, offset and center bore for my car?", "Will it clear my brake calipers?", "Do I need hub rings or new lug nuts?"],
  tires: ["Is this size within ±3% of factory overall diameter?", "Load and speed rating vs factory?"],
  aero: ["Is this part made for my exact year and bumper?", "Bolt-on, or drilling/adhesive?", "Real carbon (pre-preg/wet) or carbon-look?"],
  exhaust: ["Is it legal for my state (noise / emissions)?", "Does it drone at highway speed?", "Does it need a tune?"],
  height: ["How much drop, and will I need an alignment / camber kit?", "Is ride quality OK daily?"],
  paint: ["Wrap brand and warranty years?", "Door jambs included?"],
  lighting: ["DOT / state legal?", "Plug-and-play or splicing?"],
  interior: ["Airbag compatibility?", "Lead time?"],
  brakes: ["Minimum wheel size for this kit?", "Pad compound for street vs track?"],
  tint: ["Legal VLT in my state?", "Ceramic or dyed film?"],
};

function conflicts(cat: Category, mods: string[]) {
  const m = mods.map((x) => x.toLowerCase());
  const out: string[] = [];
  if (cat === "height" && m.some((x) => /spring|coilover|air|lower/.test(x))) out.push(`You already have ${mods.find((x) => /spring|coilover|air|lower/i.test(x))} — this would replace it.`);
  if (cat === "wheels" && m.some((x) => /spring|coilover|air|lower/.test(x))) out.push("Your car is lowered — confirm fender clearance with any new wheel/tire size.");
  if (cat === "exhaust" && m.some((x) => /exhaust/.test(x))) out.push("You already have an aftermarket exhaust — check the new system isn't incompatible with it (e.g. mid-pipe).");
  if (cat === "brakes" && m.some((x) => /wheel/.test(x))) out.push("You have aftermarket wheels — check big-brake kit spoke clearance.");
  return out;
}

function Inner() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const car = useStore((s) => s.car);
  const goals = useStore((s) => s.goals);
  const config = useStore((s) => s.config);
  const items = useStore((s) => s.items);
  const addItem = useStore((s) => s.addItem);
  const removeItem = useStore((s) => s.removeItem);
  const notify = useStore((s) => s.notify);
  const spec = useSpec();
  const cats = goals.categories.length ? goals.categories : (["wheels", "exhaust", "aero"] as Category[]);
  const [cat, setCat] = useState<Category>((sp.get("cat") as Category) ?? cats[0]);
  const [cmp, setCmp] = useState<Product[]>([]);
  const carBody = car ? { year: car.year, make: car.make, model: car.model, trim: car.trim } : null;
  const live = useAi<Product>("/api/ai/parts", carBody ? { car: carBody, category: cat } : null, [cat]);
  const mine = useMemo(() => lineItems(config, spec, car?.trim).filter((l) => l.cat === cat || (cat === "wheels" && l.cat === "tires")), [config, spec, car, cat]);
  const label = CATEGORIES.find((c) => c.id === cat)?.label ?? cat;
  const conf = conflicts(cat, car?.mods ?? []);

  if (!h) return <div className="h-screen" />;
  const inPlan = (p: Product) => items.find((i) => i.url === p.url);
  const add = (p: Product) => {
    const ex = inPlan(p);
    if (ex) {
      removeItem(ex.id);
      notify("Removed from plan");
      return;
    }
    addItem({ category: cat, brand: p.brand, name: p.name, price_usd: p.price_usd, price_text: p.price_text, url: p.url, retailer: p.retailer, image: p.image, fitment: p.fitment, fitment_note: p.fitment_note, source: "web" } as Omit<PlanItem, "id" | "addedAt">);
    notify(`${p.brand} ${p.name} added to plan`);
  };
  const specKeys = Array.from(new Set(cmp.flatMap((p) => Object.keys(p.specs ?? {})))).slice(0, 8);

  return (
    <>
      <PageHero kicker="Parts & fitment" title="Parts for your car" desc="Real products for your exact car, found live with prices and the retailer's fitment claim. Compare side by side, then add to your plan. Terms are explained in plain English.">
        {!car && (
          <Link href="/garage" className="mt-6 inline-flex items-center gap-2 rounded-full bg-warn/10 px-4 py-2 text-sm text-warn">
            Add your car to get car-specific parts →
          </Link>
        )}
      </PageHero>
      <div className="mx-auto max-w-[1500px] space-y-10 px-5 md:px-10">
        <div className="glass sticky top-[68px] z-30 flex flex-wrap items-center gap-1 rounded-2xl p-2">
          {CATEGORIES.map((x) => x.id).map((c) => (
            <button key={c} onClick={() => { setCat(c); setCmp([]); }} className="relative rounded-full px-4 py-2 text-sm">
              {cat === c && <motion.span layoutId="parts-tab" className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${cat === c ? "text-black" : "text-muted"}`}>
                {CATEGORIES.find((x) => x.id === c)?.label}
                {items.filter((i) => i.category === c).length > 0 && <span className="ml-1 font-mono text-[10px] text-accent">{items.filter((i) => i.category === c).length}</span>}
              </span>
            </button>
          ))}
          <Link href="/goals" className="ml-auto px-3 text-xs text-muted hover:text-ink">
            Edit goals
          </Link>
        </div>

        {conf.length > 0 && (
          <div className="rounded-2xl border border-warn/30 bg-warn/5 p-4 text-sm text-warn">
            {conf.map((c) => (
              <div key={c} className="flex items-start gap-2">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {c}
              </div>
            ))}
          </div>
        )}

        <DbParts cat={cat} vehicle={car ? `${car.make} ${car.model}` : ""} bolt={spec?.bolt} dia={spec ? `${spec.diaRange[0]}-${spec.diaRange[1]}` : undefined} />

        {mine.length > 0 && (
          <section>
            <div className="hud-label mb-3">From your 3D preview</div>
            <div className="grid gap-3 md:grid-cols-2">
              {mine.map((l) => (
                <div key={l.name} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-4">
                  <div className="min-w-0">
                    <div className="text-sm">{l.name}</div>
                    <div className="truncate font-mono text-[11px] text-muted">{l.detail}</div>
                    <div className="mt-1 flex gap-2">
                      {l.buy && <a href={searchUrl(l.buy)} target="_blank" rel="noopener noreferrer sponsored" className="text-[11px] text-accent">Shop →</a>}
                      {l.buy && <a href={ebayUrl(l.buy)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-muted">Used →</a>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs">{usd(l.low)}–{usd(l.high)}</div>
                    <FitBadge status={l.fit} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="hud-label">Live · {label}</div>
              <h2 className="font-display text-2xl">{car ? `FOR YOUR ${car.model.toUpperCase()}` : "PARTS"}</h2>
            </div>
            {live.items.length > 0 && (
              <button onClick={live.reload} className="text-xs text-muted hover:text-ink">
                Refresh prices
              </button>
            )}
          </div>
          {!car ? null : live.needsKey ? (
            <KeyNotice what="parts" links={[{ label: "Google Shopping", href: searchUrl(`${car.year} ${car.make} ${car.model} ${label}`) }, { label: "eBay Motors", href: ebayUrl(`${car.year} ${car.make} ${car.model} ${label}`) }]} />
          ) : live.loading ? (
            <Searching label={`Searching retailers for ${car.model} ${label.toLowerCase()}…`} />
          ) : live.error ? (
            <ErrorBox error={live.error} onRetry={live.reload} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {live.items.map((p, i) => {
                const f = FITMENT_UI[p.fitment] ?? FITMENT_UI.unclear;
                const added = !!inPlan(p);
                const inCmp = cmp.some((x) => x.url === p.url);
                return (
                  <motion.article key={p.url} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className={`flex flex-col overflow-hidden rounded-3xl border bg-bg2 transition ${added ? "border-ok/50" : "border-line hover:border-line2"}`}>
                    <div className="flex gap-4 p-4">
                      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-white">
                        {p.image ? <img src={p.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-contain" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} /> : <div className="flex h-full items-center justify-center bg-white/5 text-[10px] text-dim">{p.retailer}</div>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] text-muted">{p.brand} · {p.subcategory}</div>
                        <div className="line-clamp-2 text-sm font-medium">{p.name}</div>
                        <div className="mt-1 font-mono text-lg">{p.price_usd ? usd(p.price_usd) : <span className="text-sm text-muted">{p.price_text ?? "See retailer"}</span>}</div>
                        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px]" style={{ color: f.c, borderColor: `color-mix(in srgb, ${f.c} 40%, transparent)` }}>
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: f.c }} /> {f.label}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 space-y-2 px-4 text-xs">
                      {p.highlight && <p className="text-muted">{p.highlight}</p>}
                      {p.fitment_note && <p className="text-dim">Fit: {p.fitment_note}</p>}
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(p.specs ?? {}).slice(0, 5).map(([k, v]) => (
                          <span key={k} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px]">
                            <ExplainKey k={k} context={`${p.brand} ${p.name} for ${car.year} ${car.make} ${car.model}`} />: {v}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-line p-3">
                      <SourceLink url={p.url} label={`${p.retailer} ↗`} />
                      <div className="flex gap-1.5">
                        <button onClick={() => setCmp((l) => (inCmp ? l.filter((x) => x.url !== p.url) : [...l, p].slice(-4)))} className={`rounded-full px-3 py-1.5 text-[11px] ${inCmp ? "bg-white text-black" : "hairline"}`}>
                          <Columns2 size={11} className="mr-1 inline" /> Compare
                        </button>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => add(p)} className={`rounded-full px-3 py-1.5 text-[11px] font-medium ${added ? "bg-ok text-black" : "bg-accent text-black"}`}>
                          {added ? <><Check size={11} className="mr-1 inline" />In plan</> : <><Plus size={11} className="mr-1 inline" />Add</>}
                        </motion.button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
              {!live.items.length && <div className="col-span-full rounded-3xl border border-line p-10 text-center text-sm text-muted">No products found — try Refresh, or another category.</div>}
            </div>
          )}
          <p className="mt-3 text-[11px] text-dim">&ldquo;Listed for your car&rdquo; means the retailer lists fitment for your model — confirm with them before ordering. Prices as shown on the source page at search time.</p>
        </section>

        <section className="rounded-3xl border border-line p-6">
          <div className="hud-label mb-3">Ask before you buy · {label}</div>
          <ul className="grid gap-2 text-sm md:grid-cols-3">
            {(ASK[cat] ?? []).map((q) => (
              <li key={q} className="flex gap-2">
                <HelpCircle size={14} className="mt-0.5 shrink-0 text-accent2" /> {q}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap justify-between gap-3">
          <button onClick={() => router.push("/preview?tab=configure&cat=" + cat)} className="flex items-center gap-2 rounded-full px-5 py-3 text-sm hairline">
            <Box size={14} /> See it in 3D
          </button>
          <button onClick={() => router.push("/cost")} className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black">
            See total cost <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {cmp.length > 1 && (
          <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} transition={{ type: "spring", stiffness: 240, damping: 28 }} className="glass fixed inset-x-3 bottom-24 z-40 mx-auto max-h-[60vh] max-w-5xl overflow-auto rounded-3xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="hud-label">Compare {cmp.length} {label.toLowerCase()}</div>
              <button onClick={() => setCmp([])} className="rounded-full p-1 hairline" aria-label="Close">
                <X size={12} />
              </button>
            </div>
            <div className="grid gap-px overflow-hidden rounded-2xl bg-line text-xs" style={{ gridTemplateColumns: `120px repeat(${cmp.length}, minmax(140px, 1fr))` }}>
              <div className="bg-bg2 p-2" />
              {cmp.map((p) => (
                <div key={p.url} className="bg-bg2 p-2 font-medium">
                  {p.brand} {p.name}
                </div>
              ))}
              {[
                ["Price", (p: Product) => (p.price_usd ? usd(p.price_usd) : p.price_text ?? "—")],
                ["Retailer", (p: Product) => p.retailer],
                ["Fitment", (p: Product) => FITMENT_UI[p.fitment]?.label ?? "—"],
                ...specKeys.map((k) => [k, (p: Product) => p.specs?.[k] ?? "—"] as const),
              ].map(([k, f]) => (
                <div key={k as string} className="contents">
                  <div className="bg-bg2 p-2 text-muted">{k as string}</div>
                  {cmp.map((p) => {
                    const val = (f as (p: Product) => string)(p);
                    const cheapest = k === "Price" && p.price_usd && p.price_usd === Math.min(...cmp.filter((x) => x.price_usd).map((x) => x.price_usd!));
                    return (
                      <div key={p.url} className={`bg-bg2 p-2 ${cheapest ? "text-ok" : ""}`}>
                        {val}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function ExplainKey({ k, context }: { k: string; context: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const local = Object.values(GLOSSARY).find((g) => g.term.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(g.term.split(" ")[0].toLowerCase()));
  return (
    <span className="relative">
      <button
        onClick={async () => {
          setOpen((o) => !o);
          if (text || local) return;
          setLoading(true);
          const r = await fetch("/api/ai/explain", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ term: k, context }) }).then((r) => r.json()).catch(() => ({}));
          setText(r.text ?? (r.needsKey ? "Add ANTHROPIC_API_KEY to get AI explanations." : "No explanation available."));
          setLoading(false);
        }}
        className="border-b border-dashed border-white/30 text-muted hover:text-ink"
      >
        {k}
      </button>
      {open && (
        <span className="glass absolute bottom-full left-0 z-50 mb-2 block w-64 rounded-xl p-3 text-left text-[11px] leading-relaxed text-ink shadow-2xl">
          <span className="mb-1 flex items-center gap-1 text-fuchsia-300">
            <Sparkles size={10} /> {local ? "Glossary" : "AI explanation"}
          </span>
          {loading ? <Loader2 size={12} className="animate-spin" /> : local ? <>{local.short} {local.long} <span className="mt-1 block text-accent2">Ask: {local.ask}</span></> : text}
        </span>
      )}
    </span>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}




/* Everything in the OFFSET parts database for this category: brand catalog + parts found live for this car. */
type DbPart = { fit?: "fits" | "check" | "no"; specs?: { sheet?: { performance?: { k: string; v: string }[]; install?: { hours: string; difficulty: string } } } | null; id: string; category: string; brand: string; name: string; line: string | null; price_from: number | null; price_to: number | null; price_note: string | null; url: string | null; image: string | null; vehicle: string | null; source: string; render: { design?: string; slot?: string; wing?: string } };
function DbParts({ cat, vehicle, bolt, dia }: { cat: Category; vehicle: string; bolt?: string; dia?: string }) {
  const [all, setAll] = useState(false);
  const [d, setD] = useState<{ items: DbPart[]; total: number; hidden?: number } | null>(null);
  const [brand, setBrand] = useState("All");
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<DbPart | null>(null);
  const addPlan = useStore((s) => s.addItem);
  const notify = useStore((s) => s.notify);
  const set = useStore((s) => s.set);
  const router = useRouter();
  useEffect(() => {
    setD(null);
    setBrand("All");
    fetch(`/api/parts?cat=${cat}${vehicle ? `&vehicle=${encodeURIComponent(vehicle)}` : ""}${bolt ? `&bolt=${encodeURIComponent(bolt)}` : ""}${dia ? `&dia=${dia}` : ""}${all ? "&all=1" : ""}&limit=400`).then((r) => r.json()).then(setD).catch(() => setD({ items: [], total: 0 }));
  }, [cat, vehicle, bolt, dia, all]);
  if (!d?.items.length) return null;
  const brands = [...new Set(d.items.map((p) => p.brand))];
  const list = d.items.filter((p) => brand === "All" || p.brand === brand);
  const try3d = (p: DbPart) => {
    const w = WHEELS.find((x) => x.id === p.id);
    if (cat === "wheels" && w) set((c) => ({ ...c, wheel: { id: w.id, dia: w.sizes.includes(c.wheel?.dia ?? 0) ? c.wheel!.dia : w.sizes[Math.floor(w.sizes.length / 2)], finish: w.finishes[0].id }, tire: c.tire ?? "michelin-ps4s" }));
    else if (cat === "aero" && p.render?.slot) {
      const slot = p.render.slot as "lip" | "skirts" | "diffuser" | "wing";
      set((c) => ({ ...c, aero: { ...c.aero, picks: { ...(c.aero.picks ?? {}), [slot]: p.id }, ...(slot === "wing" ? { wing: (p.render.wing ?? "gtwing") as BuildConfig["aero"]["wing"] } : { [slot]: true }) } }));
    } else return;
    router.push("/preview?tab=configure");
  };
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="hud-label">{vehicle ? `For your ${vehicle}` : "All parts"} · {list.length} shown · {d.total.toLocaleString()} in the database</div>
          {vehicle && <button onClick={() => setAll((x) => !x)} className="mt-1 text-[11px] text-accent hover:underline">{all ? "Hide parts that don't fit" : d.hidden ? `Show ${d.hidden} parts that don't fit` : ""}</button>}
          <div className="text-xs text-muted">Brand line-up plus every product found live for {vehicle || "cars"} — the database grows with each search.</div>
        </div>
      </div>
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
        {["All", ...brands].map((b) => (
          <button key={b} onClick={() => setBrand(b)} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] ${brand === b ? "bg-white text-black" : "bg-white/5 text-muted hover:text-ink"}`}>{b}</button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {list.slice(0, more ? 400 : 48).map((p) => (
          <div key={p.id} onClick={() => setOpen(p)} className="flex cursor-pointer flex-col rounded-2xl border border-line p-3 transition hover:border-accent/60 hover:bg-white/[0.03]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-muted">{p.brand}</div>
                <div className="truncate text-sm">{p.name}</div>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] ${p.fit === "fits" ? "bg-ok/10 text-ok" : p.fit === "no" ? "bg-bad/10 text-bad" : "bg-warn/10 text-warn"}`}>{p.fit === "fits" ? `Fits${bolt && cat === "wheels" ? ` ${bolt}` : ""}` : p.fit === "no" ? "Doesn't fit" : "Check fitment"}</span>
            </div>
            <div className="mt-1 text-[11px] tabular-nums text-accent2">{p.price_from ? `$${Math.round(p.price_from).toLocaleString()}${p.price_to && p.price_to !== p.price_from ? `–$${Math.round(p.price_to).toLocaleString()}` : ""}` : "See retailer"} <span className="text-dim">{p.price_note}</span></div>
            {p.specs?.sheet && <div className="mt-1.5 flex flex-wrap gap-1">{(p.specs.sheet.performance ?? []).slice(0, 2).map((x) => <span key={x.k} className="max-w-full truncate rounded bg-accent/10 px-1.5 py-0.5 text-[9.5px] text-accent" title={x.v.replace(/<\/?cite[^>]*>/g, "")}>{x.v.replace(/<\/?cite[^>]*>/g, "").slice(0, 44)}</span>)}{p.specs.sheet.install?.hours && <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9.5px] text-muted">Install {p.specs.sheet.install.hours}</span>}</div>}
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 whitespace-nowrap pt-2 text-[11px]">
              {(p.render?.design || p.render?.slot) && <button onClick={(e) => { e.stopPropagation(); try3d(p); }} className="text-accent">Try in 3D →</button>}
              <span className="text-muted">Specs →</span>
              <button onClick={(e) => { e.stopPropagation(); addPlan({ category: cat, brand: p.brand, name: p.name, price_usd: p.price_from, price_text: p.price_note, url: p.url ?? undefined, retailer: p.brand, image: p.image, fitment: p.vehicle ? "listed" : "unclear", fitment_note: p.vehicle ? `Made for ${p.vehicle}` : "Check the maker's fitment for your car", source: "web" } as Parameters<typeof addPlan>[0]); notify(`${p.brand} ${p.name} added to your plan`); }} className="text-ink hover:text-accent">+ Add to plan</button>
              {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink">Maker ↗</a>}
            </div>
          </div>
        ))}
      </div>
      <AnimatePresence>{open && <PartSheet part={open} cat={cat} onClose={() => setOpen(null)} onAdd={(price, url) => { addPlan({ category: cat, brand: open.brand, name: open.name, price_usd: price ?? open.price_from, price_text: open.price_note, url: url ?? open.url ?? undefined, retailer: open.brand, image: open.image, fitment: "unclear", fitment_note: "See the spec sheet", source: "web" } as Parameters<typeof addPlan>[0]); notify(`${open.brand} ${open.name} added to your plan`); setOpen(null); }} />}</AnimatePresence>
      {list.length > 48 && !more && <button onClick={() => setMore(true)} className="mt-3 rounded-full px-4 py-2 text-xs hairline hover:bg-white/5">Show all {list.length}</button>}
    </section>
  );
}
