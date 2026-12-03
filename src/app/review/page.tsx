"use client";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, Box, Check, ChevronDown, ClipboardCopy, Download, HelpCircle, MapPin, Navigation, Phone, Printer, Save, Share2, X } from "lucide-react";
import { CATEGORIES, WHEELS, ebayUrl, searchUrl } from "@/lib/catalog";
import { FIT_COLOR, META, encodeConfig, fitSummary, lineItems, totals, usd, wheelFit, type Line } from "@/lib/build";
import { SERVICE_FOR, SHOPS } from "@/lib/shops";
import { useSpec, useStore } from "@/lib/store";
import { Chip, FitBadge, PageHero, Reveal, Term, Ticker, useHydrated } from "@/components/ui";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });

export default function Review() {
  const h = useHydrated();
  const config = useStore((s) => s.config);
  const car = useStore((s) => s.car);
  const save = useStore((s) => s.save);
  const notify = useStore((s) => s.notify);
  const spec = useSpec();
  const lines = useMemo(() => lineItems(config, spec, car?.trim), [config, spec, car?.trim]);
  const t = totals(lines);
  const f = fitSummary(lines);
  const [open, setOpen] = useState<string | null>(null);
  const [quote, setQuote] = useState<string | null>(null);

  const wheelCheck = config.wheel ? wheelFit(WHEELS.find((w) => w.id === config.wheel!.id)!, config.wheel.dia, spec, car?.trim, config.height) : null;
  const questions = Array.from(new Set([...(wheelCheck?.questions ?? []), ...lines.filter((l) => l.fit === "confirm" && l.cat !== "wheels").map((l) => `${l.name}: ${l.reason}`)]));
  const cats = Array.from(new Set(lines.map((l) => l.cat)));
  const shops = SHOPS.filter((s) => cats.some((c) => s.services.includes(SERVICE_FOR[c]))).sort((a, b) => a.dist - b.dist).slice(0, 4);

  const summary = () =>
    [
      `OFFSET build — ${car ? `${car.year} ${car.make} ${car.model} ${car.trim}` : "no car selected"}`,
      car?.vin ? `VIN: ${car.vin}` : "",
      "",
      ...lines.map((l) => `• ${l.name} — ${l.detail} — ${l.qty > 1 ? `x${l.qty} — ` : ""}${usd(l.low)}–${usd(l.high)} [${l.fit}]`),
      "",
      `Estimated all-in: ${usd(t.low)}–${usd(t.high)} (${META.currency}, estimates as of ${META.date})`,
      "",
      "Questions to confirm:",
      ...questions.map((q) => `- ${q}`),
      "",
      `Open in 3D: ${typeof location !== "undefined" ? location.origin : ""}/share?c=${encodeConfig(config)}`,
    ]
      .filter((x) => x !== undefined)
      .join("\n");

  if (!h) return <div className="h-screen" />;
  if (!lines.length)
    return (
      <>
        <PageHero kicker="Step 4 · Review & buy" title="NOTHING TO REVIEW YET" desc="Your build is still factory. Add a part in 3D first." />
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <Link href="/studio" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-black">
            <Box size={14} /> Build in 3D
          </Link>
        </div>
      </>
    );

  return (
    <>
      <PageHero kicker="Step 4 · Review & buy" title="YOUR PLAN" desc={car ? `${car.year} ${car.make} ${car.model} ${car.trim} · checked against ${car.specSource === "curated" ? "curated reference specs" : car.specSource === "api" ? "fitment API specs" : "no fitment data"}` : "No car selected — fitment shows “No data”. Add your car for real checks."}>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/studio" className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-white/5">
            <Box size={14} /> Edit in 3D
          </Link>
          <button onClick={() => { save(car ? `${car.model} build` : "My build"); notify("Saved to My builds"); }} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-white/5">
            <Save size={14} /> Save
          </button>
          <button onClick={async () => { await navigator.clipboard.writeText(`${location.origin}/share?c=${encodeConfig(config)}${car ? `&car=${encodeURIComponent(`${car.year}|${car.make}|${car.model}|${car.trim}`)}` : ""}`); notify("Share link copied"); }} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-white/5">
            <Share2 size={14} /> Share
          </button>
          <button onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([summary()], { type: "text/plain" })); a.download = "offset-build.txt"; a.click(); }} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-white/5">
            <Download size={14} /> Export
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-white/5">
            <Printer size={14} /> Print
          </button>
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-[1500px] gap-8 px-5 md:px-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          {/* parts */}
          {cats.map((c) => (
            <Reveal key={c}>
              <div className="hud-label mb-2">{CATEGORIES.find((x) => x.id === c)!.label}</div>
              <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line">
                {lines.filter((l) => l.cat === c).map((l) => (
                  <LineRow key={l.name} l={l} open={open === l.name} onToggle={() => setOpen(open === l.name ? null : l.name)} checks={l.partId && l.cat === "wheels" ? wheelCheck : null} />
                ))}
              </div>
            </Reveal>
          ))}

          {/* questions */}
          <Reveal>
            <div className="rounded-3xl border border-line p-6">
              <div className="mb-3 flex items-center justify-between">
                <div className="font-display text-lg">ASK YOUR SHOP</div>
                <button onClick={async () => { await navigator.clipboard.writeText(questions.map((q, i) => `${i + 1}. ${q}`).join("\n")); notify("Questions copied"); }} className="flex items-center gap-1 text-xs text-accent">
                  <ClipboardCopy size={12} /> Copy
                </button>
              </div>
              <ul className="space-y-2 text-sm">
                {questions.map((q) => (
                  <li key={q} className="flex gap-2">
                    <HelpCircle size={14} className="mt-0.5 shrink-0 text-accent2" /> {q}
                  </li>
                ))}
                {!questions.length && <li className="text-muted">Nothing outstanding.</li>}
              </ul>
            </div>
          </Reveal>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-3xl border border-line">
            <div className="h-56">
              <CarScene config={config} className="h-full w-full" initial="hero" autoRotate />
            </div>
          </div>
          <div className="glass rounded-3xl p-6">
            <div className="hud-label">Estimated all-in</div>
            <div className="mt-1 font-display text-4xl">
              <Ticker value={t.low} format={usd} />
              <span className="text-xl text-muted"> – </span>
              <Ticker value={t.high} format={usd} className="text-2xl text-muted" />
            </div>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/5">
              {[
                { v: t.parts[1], c: "var(--accent)", l: "Parts" },
                { v: t.labor[1], c: "var(--accent-2)", l: "Install" },
                { v: t.align[1], c: "#8b8b93", l: "Alignment" },
              ].map((x, i) => (
                <motion.div key={x.l} title={x.l} initial={{ width: 0 }} animate={{ width: `${(x.v / t.high) * 100}%` }} transition={{ duration: 1, delay: i * 0.1 }} style={{ background: x.c }} />
              ))}
            </div>
            <dl className="mt-4 space-y-1.5 text-sm">
              <Row k="Parts" v={`${usd(t.parts[0])}–${usd(t.parts[1])}`} dot="var(--accent)" />
              <Row k="Install labour" v={`${usd(t.labor[0])}–${usd(t.labor[1])}`} dot="var(--accent-2)" />
              <Row k="Alignment" v={t.align[1] ? `${usd(t.align[0])}–${usd(t.align[1])}` : "Not needed"} dot="#8b8b93" />
            </dl>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Chip>{META.currency}</Chip>
              <Chip>Estimates · {META.date}</Chip>
              <Chip tone="warn">Seller&apos;s quote is final</Chip>
            </div>
            <div className="mt-5 flex items-center gap-2 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: FIT_COLOR[f.worst] }} />
              {f.counts.fits} fit · {f.counts.confirm} confirm · {f.counts.nofit} don&apos;t fit{f.counts.nodata ? ` · ${f.counts.nodata} no data` : ""}
            </div>
          </div>
          <div className="glass rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="hud-label">Install nearby</span>
              <Link href="/shops" className="text-xs text-accent">
                Map →
              </Link>
            </div>
            <div className="space-y-2">
              {shops.map((s) => (
                <div key={s.id} className="rounded-2xl border border-line p-3">
                  <div className="flex items-center justify-between text-sm">
                    {s.name} <span className="font-mono text-xs text-muted">{s.dist} mi</span>
                  </div>
                  <div className="text-[11px] text-muted">
                    ★ {s.rating} · {s.services.filter((x) => cats.some((c) => SERVICE_FOR[c] === x)).join(", ")}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => setQuote(s.id)} className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-black">
                      Request quote
                    </button>
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.addr)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] hairline">
                      <Navigation size={10} /> Directions
                    </a>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1 text-[10px] text-dim">
              <MapPin size={10} /> Sample shops · live results via Google Places
            </p>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {quote && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur" onClick={() => setQuote(null)}>
            <motion.div initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-lg rounded-3xl p-6">
              <div className="mb-3 flex items-center justify-between">
                <div className="font-display text-lg">Quote request</div>
                <button onClick={() => setQuote(null)} aria-label="Close" className="rounded-full p-1.5 hairline">
                  <X size={14} />
                </button>
              </div>
              <div className="text-sm text-muted">To: {SHOPS.find((s) => s.id === quote)?.name}</div>
              <textarea readOnly value={summary()} rows={12} className="mt-3 w-full rounded-xl border border-line bg-black/40 p-3 font-mono text-[11px] outline-none" />
              <p className="mt-2 text-[11px] text-muted">In the prototype the request is copied for you to send. In production it&apos;s delivered to the shop&apos;s inbox with your contact details.</p>
              <div className="mt-4 flex justify-end gap-2">
                <a href={`tel:${SHOPS.find((s) => s.id === quote)?.phone}`} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm hairline">
                  <Phone size={13} /> Call
                </a>
                <button onClick={async () => { await navigator.clipboard.writeText(summary()); notify("Quote request copied"); setQuote(null); }} className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-black">
                  Copy request
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Row({ k, v, dot }: { k: string; v: string; dot: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-muted">
        <span className="h-2 w-2 rounded-full" style={{ background: dot }} />
        {k}
      </span>
      <span className="font-mono">{v}</span>
    </div>
  );
}

function LineRow({ l, open, onToggle, checks }: { l: Line; open: boolean; onToggle: () => void; checks: ReturnType<typeof wheelFit> | null }) {
  return (
    <div>
      <button onClick={onToggle} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 p-4 text-left transition hover:bg-white/[0.02] md:grid-cols-[1fr_auto_auto_auto]" aria-expanded={open}>
        <div className="min-w-0">
          <div className="text-sm">{l.name}</div>
          <div className="truncate font-mono text-[11px] text-muted">
            {l.detail}
            {l.qty > 1 ? ` · x${l.qty}` : ""}
          </div>
        </div>
        <div className="hidden text-right md:block">
          <div className="font-mono text-sm">{l.low === l.high ? usd(l.low) : `${usd(l.low)}–${usd(l.high)}`}</div>
          <div className="text-[10px] text-muted">{l.source}</div>
        </div>
        <FitBadge status={l.fit} size="sm" />
        <ChevronDown size={14} className={`hidden text-muted transition md:block ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-3 px-4 pb-4">
              <div className="text-xs text-muted">Why: {l.reason}</div>
              {checks && checks.checks.length > 0 && (
                <div className="grid gap-1.5 rounded-xl bg-black/30 p-3 text-[11px] sm:grid-cols-2">
                  {checks.checks.map((c) => (
                    <div key={c.label} className="flex items-center gap-2">
                      {c.ok === true ? <Check size={12} className="text-ok" /> : c.ok === false ? <X size={12} className="text-bad" /> : <AlertTriangle size={12} className="text-warn" />}
                      <span className="text-muted">{c.term ? <Term k={c.term}>{c.label}</Term> : c.label}</span>
                      <span className="ml-auto font-mono">{c.part}</span>
                      <span className="font-mono text-dim">({c.mine})</span>
                    </div>
                  ))}
                </div>
              )}
              {l.buy && (
                <div className="flex flex-wrap gap-2">
                  <a href={searchUrl(l.buy)} target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-black">
                    Shop new <ArrowUpRight size={11} />
                  </a>
                  <a href={ebayUrl(l.buy)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] hairline">
                    Used on eBay <ArrowUpRight size={11} />
                  </a>
                  {l.partId && (
                    <Link href={`/parts/${l.partId}`} className="rounded-full px-3 py-1.5 text-[11px] text-accent">
                      Part details →
                    </Link>
                  )}
                  <span className="self-center text-[10px] text-warn">Retail links may be affiliate</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
