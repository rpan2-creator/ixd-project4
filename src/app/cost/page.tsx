"use client";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, ArrowUpRight, Box, ChevronDown, Pencil, Trash2, Wrench } from "lucide-react";
import { CATEGORIES, Category, ebayUrl, searchUrl } from "@/lib/catalog";
import { ALIGNMENT, LABOR, META, fitSummary, lineItems, usd } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { Chip, FitBadge, PageHero, Reveal, Ticker, useHydrated } from "@/components/ui";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });

type Row = { key: string; cat: Category; name: string; detail: string; low: number; high: number; labor: [number, number]; fitNode: React.ReactNode; source: string; buy?: string; url?: string; onRemove?: () => void; shopOnly?: boolean };

export default function Cost() {
  const h = useHydrated();
  const router = useRouter();
  const config = useStore((s) => s.config);
  const car = useStore((s) => s.car);
  const goals = useStore((s) => s.goals);
  const setGoals = useStore((s) => s.setGoals);
  const items = useStore((s) => s.items);
  const removeItem = useStore((s) => s.removeItem);
  const spec = useSpec();
  const lines = useMemo(() => lineItems(config, spec, car?.trim), [config, spec, car?.trim]);
  const [install, setInstall] = useState<"diy" | "shop">(goals.install === "diy" ? "diy" : "shop");
  const [open, setOpen] = useState<string | null>(null);

  const rows: Row[] = [
    ...lines.map((l, i) => ({ key: `c${i}`, cat: l.cat, name: l.name, detail: l.detail, low: l.low, high: l.high, labor: l.install, fitNode: <FitBadge status={l.fit} size="sm" />, source: `${l.source} · from 3D preview`, buy: l.buy, shopOnly: ["paint", "tint"].includes(l.cat) })),
    ...items.map((it) => ({
      key: it.id,
      cat: it.category,
      name: `${it.brand} ${it.name}`,
      detail: it.retailer ?? "",
      low: it.price_usd ?? 0,
      high: it.price_usd ? Math.round(it.price_usd * 1.05) : 0,
      labor: LABOR[it.category] ?? [0, 0],
      fitNode: <span className={`rounded-full border px-2 py-0.5 text-[10px] ${it.fitment === "listed" ? "border-ok/40 text-ok" : "border-warn/40 text-warn"}`}>{it.fitment === "listed" ? "Listed for your car" : "Confirm fit"}</span>,
      source: it.price_usd ? `${it.retailer} · listed price` : "Price not listed",
      url: it.url,
      onRemove: () => removeItem(it.id),
    })),
  ];
  const cats = Array.from(new Set(rows.map((r) => r.cat)));
  const laborOf = (r: Row): [number, number] => (install === "diy" && !r.shopOnly ? [0, 0] : r.labor);
  const parts = rows.reduce((s, r) => [s[0] + r.low, s[1] + r.high], [0, 0]);
  const labor = rows.reduce((s, r) => [s[0] + laborOf(r)[0], s[1] + laborOf(r)[1]], [0, 0]);
  const align = rows.some((r) => r.cat === "wheels" || r.cat === "height") ? ALIGNMENT : [0, 0];
  const low = parts[0] + labor[0] + align[0];
  const high = parts[1] + labor[1] + align[1];
  const over = high > goals.budget;
  const unpriced = items.filter((i) => !i.price_usd).length;
  const f = fitSummary(lines);

  if (!h) return <div className="h-screen" />;
  if (!rows.length)
    return (
      <>
        <PageHero kicker="Step 6 · Cost" title="NOTHING PRICED YET" desc="Add parts in Parts & fit, or change something in the 3D preview." />
        <div className="mx-auto flex max-w-[1500px] gap-3 px-5 md:px-10">
          <Link href="/parts" className="rounded-full bg-accent px-5 py-3 text-sm font-medium text-black">Choose parts</Link>
          <Link href="/preview?tab=configure" className="rounded-full px-5 py-3 text-sm hairline">Open 3D</Link>
        </div>
      </>
    );

  return (
    <>
      <PageHero kicker="Step 6 · Cost" title="WHAT IT COSTS" desc="Parts, labour, alignment and extras, with where every number came from. Swap a part or change who installs and watch the total move. Estimates only — the seller's quote is final." />
      <div className="mx-auto grid max-w-[1500px] gap-8 px-5 md:px-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          {cats.map((c) => (
            <Reveal key={c}>
              <div className="mb-2 flex items-center justify-between">
                <div className="hud-label">{CATEGORIES.find((x) => x.id === c)?.label}</div>
                <Link href={`/parts?cat=${c}`} className="flex items-center gap-1 text-[11px] text-accent">
                  <Pencil size={10} /> Swap / add options
                </Link>
              </div>
              <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line">
                {rows.filter((r) => r.cat === c).map((r) => (
                  <div key={r.key}>
                    <button onClick={() => setOpen(open === r.key ? null : r.key)} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 p-4 text-left hover:bg-white/[0.02] md:grid-cols-[1fr_auto_auto_auto]" aria-expanded={open === r.key}>
                      <div className="min-w-0">
                        <div className="truncate text-sm">{r.name}</div>
                        <div className="truncate font-mono text-[11px] text-muted">{r.detail}</div>
                      </div>
                      <div className="hidden text-right md:block">
                        <div className="font-mono text-sm">{r.low ? (r.low === r.high ? usd(r.low) : `${usd(r.low)}–${usd(r.high)}`) : "—"}</div>
                        <div className="text-[10px] text-muted">{laborOf(r)[1] ? `+ ${usd(laborOf(r)[0])}–${usd(laborOf(r)[1])} labour` : install === "diy" && !r.shopOnly ? "DIY" : "incl. labour"}</div>
                      </div>
                      {r.fitNode}
                      <ChevronDown size={14} className={`hidden text-muted transition md:block ${open === r.key ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {open === r.key && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="flex flex-wrap items-center gap-2 px-4 pb-4 text-[11px]">
                            <span className="text-muted">Source: {r.source}</span>
                            {r.url && (
                              <a href={r.url} target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium text-black">
                                Buy <ArrowUpRight size={11} />
                              </a>
                            )}
                            {r.buy && (
                              <>
                                <a href={searchUrl(r.buy)} target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium text-black">
                                  Shop new <ArrowUpRight size={11} />
                                </a>
                                <a href={ebayUrl(r.buy)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-1 hairline">
                                  Used <ArrowUpRight size={11} />
                                </a>
                              </>
                            )}
                            {r.onRemove && (
                              <button onClick={r.onRemove} className="ml-auto flex items-center gap-1 text-muted hover:text-bad">
                                <Trash2 size={11} /> Remove
                              </button>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
          <p className="text-[11px] text-dim">Retail links may be affiliate links. {unpriced > 0 && `${unpriced} item(s) have no listed price and aren't in the total.`}</p>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="h-52 overflow-hidden rounded-3xl border border-line">
            <CarScene config={config} className="h-full w-full" initial="hero" autoRotate />
          </div>
          <div className="glass rounded-3xl p-6">
            <div className="mb-4 flex rounded-full p-1 hairline">
              {([
                ["shop", "Shop installs"],
                ["diy", "I install"],
              ] as const).map(([k, l]) => (
                <button key={k} onClick={() => { setInstall(k); setGoals({ install: k }); }} className="relative flex-1 rounded-full py-1.5 text-xs">
                  {install === k && <motion.span layoutId="inst" className="absolute inset-0 rounded-full bg-white" />}
                  <span className={`relative flex items-center justify-center gap-1 ${install === k ? "text-black" : "text-muted"}`}>
                    <Wrench size={11} /> {l}
                  </span>
                </button>
              ))}
            </div>
            <div className="hud-label">Estimated all-in</div>
            <div className="mt-1 font-display text-4xl">
              <Ticker value={low} format={usd} />
              <span className="text-xl text-muted"> – </span>
              <Ticker value={high} format={usd} className="text-2xl text-muted" />
            </div>
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-muted">Budget {usd(goals.budget)}</span>
                <span className={over ? "text-bad" : "text-ok"}>{over ? `Up to ${usd(high - goals.budget)} over` : "Within budget"}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div className="h-full rounded-full" animate={{ width: `${Math.min(100, (high / goals.budget) * 100)}%`, background: over ? "var(--bad)" : "var(--ok)" }} />
              </div>
            </div>
            <dl className="mt-5 space-y-1.5 text-sm">
              <Row k="Parts" v={`${usd(parts[0])}–${usd(parts[1])}`} />
              <Row k="Labour" v={labor[1] ? `${usd(labor[0])}–${usd(labor[1])}` : "DIY"} />
              <Row k="Alignment" v={align[1] ? `${usd(align[0])}–${usd(align[1])}` : "Not needed"} />
            </dl>
            {over && (
              <div className="mt-4 flex gap-2 rounded-xl bg-bad/10 p-3 text-[11px] text-bad">
                <AlertTriangle size={13} className="shrink-0" /> Over budget — try a cheaper option in Parts, install yourself, or drop an item.
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Chip>{META.currency}</Chip>
              <Chip>Estimates · {META.date}</Chip>
              <Chip tone="warn">Seller&apos;s quote is final</Chip>
            </div>
            {lines.length > 0 && <div className="mt-3 text-[11px] text-muted">3D-preview parts: {f.counts.fits} fit · {f.counts.confirm} confirm · {f.counts.nofit} don&apos;t fit</div>}
          </div>
          <div className="flex gap-2">
            <Link href="/preview?tab=configure" className="flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm hairline">
              <Box size={14} /> 3D
            </Link>
            <button onClick={() => router.push("/shops")} className="flex flex-[2] items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-medium text-black">
              Find shops <ArrowRight size={14} />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{k}</span>
      <span className="font-mono">{v}</span>
    </div>
  );
}
