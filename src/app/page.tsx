"use client";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Box, CheckCircle2, CircleDollarSign, Car, Sparkles } from "lucide-react";
import { BuildConfig, FIT_COLOR, FIT_LABEL, FitStatus, STOCK } from "@/lib/build";
import { CATEGORIES, PAINTS, TIRES, WHEELS } from "@/lib/catalog";
import { VEHICLES } from "@/lib/vehicles";
import { BUILDS } from "@/lib/inspiration";
import { useStore } from "@/lib/store";
import { VehiclePicker } from "@/components/VehiclePicker";
import { BuildCard } from "@/components/BuildCard";
import { Counter, Reveal, SectionHead, SplitText, useHydrated } from "@/components/ui";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });

const SHOWCASE: BuildConfig[] = [
  { ...STOCK, wheel: { id: "volk-te37-ultra", dia: 20, finish: "bronze" }, paint: { color: "obsidian", finish: "gloss", method: "wrap" }, brakes: { caliper: "yellow", bbk: false }, height: "springs" },
  { ...STOCK, wheel: { id: "bbs-cir", dia: 20, finish: "silver" }, paint: { color: "nardo", finish: "satin", method: "wrap" }, aero: { lip: true, skirts: true, diffuser: false, wing: "ducktail", trim: "carbon" }, brakes: { caliper: "blue", bbk: false }, height: "coilovers" },
  { ...STOCK, wheel: { id: "apex-ec7", dia: 19, finish: "anthracite" }, paint: { color: "rosso", finish: "gloss", method: "wrap" }, aero: { lip: true, skirts: true, diffuser: true, wing: "gtwing", trim: "carbon" }, brakes: { caliper: "red", bbk: true }, height: "coilovers" },
  { ...STOCK, wheel: { id: "vossen-hf5", dia: 20, finish: "black" }, paint: { color: "miami", finish: "metallic", method: "wrap" }, aero: { lip: true, skirts: false, diffuser: false, wing: "none", trim: "black" }, tint: "20", height: "springs" },
];
const SHOW_LABEL = ["Bronze forged six-spoke", "Satin Nardo · carbon aero", "Track spec · GT wing", "Miami Blue · split five-spoke"];

export default function Home() {
  return (
    <>
      <Hero />
      <Strip />
      <PickCar />
      <HowItWorks />
      <Everything />
      <Featured />
      <Trust />
      <FinalCta />
    </>
  );
}

