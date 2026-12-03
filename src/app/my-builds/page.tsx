"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Box, Heart, Plus, Share2, Trash2 } from "lucide-react";
import { encodeConfig, fitSummary, lineItems, totals, usd } from "@/lib/build";
import { BUILDS } from "@/lib/inspiration";
import { SavedBuild, specOf, useStore } from "@/lib/store";
import { BuildCard } from "@/components/BuildCard";
import { FitBadge, PageHero, useHydrated } from "@/components/ui";

const STATUSES: SavedBuild["status"][] = ["Idea", "Comparing", "Purchased", "Installed"];

export default function MyBuilds() {
  const h = useHydrated();
  const saved = useStore((s) => s.saved);
  const favs = useStore((s) => s.favorites);
  const update = useStore((s) => s.updateSaved);
  const remove = useStore((s) => s.removeSaved);
  const load = useStore((s) => s.load);
  const setCar = useStore((s) => s.setCar);
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  const [tab, setTab] = useState<"builds" | "favs">("builds");
  const [del, setDel] = useState<string | null>(null);
  if (!h) return <div className="h-screen" />;
  return (
    <>
      <PageHero kicker="My builds" title="SAVED BUILDS" desc="Track each plan from idea to installed. Open any build back in 3D, or share it with a friend or shop.">
        <div className="mt-6 flex w-fit gap-1 rounded-full p-1 hairline">
          {([
            ["builds", `Builds ${saved.length}`],
            ["favs", `Favourites ${favs.length}`],
          ] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className="relative rounded-full px-4 py-2 text-sm">
              {tab === k && <motion.span layoutId="mb-tab" className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${tab === k ? "text-black" : "text-muted"}`}>{l}</span>
            </button>
          ))}
        </div>
      </PageHero>
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        {tab === "builds" ? (
          saved.length === 0 ? (
            <Empty title="NO BUILDS YET" desc="Save a build from the 3D studio and it lands here." href="/studio" cta="Open the 3D studio" />
          ) : (
            <motion.div layout className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence>
                {saved.map((b, i) => {
                  const spec = specOf(b.car);
                  const L = lineItems(b.config, spec, b.car?.trim);
                  const t = totals(L);
                  const f = fitSummary(L);
                  const si = STATUSES.indexOf(b.status);
                  return (
                    <motion.div key={b.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.04 }} className="rounded-[24px] border border-line bg-bg2 p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium">{b.name}</div>
                          <div className="text-xs text-muted">{b.car ? `${b.car.year} ${b.car.make} ${b.car.model}` : "No car"} · {L.length} items</div>
                        </div>
                        {L.length > 0 && <FitBadge status={f.worst} size="sm" />}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {L.slice(0, 5).map((l) => (
                          <span key={l.name} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted">
                            {l.name}
                          </span>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center gap-1">
                        {STATUSES.map((s, k) => (
                          <button key={s} onClick={() => { update(b.id, { status: s }); notify(`Status: ${s}`); }} className="group flex flex-1 flex-col items-center gap-1" aria-label={`Set status ${s}`}>
                            <motion.span className="h-1 w-full rounded-full" animate={{ background: k <= si ? "var(--accent)" : "rgba(255,255,255,.1)" }} />
                            <span className={`text-[10px] ${k === si ? "text-ink" : "text-dim group-hover:text-muted"}`}>{s}</span>
                          </button>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="font-mono text-sm">
                          {usd(t.low)}–{usd(t.high)}
                        </span>
                        <div className="flex gap-1">
                          <button onClick={async () => { await navigator.clipboard.writeText(`${location.origin}/share?c=${encodeConfig(b.config)}`); notify("Share link copied"); }} className="rounded-full p-2 hairline hover:bg-white/5" aria-label="Share">
                            <Share2 size={13} />
                          </button>
                          {del === b.id ? (
                            <button onClick={() => { remove(b.id); setDel(null); }} className="rounded-full bg-bad px-3 text-[11px] text-black">
                              Delete
                            </button>
                          ) : (
                            <button onClick={() => setDel(b.id)} className="rounded-full p-2 hairline hover:text-bad" aria-label="Delete">
                              <Trash2 size={13} />
                            </button>
                          )}
                          <button onClick={() => { if (b.car) setCar(b.car); load(b.config); router.push("/studio"); }} className="flex items-center gap-1 rounded-full bg-white px-3 text-[11px] font-medium text-black">
                            <Box size={12} /> Open in 3D
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              <Link href="/studio" className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-[24px] border border-dashed border-line2 text-sm text-muted hover:border-accent hover:text-ink">
                <Plus /> New build
              </Link>
            </motion.div>
          )
        ) : favs.length === 0 ? (
          <Empty title="NO FAVOURITES" desc="Tap ♥ on any build in Inspiration." href="/explore" cta="Browse builds" />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BUILDS.filter((b) => favs.includes(b.id)).map((b) => (
              <BuildCard key={b.id} b={b} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Empty({ title, desc, href, cta }: { title: string; desc: string; href: string; cta: string }) {
  return (
    <div className="rounded-[28px] border border-dashed border-line2 p-16 text-center">
      <Heart className="mx-auto mb-4 text-muted" />
      <div className="font-display text-2xl">{title}</div>
      <p className="mt-2 text-sm text-muted">{desc}</p>
      <Link href={href} className="mt-6 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black">
        {cta}
      </Link>
    </div>
  );
}
