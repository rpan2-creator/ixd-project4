"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Box, Database, MapPin, Pencil, Sparkles, Trash2 } from "lucide-react";
import { useSpec, useStore } from "@/lib/store";
import { VehiclePicker } from "@/components/VehiclePicker";
import { Chip, PageHero, Term, useHydrated } from "@/components/ui";

export default function Garage() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const setCar = useStore((s) => s.setCar);
  const spec = useSpec();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const showPicker = h && (!car || editing);
  return (
    <>
      <PageHero kicker="Step 1 · Your car" title="YOUR CAR" desc="Pick your exact car once. Every part you try is checked against these specs — and the trim matters, because brake packages change the smallest wheel that fits." />
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <AnimatePresence mode="wait">
          {showPicker ? (
            <motion.div key="picker" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <VehiclePicker cta={editing ? "Update car" : "Save my car"} onDone={() => setEditing(false)} />
              {editing && (
                <button onClick={() => setEditing(false)} className="mt-3 text-xs text-muted hover:text-ink">
                  Cancel
                </button>
              )}
            </motion.div>
          ) : h && car ? (
            <motion.div key="hud" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="overflow-hidden rounded-[28px] border border-line bg-[radial-gradient(ellipse_at_80%_30%,#1b1c21,#060608_70%)]">
              <div className="flex items-center justify-between border-b border-line px-6 py-3 font-mono text-[10px] text-muted">
                <span>GARAGE / {car.vin ?? "NO VIN"}</span>
                <span className="flex items-center gap-1.5">
                  <Database size={11} /> {car.specSource === "curated" ? "Curated reference specs" : car.specSource === "api" ? "Specs via fitment API" : "No fitment data"}
                </span>
              </div>
              <div className="grid gap-0 lg:grid-cols-[1fr_1.2fr]">
                <div className="space-y-6 p-6 md:p-8">
                  <div>
                    <div className="hud-label">My car</div>
                    <div className="mt-2 font-display text-3xl leading-tight md:text-4xl">
                      {car.make} <span className="text-accent">{car.model}</span>
                    </div>
                    <div className="mt-1 text-sm text-muted">
                      {car.year} · {car.trim || "Trim not set"} {spec && `· ${spec.gen}`}
                    </div>
                  </div>
                  {spec && !car.trim && (
                    <div className="rounded-2xl border border-warn/30 bg-warn/5 p-3 text-xs text-warn">
                      Set your trim — without it, wheels can only be marked &ldquo;confirm with a pro&rdquo;.
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {spec.trims.map((t) => (
                          <button key={t.name} onClick={() => setCar({ ...car, trim: t.name })} className="rounded-full border border-warn/40 px-2.5 py-1 text-[11px] text-ink hover:bg-warn/10">
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <label className="block">
                    <span className="hud-label mb-1 flex items-center gap-1">
                      <MapPin size={11} /> Location — for shops and local prices
                    </span>
                    <input value={car.location} onChange={(e) => setCar({ ...car, location: e.target.value })} className="w-full rounded-xl border border-line bg-black/40 px-3 py-2.5 text-sm outline-none focus:border-accent" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs hairline hover:bg-white/5">
                      <Pencil size={12} /> Change car
                    </button>
                    <button onClick={() => setCar(undefined)} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-muted hairline hover:text-bad">
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </div>
                <div className="border-line p-6 md:p-8 lg:border-l">
                  <div className="hud-label mb-4">Fitment specs</div>
                  {spec ? (
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
                      {[
                        ["bolt", "Bolt pattern", spec.bolt],
                        ["centerbore", "Center bore", `${spec.centerBore} mm`],
                        ["diameter", "Factory wheel (front)", `${spec.oe.dia}x${spec.oe.width} ET${spec.oe.offset}`],
                        ["", "Factory wheel (rear)", spec.oeRear ? `${spec.oeRear.dia}x${spec.oeRear.width} ET${spec.oeRear.offset}` : "Same as front"],
                        ["tiresize", "Factory tire", spec.oe.tire + (spec.oeRear ? ` / ${spec.oeRear.tire}` : "")],
                        ["diameter", "Diameter range", `${spec.diaRange[0]}–${spec.diaRange[1]} in`],
                        ["width", "Width range", `${spec.widthRange[0]}–${spec.widthRange[1]} in`],
                        ["offset", "Offset range", `ET${spec.offsetRange[0]} to ${spec.offsetRange[1]}`],
                      ].map(([g, k, val], i) => (
                        <motion.div key={k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                          <dt className="text-[11px] text-muted">{g ? <Term k={g}>{k}</Term> : k}</dt>
                          <dd className="mt-1 font-mono text-lg">{val}</dd>
                        </motion.div>
                      ))}
                      <div className="col-span-2">
                        <dt className="text-[11px] text-muted">Brake packages</dt>
                        <dd className="mt-2 flex flex-wrap gap-1.5">
                          {spec.trims.map((t) => (
                            <Chip key={t.name} tone={t.name === car.trim ? "accent" : "default"}>
                              {t.name}: {t.brake} · ≥ {t.minWheelDia} in
                            </Chip>
                          ))}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <div className="rounded-2xl border border-line p-5 text-sm text-muted">
                      We couldn&apos;t find fitment specs for this model yet. You can still build in 3D; parts will show <b>No data</b> until specs are available (live via the Wheel-Size API once configured).
                    </div>
                  )}
                  <p className="mt-6 text-[11px] text-dim">Reference values for the prototype — verify with your shop. Source and date are shown on every check.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line p-4">
                <Link href="/explore" className="flex items-center gap-2 rounded-full px-5 py-3 text-sm hairline hover:bg-white/5">
                  <Sparkles size={14} /> See builds for my car
                </Link>
                <button onClick={() => router.push("/studio")} className="group flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-black" data-cursor="hover">
                  <Box size={14} /> Build in 3D <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
