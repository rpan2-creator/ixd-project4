"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Car, Check, Sparkles, Wrench } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/catalog";
import { usd } from "@/lib/build";
import { useStore } from "@/lib/store";
import { PageHero, Ticker, useHydrated } from "@/components/ui";

const ICON: Record<Category, string> = { wheels: "◎", tires: "◉", aero: "◢", paint: "◐", height: "↧", exhaust: "≋", lighting: "✦", interior: "▣", brakes: "◍", tint: "▤", engine: "⚡" };
const DESC: Record<Category, string> = {
  wheels: "Rims — design, size, finish",
  tires: "Grip, comfort, seasons",
  aero: "Front lip, wing, body kit, carbon",
  paint: "Colour change, wrap, PPF",
  height: "Springs, coilovers, air",
  exhaust: "Sound and tips — hear clips",
  lighting: "Smoked tails, headlights",
  interior: "Seats, wheel, trim",
  brakes: "Big brakes, caliper colour",
  tint: "Window film",
  engine: "Intake, tune, downpipe and turbo upgrades with estimated gains",
};
const PURPOSES = [
  { id: "sporty", l: "More sporty" },
  { id: "low", l: "Lower stance" },
  { id: "daily", l: "Daily-friendly / winter" },
  { id: "offroad", l: "Off-road look" },
  { id: "unique", l: "Stand out" },
  { id: "clean", l: "Clean OEM+" },
  { id: "track", l: "Track days" },
  { id: "sound", l: "Better sound" },
];

export default function Goals() {
  const h = useHydrated();
  const router = useRouter();
  const car = useStore((s) => s.car);
  const goals = useStore((s) => s.goals);
  const setGoals = useStore((s) => s.setGoals);
  const [nudge, setNudge] = useState(false);
  if (!h) return <div className="h-screen" />;
  const toggle = <T extends string>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <>
      <PageHero kicker="Goals · optional" title="Your goals" desc="Pick the parts you're thinking about, what you want the car to feel like, a budget and who will install it. Every later step — real builds, parts, prices, shops — is filtered by this.">
        {car ? (
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm hairline">
            <Car size={14} className="text-ok" /> {car.year} {car.make} {car.model} {car.trim}
            {car.mods.length > 0 && <span className="text-muted">· has {car.mods.join(", ")}</span>}
          </div>
        ) : (
          <Link href="/garage" className="mt-6 inline-flex items-center gap-2 rounded-full bg-warn/10 px-4 py-2 text-sm text-warn">
            <Car size={14} /> Add your car first for car-specific results →
          </Link>
        )}
      </PageHero>
      <div className="mx-auto max-w-[1500px] space-y-12 px-5 md:px-10">
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-display text-xl">1 · PARTS TO CHANGE</h2>
            <span className="text-xs text-muted">{goals.categories.length} selected</span>
          </div>
          <motion.div animate={nudge ? { x: [0, -8, 8, -4, 0] } : {}} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((c, i) => {
              const on = goals.categories.includes(c.id);
              return (
                <motion.button
                  key={c.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setGoals({ categories: toggle(goals.categories, c.id) })}
                  className={`relative overflow-hidden rounded-3xl border p-5 text-left transition ${on ? "border-accent bg-accent/10" : "border-line bg-bg2 hover:border-line2"}`}
                  aria-pressed={on}
                >
                  <div className="text-2xl">{ICON[c.id]}</div>
                  <div className="mt-4 text-sm font-medium">{c.label}</div>
                  <div className="text-[11px] text-muted">{DESC[c.id]}</div>
                  <motion.span animate={{ scale: on ? 1 : 0 }} className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-black">
                    <Check size={13} />
                  </motion.span>
                </motion.button>
              );
            })}
          </motion.div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-xl">2 · WHAT SHOULD IT FEEL LIKE?</h2>
          <div className="flex flex-wrap gap-2">
            {PURPOSES.map((p) => {
              const on = goals.purposes.includes(p.id);
              return (
                <button key={p.id} onClick={() => setGoals({ purposes: toggle(goals.purposes, p.id) })} className={`rounded-full border px-4 py-2.5 text-sm transition ${on ? "border-accent bg-accent text-black" : "border-line hover:border-line2"}`}>
                  {p.l}
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-line p-6">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-xl">3 · BUDGET</h2>
              <span className="font-display text-3xl text-accent">
                <Ticker value={goals.budget} format={usd} />
              </span>
            </div>
            <input type="range" min={500} max={30000} step={250} value={goals.budget} onChange={(e) => setGoals({ budget: +e.target.value })} className="mt-6 w-full" aria-label="Budget" />
            <div className="mt-2 flex justify-between text-[11px] text-muted">
              <span>$500</span>
              <span>All-in, including install</span>
              <span>$30k</span>
            </div>
          </div>
          <div className="rounded-3xl border border-line p-6">
            <h2 className="font-display text-xl">4 · WHO INSTALLS?</h2>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {([
                ["diy", "Myself", "Labour = $0 where possible"],
                ["shop", "A shop", "Labour included"],
                ["undecided", "Not sure", "Show both"],
              ] as const).map(([k, l, d]) => (
                <button key={k} onClick={() => setGoals({ install: k })} className={`rounded-2xl border p-4 text-left transition ${goals.install === k ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
                  <Wrench size={16} className={goals.install === k ? "text-accent" : "text-muted"} />
                  <div className="mt-3 text-sm">{l}</div>
                  <div className="text-[11px] text-muted">{d}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-dashed border-line2 p-6">
          <button onClick={() => window.dispatchEvent(new Event("open-advisor"))} className="flex items-center gap-2 text-sm text-fuchsia-300">
            <Sparkles size={15} /> Not sure? Describe it to the Advisor
          </button>
          <button
            onClick={() => {
              if (!goals.categories.length) {
                setNudge(true);
                setTimeout(() => setNudge(false), 500);
                return;
              }
              router.push(`/inspiration?cat=${goals.categories[0]}`);
            }}
            className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black"
          >
            See real builds of my car <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </>
  );
}