function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const op = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cfg, setCfg] = useState<BuildConfig>(SHOWCASE[0]);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % SHOWCASE.length), 4200);
    return () => clearInterval(t);
  }, [paused]);
  useEffect(() => {
    if (!paused) setCfg(SHOWCASE[i]);
  }, [i, paused]);
  return (
    <section ref={ref} className="relative h-[100svh] min-h-[700px] overflow-hidden bg-[#060608]">
      <motion.div initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
        <CarScene config={cfg} autoRotate className="h-full w-full" initial="hero" />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-transparent to-black/50" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-black/70 to-transparent" />
      <motion.div style={{ y, opacity: op }} className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-14 md:px-10 md:pb-16">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="hud-label mb-5 flex items-center gap-3 !text-white/70">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent text-accent" /> Real-time 3D car configurator
        </motion.div>
        <h1 className="font-display text-[12vw] leading-[0.86] md:text-[7.4vw]">
          <SplitText text="SEE IT ON" delay={0.4} />
          <br />
          <SplitText text="YOUR CAR." delay={0.7} />
        </h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="mt-5 max-w-lg text-base text-white/75 md:text-lg">
          Exhaust, wheels, carbon, paint, stance — see it on your exact car in 3D, hear it, find real builds of your model, compare real parts and prices, and get it installed nearby.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3">
          <a href="#pick" className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black" data-cursor="hover">
            Start with your car <ArrowDown size={15} className="transition group-hover:translate-y-0.5" />
          </a>
          <Link href="/preview?tab=configure" className="glass flex items-center gap-2 rounded-full px-6 py-3.5 text-sm" data-cursor="hover">
            <Box size={15} /> Jump into 3D
          </Link>
        </motion.div>
      </motion.div>
      {/* live paint / build switcher */}
      <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.8 }} className="absolute bottom-16 right-5 z-20 hidden w-72 md:right-10 md:block">
        <div className="glass rounded-2xl p-4">
          <div className="hud-label mb-2 flex justify-between">
            Live preview <span className="text-white/40">drag to rotate</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={paused ? "custom" : i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mb-3 text-sm">
              {paused ? "Your pick" : SHOW_LABEL[i]}
            </motion.div>
          </AnimatePresence>
          <div className="flex gap-1.5">
            {PAINTS.filter((p) => p.hex).slice(0, 9).map((p) => (
              <button key={p.id} onClick={() => { setPaused(true); setCfg((c) => ({ ...c, paint: { ...c.paint, color: p.id } })); }} className="h-6 w-6 rounded-full border border-white/20 transition hover:scale-125" style={{ background: p.hex }} aria-label={`Paint ${p.name}`} />
            ))}
          </div>
          <div className="mt-3 flex gap-1">
            {SHOWCASE.map((_, k) => (
              <button key={k} onClick={() => { setPaused(false); setI(k); }} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15" aria-label={`Show build ${k + 1}`}>
                {!paused && k === i && <motion.span key={i} className="block h-full bg-accent" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 4.2, ease: "linear" }} />}
                {(paused || k !== i) && k < i && <span className="block h-full w-full bg-white/40" />}
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function Strip() {
  const items = [
    { n: VEHICLES.length, l: "Platforms with fitment specs", s: "every US model selectable" },
    { n: WHEELS.reduce((s, w) => s + w.sizes.length * w.widths.length * w.offsets.length * w.bolts.length, 0), l: "Wheel size combinations", s: `${WHEELS.length} designs` },
    { n: TIRES.length * 11, l: "Tire options", s: "sized to ±3% of factory" },
    { n: CATEGORIES.length, l: "Part categories in 3D", s: "wheels → tint" },
  ];
  return (
    <section className="border-y border-line">
      <div className="mx-auto grid max-w-[1500px] grid-cols-2 divide-x divide-line md:grid-cols-4">
        {items.map((x) => (
          <div key={x.l} className="px-5 py-8 md:px-10">
            <Counter to={x.n} className="font-display text-3xl md:text-5xl" />
            <div className="mt-2 text-sm">{x.l}</div>
            <div className="hud-label mt-1">{x.s}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function PickCar() {
  const router = useRouter();
  const h = useHydrated();
  const car = useStore((s) => s.car);
  return (
    <section id="pick" className="mx-auto max-w-[1500px] scroll-mt-24 px-5 py-24 md:px-10">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div>
          <SectionHead kicker="Step 1 · Your car" title="START WITH YOUR CAR" desc="Every make and model sold in the US. We load bolt pattern, center bore, factory sizes and brake package so every part you try is checked against your car." />
          {h && car && (
            <Link href="/goals" className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm hairline hover:bg-white/10">
              <Car size={14} className="text-ok" /> Continue with {car.year} {car.make} {car.model} <ArrowRight size={13} />
            </Link>
          )}
        </div>
        <Reveal>
          <VehiclePicker cta="Next: choose what to change" onDone={() => router.push("/goals")} />
        </Reveal>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { n: "01", t: "Your car", d: "Year, make, model, trim, current mods, a photo.", href: "/garage" },
    { n: "02", t: "Goals", d: "Wheels? Exhaust? Carbon? Sportier, lower, daily? Budget and who installs.", href: "/goals" },
    { n: "03", t: "Real builds", d: "Your exact model modified, found live on the web — photos, sound clips, 3D.", href: "/inspiration" },
    { n: "04", t: "Preview", d: "Your exact car in detailed 3D, a mod configurator, and wheels on your own photo.", href: "/preview" },
    { n: "05", t: "Parts & fit", d: "Real products for your car with prices and fitment — compare side by side.", href: "/parts" },
    { n: "06", t: "Cost", d: "Parts + labour + alignment, budget check, DIY vs shop.", href: "/cost" },
    { n: "07", t: "Buy & install", d: "Buy links and shops near you that do this work. One-tap quote request.", href: "/shops" },
    { n: "08", t: "Plan", d: "Save versions, track status, share with friends or your shop.", href: "/plan" },
  ];
  return (
    <section className="relative mx-auto max-w-[1500px] px-5 py-24 md:px-10">
      <SectionHead kicker="How it works" title="FROM IDEA TO INSTALLED" desc="Eight steps, always visible in the bar at the top. Jump to any step — your car and choices carry through." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={(i % 4) * 0.08}>
            <Link href={s.href} className="group relative flex h-full flex-col rounded-3xl border border-line bg-bg2 p-6 transition hover:-translate-y-1 hover:border-line2" data-cursor="hover">
              <div className="font-mono text-xs text-accent">{s.n}</div>
              <div className="mt-6 font-display text-lg">{s.t}</div>
              <p className="mt-2 flex-1 text-sm text-muted">{s.d}</p>
              <ArrowRight size={16} className="mt-4 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Everything() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-70%"]);
  const cards = [
    { c: "Wheels", id: "wheels", d: `${WHEELS.length} designs · 17–22 in · finishes`, extra: "Parametric 3D rims mounted at your car's hubs" },
    { c: "Exhaust", id: "exhaust", d: "Axle-back · cat-back · titanium", extra: "Tip finishes in 3D + real sound clips of your model" },
    { c: "Carbon & Aero", id: "aero", d: "Lip · skirts · diffuser · ducktail · GT wing", extra: "Real carbon-weave material, gloss or matte" },
    { c: "Paint & Wrap", id: "paint", d: `${PAINTS.length - 1} colours × 4 finishes`, extra: "Gloss, metallic, satin, matte — wrap or respray" },
    { c: "Suspension", id: "height", d: "Springs · coilovers · air", extra: "Watch the body drop over the wheels" },
    { c: "Brakes", id: "brakes", d: "Caliper colour · big-brake kits", extra: "BBK checks your wheel diameter" },
    { c: "Lighting & Interior", id: "lighting", d: "Smoked tails · leather colours", extra: "Cabin visible on the open-top body" },
    { c: "Window Tint", id: "tint", d: "70 / 35 / 20 / 5% VLT", extra: "State-law note on every option" },
  ];
  return (
    <section ref={ref} className="relative h-[240vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="mx-auto mb-10 w-full max-w-[1500px] px-5 md:px-10">
          <SectionHead kicker="Build in 3D" title="CHANGE ANYTHING" desc="Seven categories render on the car in real time. Every option carries a fit status and a price." />
        </div>
        <motion.div style={{ x }} className="flex gap-5 pl-5 md:pl-10">
          {cards.map((c, i) => (
            <Link key={c.c} href={`/preview?tab=configure&cat=${c.id}`} className="group relative h-[46vh] w-[78vw] shrink-0 overflow-hidden rounded-[28px] border border-line bg-[radial-gradient(ellipse_at_70%_20%,#1d1e24,#08080a_70%)] p-8 md:w-[32vw]" data-cursor="hover">
              <div className="font-mono text-xs text-white/40">0{i + 1}</div>
              <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-accent/10 blur-3xl transition group-hover:bg-accent/25" />
              <div className="absolute inset-x-8 bottom-8">
                <div className="font-display text-3xl md:text-4xl">{c.c}</div>
                <div className="mt-2 text-sm text-white/70">{c.d}</div>
                <div className="mt-1 text-xs text-muted">{c.extra}</div>
                <div className="mt-5 flex items-center gap-1 text-sm text-accent opacity-0 transition group-hover:opacity-100">
                  Open in 3D <ArrowRight size={14} />
                </div>
              </div>
            </Link>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Featured() {
  return (
    <section className="mx-auto max-w-[1500px] px-5 py-24 md:px-10">
      <SectionHead
        kicker="Step 2 · Inspiration"
        title="REAL BUILDS, LOADABLE"
        desc="Find a direction you like, then load it onto your car in 3D with one click."
        right={
          <Link href="/inspiration" className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-white/5">
            All builds <ArrowRight size={14} />
          </Link>
        }
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {BUILDS.slice(0, 4).map((b, i) => (
          <Reveal key={b.id} delay={i * 0.06}>
            <BuildCard b={b} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Trust() {
  const st: { s: FitStatus; d: string }[] = [
    { s: "fits", d: "Every rule passes on your car's data." },
    { s: "confirm", d: "Passes, but something needs a measurement or a part number." },
    { s: "nofit", d: "A rule fails — e.g. wrong bolt pattern or brakes too big." },
    { s: "nodata", d: "We don't have the data. We never guess 'fits'." },
  ];
  return (
    <section className="mx-auto max-w-[1500px] px-5 py-24 md:px-10">
      <div className="grid gap-12 lg:grid-cols-2">
        <div>
          <SectionHead kicker="Trust" title="FIT IS COMPUTED, NOT GUESSED" desc="Fitment comes from deterministic rules on your car's specs — bolt pattern, center bore, diameter vs. brakes, width and offset. The AI can explain a rule; it never decides one." />
          <div className="flex items-center gap-2 text-sm text-muted">
            <CheckCircle2 size={16} className="text-ok" /> Every price shows its source, region and date.
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {st.map((x, i) => (
            <Reveal key={x.s} delay={i * 0.08}>
              <div className="rounded-3xl border border-line p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium" style={{ color: FIT_COLOR[x.s] }}>
                  <span className="pulse-dot h-2 w-2 rounded-full" style={{ background: FIT_COLOR[x.s], color: FIT_COLOR[x.s] }} />
                  {FIT_LABEL[x.s]}
                </div>
                <p className="text-sm text-muted">{x.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-[1500px] px-5 md:px-10">
      <div className="relative overflow-hidden rounded-[36px] border border-line bg-[radial-gradient(ellipse_at_30%_0%,rgba(255,90,31,.25),transparent_60%),#0b0b0e] p-10 md:p-16">
        <div className="streak absolute top-1/2 h-px w-[40vw] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        <h2 className="font-display text-4xl leading-[0.95] md:text-6xl">
          <SplitText text="KNOW IT FITS." />
          <br />
          <span className="text-accent">
            <SplitText text="KNOW THE COST." delay={0.3} />
          </span>
        </h2>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#pick" className="rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black" data-cursor="hover">
            Start with your car
          </a>
          <button onClick={() => window.dispatchEvent(new Event("open-advisor"))} className="glass flex items-center gap-2 rounded-full px-6 py-3.5 text-sm">
            <Sparkles size={14} className="text-fuchsia-300" /> Describe what you want
          </button>
        </div>
      </div>
    </section>
  );
}
