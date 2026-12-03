"use client";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Bookmark, Box, Download, ExternalLink, Loader2, Save, Share2, Sparkles, Trash2 } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { ALIGNMENT, LABOR, encodeConfig, lineItems, totals, usd } from "@/lib/build";
import { SavedPlan, specOf, useSpec, useStore } from "@/lib/store";
import { Chip, FitBadge, PageHero, SectionHead, useHydrated } from "@/components/ui";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });
const STATUSES: SavedPlan["status"][] = ["Idea", "Comparing", "Purchased", "Installed"];

export default function Plan() {
  const h = useHydrated();
  const router = useRouter();
  const s = useStore();
  const spec = useSpec();
  const [name, setName] = useState("");
  const [ai, setAi] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [del, setDel] = useState<string | null>(null);
  const lines = useMemo(() => lineItems(s.config, spec, s.car?.trim), [s.config, spec, s.car?.trim]);
  const t = totals(lines);
  const web = s.items.reduce((a, i) => a + (i.price_usd ?? 0), 0);
  const webLabor = s.items.reduce((a, i) => [a[0] + (LABOR[i.category]?.[0] ?? 0), a[1] + (LABOR[i.category]?.[1] ?? 0)], [0, 0]);
  const low = t.low + web + (s.goals.install === "diy" ? 0 : webLabor[0]) + (!t.align[1] && s.items.some((i) => i.category === "wheels" || i.category === "height") ? ALIGNMENT[0] : 0);
  const high = t.high + web * 1.05 + (s.goals.install === "diy" ? 0 : webLabor[1]) + (!t.align[1] && s.items.some((i) => i.category === "wheels" || i.category === "height") ? ALIGNMENT[1] : 0);
  const shareUrl = () => `${location.origin}/share?c=${encodeConfig(s.config)}${s.car ? `&car=${encodeURIComponent(`${s.car.year}|${s.car.make}|${s.car.model}|${s.car.trim}`)}` : ""}`;

  async function summarize() {
    setAiLoading(true);
    const plan = {
      car: s.car ? `${s.car.year} ${s.car.make} ${s.car.model} ${s.car.trim}` : null,
      goals: s.goals,
      parts_from_3d: lines.map((l) => ({ name: l.name, detail: l.detail, price: `${usd(l.low)}-${usd(l.high)}`, fit: l.fit, note: l.reason })),
      parts_from_web: s.items.map((i) => ({ name: `${i.brand} ${i.name}`, price: i.price_usd, retailer: i.retailer, fitment: i.fitment, note: i.fitment_note, url: i.url })),
      total_estimate: `${usd(low)}-${usd(high)}`,
      saved_builds: s.cases.map((c) => c.title),
    };
    const r = await fetch("/api/ai/summary", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan }) }).then((r) => r.json()).catch(() => ({}));
    setAi(r.text ?? (r.needsKey ? "Add ANTHROPIC_API_KEY in Vercel to generate an AI summary." : r.error ?? "Couldn't summarise right now."));
    setAiLoading(false);
  }

  if (!h) return <div className="h-screen" />;
  return (
    <>
      <PageHero kicker="Step 8 · Your build plan" title="MY PLAN" desc="Everything in one place: your car, the look, the parts, what it costs, what still needs confirming. Save versions, track status, share with friends or a shop." />
      <div className="mx-auto max-w-[1500px] space-y-14 px-5 md:px-10">
        <section className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="overflow-hidden rounded-3xl border border-line">
            <div className="h-72">
              <CarScene config={s.config} className="h-full w-full" initial="hero" autoRotate />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
              <div>
                <div className="font-display text-lg">{s.car ? `${s.car.year} ${s.car.make} ${s.car.model}` : "No car"}</div>
                <div className="text-xs text-muted">
                  {s.goals.categories.map((c) => CATEGORIES.find((x) => x.id === c)?.label).join(" · ") || "No goals set"} · budget {usd(s.goals.budget)}
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-lg">{usd(low)}–{usd(high)}</div>
                <div className={`text-[11px] ${high > s.goals.budget ? "text-bad" : "text-ok"}`}>{high > s.goals.budget ? "over budget" : "within budget"}</div>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="glass rounded-3xl p-5">
              <div className="hud-label mb-3">Parts ({lines.length + s.items.length})</div>
              <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
                {lines.map((l) => (
                  <li key={l.name} className="flex items-center justify-between gap-2">
                    <span className="truncate">{l.name}</span>
                    <FitBadge status={l.fit} size="sm" />
                  </li>
                ))}
                {s.items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{i.brand} {i.name}</span>
                    <span className={`text-[10px] ${i.fitment === "listed" ? "text-ok" : "text-warn"}`}>{i.fitment === "listed" ? "listed" : "confirm"}</span>
                  </li>
                ))}
                {!lines.length && !s.items.length && <li className="text-muted">Nothing yet — <Link href="/parts" className="text-accent">add parts</Link></li>}
              </ul>
            </div>
            <div className="glass rounded-3xl p-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="hud-label">AI summary</span>
                <button onClick={summarize} disabled={aiLoading} className="flex items-center gap-1 rounded-full bg-fuchsia-500/80 px-3 py-1.5 text-[11px] text-white">
                  {aiLoading ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />} {ai ? "Regenerate" : "Summarise"}
                </button>
              </div>
              <AnimatePresence>{ai && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-h-56 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-ink/90">{ai}</motion.div>}</AnimatePresence>
              {!ai && <p className="text-xs text-muted">What&apos;s in the plan, the total, the fitment gaps and the questions to ask — written from your plan data only.</p>}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); s.save(name || (s.car ? `${s.car.model} plan` : "My plan")); s.notify("Plan saved"); setName(""); }} className="flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={s.car ? `${s.car.model} plan` : "Plan name"} className="flex-1 rounded-full border border-line bg-black/40 px-4 text-sm outline-none focus:border-accent" aria-label="Plan name" />
              <button className="flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-black">
                <Save size={14} /> Save
              </button>
            </form>
            <div className="flex gap-2">
              <button onClick={async () => { await navigator.clipboard.writeText(shareUrl()); s.notify("Share link copied"); }} className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-xs hairline">
                <Share2 size={12} /> Share link
              </button>
              <button onClick={() => { const txt = [`OFFSET plan — ${s.car ? `${s.car.year} ${s.car.make} ${s.car.model} ${s.car.trim}` : ""}`, ...lines.map((l) => `• ${l.name} (${l.detail}) ${usd(l.low)}-${usd(l.high)} [${l.fit}]`), ...s.items.map((i) => `• ${i.brand} ${i.name} ${i.price_usd ? usd(i.price_usd) : ""} ${i.url ?? ""}`), `Total est. ${usd(low)}-${usd(high)}`, ai ? `\n${ai}` : "", `\n${shareUrl()}`].join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); a.download = "offset-plan.txt"; a.click(); }} className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-xs hairline">
                <Download size={12} /> Export
              </button>
            </div>
          </div>
        </section>

        {s.cases.length > 0 && (
          <section>
            <SectionHead kicker="Saved inspiration" title="BUILDS YOU SAVED" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {s.cases.map((c) => (
                <a key={c.url} href={c.url} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-2xl border border-line hover:border-line2">
                  <div className="aspect-video bg-black">{c.image && <img src={c.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover transition group-hover:scale-105" />}</div>
                  <div className="p-3">
                    <div className="line-clamp-2 text-xs">{c.title}</div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                      <Bookmark size={10} /> {c.site} <ExternalLink size={9} />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        <section>
          <SectionHead kicker="Versions" title="SAVED PLANS" desc="Track each plan from idea to installed. Open one to keep editing." />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {s.saved.map((b) => {
              const L = lineItems(b.config, specOf(b.car), b.car?.trim);
              const tt = totals(L);
              const w = (b.items ?? []).reduce((a, i) => a + (i.price_usd ?? 0), 0);
              const si = STATUSES.indexOf(b.status);
              return (
                <motion.div key={b.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-line bg-bg2 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{b.name}</div>
                      <div className="text-xs text-muted">{b.car ? `${b.car.year} ${b.car.make} ${b.car.model}` : "No car"} · {L.length + (b.items?.length ?? 0)} parts</div>
                    </div>
                    <span className="font-mono text-xs">{usd(tt.low + w)}+</span>
                  </div>
                  <div className="mt-4 flex items-center gap-1">
                    {STATUSES.map((st, k) => (
                      <button key={st} onClick={() => s.updateSaved(b.id, { status: st })} className="group flex flex-1 flex-col items-center gap-1" aria-label={`Set ${st}`}>
                        <motion.span className="h-1 w-full rounded-full" animate={{ background: k <= si ? "var(--accent)" : "rgba(255,255,255,.1)" }} />
                        <span className={`text-[10px] ${k === si ? "text-ink" : "text-dim"}`}>{st}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-end gap-1.5">
                    {del === b.id ? (
                      <button onClick={() => { s.removeSaved(b.id); setDel(null); }} className="rounded-full bg-bad px-3 py-1.5 text-[11px] text-black">
                        Delete
                      </button>
                    ) : (
                      <button onClick={() => setDel(b.id)} className="rounded-full p-2 hairline hover:text-bad" aria-label="Delete">
                        <Trash2 size={12} />
                      </button>
                    )}
                    <button onClick={() => { s.openSaved(b.id); router.push("/preview?tab=configure"); }} className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-black">
                      <Box size={11} /> Open
                    </button>
                  </div>
                </motion.div>
              );
            })}
            {!s.saved.length && <div className="rounded-3xl border border-dashed border-line2 p-8 text-sm text-muted">No saved plans yet — name and save this one above.</div>}
          </div>
          <div className="mt-3">
            <Chip>Saved on this device{" · synced to the cloud when Supabase is connected"}</Chip>
          </div>
        </section>
      </div>
    </>
  );
}
