"use client";
import { MyCarScene } from "@/components/MyCarScene";
import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useMemo, useRef } from "react";
import { AlertTriangle, ArrowRight, Box, Check, Flag, MapPin, Share2 } from "lucide-react";
import { BUILDS, img } from "@/lib/inspiration";
import { vehicleSpec } from "@/lib/vehicles";
import { lineItems, totals, usd } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { FavButton, useLoadBuild } from "@/components/BuildCard";
import { Chip, FitBadge, Reveal, SplitText, useHydrated } from "@/components/ui";


export function BuildDetail({ id }: { id: string }) {
  const b = BUILDS.find((x) => x.id === id)!;
  const v = vehicleSpec(b.vehicleId)!;
  const h = useHydrated();
  const myCar = useStore((s) => s.car);
  const mySpec = useSpec();
  const notify = useStore((s) => s.notify);
  const loadBuild = useLoadBuild();
  const theirs = useMemo(() => lineItems(b.config, v, b.trim), [b, v]);
  const mine = useMemo(() => (h && mySpec ? lineItems(b.config, mySpec, myCar?.trim) : null), [h, b, mySpec, myCar]);
  const t = totals(theirs);
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  return (
    <article>
      <section ref={ref} className="relative h-[80svh] min-h-[560px] overflow-hidden">
        <motion.img style={{ y }} src={img(b.photo, 2400)} alt={`${b.title} (representative photo)`} className="absolute inset-0 h-full w-full scale-110 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/30 to-black/50" />
        <div className="relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-12 md:px-10">
          <div className="mb-3 flex flex-wrap gap-2">
            <Chip>Sample build</Chip>
            {b.styles.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
            <span className="text-[10px] text-white/50">Representative photo · Unsplash</span>
          </div>
          <div className="hud-label !text-white/70">
            {b.year} {v.make} {v.model} {v.gen} · {b.trim}
          </div>
          <h1 className="mt-2 font-display text-4xl leading-[0.92] md:text-7xl">
            <SplitText text={b.title.toUpperCase()} stagger={0.025} />
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button onClick={() => loadBuild(b)} className="flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black" data-cursor="hover">
              <Box size={15} /> Load this build in 3D
            </button>
            <FavButton id={b.id} className="!h-12 !w-12" />
            <button onClick={async () => { await navigator.clipboard.writeText(location.href); notify("Link copied"); }} className="flex h-12 items-center gap-2 rounded-full bg-black/50 px-4 text-sm backdrop-blur">
              <Share2 size={14} /> Share
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-14 md:px-10 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-12">
          <Reveal>
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent2 font-display text-xs text-black">{b.owner[1].toUpperCase()}</div>
              <div>
                <div className="flex items-center gap-2 text-sm">
                  <b>{b.owner}</b>
                  <span className="flex items-center gap-1 text-xs text-muted">
                    <MapPin size={11} /> {b.city}
                  </span>
                </div>
                <p className="mt-2 text-lg leading-relaxed">&ldquo;{b.story}&rdquo;</p>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl">IN 3D</h2>
              <span className="text-[11px] text-muted">Drag to rotate · {v.make} {v.model} model</span>
            </div>
            <div className="h-[420px] overflow-hidden rounded-3xl border border-line">
              <MyCarScene forCar={{ year: v.years[1], make: v.make, model: v.model, trim: "", specSource: "curated", specId: v.id, location: "", mods: [] }} config={b.config} className="h-full w-full" initial="hero" scrollZoom={false} />
            </div>
          </Reveal>
          <Reveal>
            <h2 className="mb-4 font-display text-xl">PARTS ON THIS BUILD</h2>
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {theirs.map((l, i) => {
                const m = mine?.[i];
                return (
                  <div key={l.name + i} className="grid items-center gap-3 p-4 sm:grid-cols-[1fr_auto_auto]">
                    <div>
                      <div className="text-sm">{l.name}</div>
                      <div className="font-mono text-[11px] text-muted">{l.detail}</div>
                    </div>
                    <div className="font-mono text-xs text-muted">
                      {usd(l.low)}–{usd(l.high)}
                    </div>
                    <div className="flex items-center gap-2">
                      {m ? <FitBadge status={m.fit} size="sm" /> : <span className="text-[11px] text-dim">add car to check</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-muted">Fit column = this part on <b>your</b> car. Sizes are re-picked for your car when you load the build.</p>
          </Reveal>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="glass rounded-3xl p-5">
            <div className="hud-label mb-2">Cost</div>
            <div className="flex items-end justify-between">
              <div>
                <div className="font-display text-3xl">{b.reportedCost !== null ? usd(b.reportedCost) : "—"}</div>
                <div className="text-[11px] text-muted">{b.reportedCost !== null ? b.costType : "Owner didn't report a cost"}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm">
                  {usd(t.low)}–{usd(t.high)}
                </div>
                <div className="text-[11px] text-muted">our estimate today</div>
              </div>
            </div>
          </div>
          <div className="glass rounded-3xl p-5 text-sm">
            <div className="hud-label mb-3">Fitment notes</div>
            <div className="flex items-center gap-2">{b.measured ? <><Check size={14} className="text-ok" /> Owner measured clearance</> : <><AlertTriangle size={14} className="text-warn" /> Not measured — treat as unverified</>}</div>
            <p className="mt-3 text-[11px] text-muted">A build on the same platform isn&apos;t a guarantee for your car: year, trim, brakes, current mods and measurements all matter.</p>
          </div>
          <div className="glass rounded-3xl p-5">
            {h && myCar ? (
              <>
                <div className="text-sm">
                  On your {myCar.model}: <b>{mine?.filter((l) => l.fit === "fits").length ?? 0}</b> fit · <b>{mine?.filter((l) => l.fit === "confirm").length ?? 0}</b> confirm · <b>{mine?.filter((l) => l.fit === "nofit").length ?? 0}</b> don&apos;t
                </div>
                <button onClick={() => loadBuild(b)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-medium text-black">
                  Load on my {myCar.model} <ArrowRight size={14} />
                </button>
              </>
            ) : (
              <Link href="/garage" className="flex items-center justify-between text-sm text-accent">
                Add your car to see what fits <ArrowRight size={14} />
              </Link>
            )}
          </div>
          <button onClick={() => notify("Reported — our team will review it")} className="flex items-center gap-1.5 px-2 text-[11px] text-muted hover:text-ink">
            <Flag size={11} /> Report this build
          </button>
        </aside>
      </div>
    </article>
  );
}
