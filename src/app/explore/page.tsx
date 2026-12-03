"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { ArrowRight, Box, Car, X } from "lucide-react";
import { BUILDS, STYLES, Style } from "@/lib/inspiration";
import { VEHICLES, vehicleSpec } from "@/lib/vehicles";
import { lineItems, totals } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { BuildCard } from "@/components/BuildCard";
import { PageHero, useHydrated } from "@/components/ui";

function Explore() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const spec = useSpec();
  const [vehicle, setVehicle] = useState<string>("all");
  const [style, setStyle] = useState<Style | "all">("all");
  const [budget, setBudget] = useState(0);
  const list = useMemo(() => {
    const l = BUILDS.filter((b) => (vehicle === "all" || b.vehicleId === vehicle) && (style === "all" || b.styles.includes(style)) && (!budget || totals(lineItems(b.config, vehicleSpec(b.vehicleId), b.trim)).high <= budget));
    // same platform first (PRD I-01)
    return spec ? [...l].sort((a, b) => Number(b.vehicleId === spec.id) - Number(a.vehicleId === spec.id)) : l;
  }, [vehicle, style, budget, spec]);
  const active = [vehicle !== "all", style !== "all", budget > 0].filter(Boolean).length;
  const Pill = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) => (
    <button onClick={onClick} aria-pressed={on} className={`rounded-full px-3 py-1.5 text-xs transition ${on ? "bg-ink text-black" : "text-muted hover:text-ink"}`}>
      {children}
    </button>
  );
  return (
    <>
      <PageHero kicker="Step 2 · Inspiration (optional)" title="FIND A DIRECTION" desc="Builds on your platform show first. Any build loads into 3D on your car — parts that don't fit your car are flagged, not hidden.">
        <div className="mt-6 flex flex-wrap gap-3">
          {h && car ? (
            <span className="flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm hairline">
              <Car size={14} className="text-ok" /> {car.year} {car.make} {car.model}
            </span>
          ) : (
            <Link href="/garage" className="flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm hairline">
              <Car size={14} className="text-warn" /> Add your car to sort by platform
            </Link>
          )}
          <Link href="/studio" className="flex items-center gap-2 rounded-full px-4 py-2 text-sm text-muted hover:text-ink">
            Skip — go to 3D <ArrowRight size={13} />
          </Link>
        </div>
      </PageHero>
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <div className="glass sticky top-[68px] z-30 mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl p-3">
          <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} className="rounded-full border border-line bg-black/30 px-3 py-2 text-xs" aria-label="Platform">
            <option value="all">All platforms</option>
            {VEHICLES.filter((v) => BUILDS.some((b) => b.vehicleId === v.id)).map((v) => (
              <option key={v.id} value={v.id}>
                {v.make} {v.model} ({v.gen})
              </option>
            ))}
          </select>
          <div className="flex flex-wrap items-center gap-1">
            <span className="hud-label mr-1">Style</span>
            <Pill on={style === "all"} onClick={() => setStyle("all")}>All</Pill>
            {STYLES.map((s) => (
              <Pill key={s} on={style === s} onClick={() => setStyle(s)}>
                {s}
              </Pill>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="hud-label mr-1">Budget ≤</span>
            {[0, 5000, 8000, 12000].map((b) => (
              <Pill key={b} on={budget === b} onClick={() => setBudget(b)}>
                {b ? `$${b / 1000}k` : "Any"}
              </Pill>
            ))}
          </div>
          {active > 0 && (
            <button onClick={() => { setVehicle("all"); setStyle("all"); setBudget(0); }} className="ml-auto flex items-center gap-1 text-xs text-muted hover:text-ink">
              <X size={12} /> Clear {active}
            </button>
          )}
        </div>
        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.map((b, i) => (
              <motion.div key={b.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ delay: Math.min(i, 6) * 0.05 }}>
                <BuildCard b={b} mine={!!spec && spec.id === b.vehicleId} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        {!list.length && <div className="rounded-3xl border border-line p-14 text-center text-sm text-muted">No builds match. Clear a filter — or start from scratch in 3D.</div>}
        <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line2 p-10 text-center">
          <div className="font-display text-xl">NOTHING QUITE RIGHT?</div>
          <p className="max-w-md text-sm text-muted">Start from your factory car and build it yourself, or describe what you want to the Advisor.</p>
          <div className="flex gap-2">
            <Link href="/studio" className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black">
              <Box size={14} /> Build from scratch
            </Link>
            <button onClick={() => window.dispatchEvent(new Event("open-advisor"))} className="rounded-full px-5 py-2.5 text-sm hairline">
              Ask the Advisor
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Explore />
    </Suspense>
  );
}
