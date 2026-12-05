"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Maximize2, Orbit, Rotate3d, Sparkles } from "lucide-react";
import { BuildConfig, STOCK, lineItems, totals, usd } from "@/lib/build";
import { WHEELS, makePaints, PAINTS } from "@/lib/catalog";
import { matchSpec } from "@/lib/vehicles";
import { MyCarScene } from "@/components/MyCarScene";
import { BuildSwitcher, buildsFor } from "@/components/BuildSwitcher";
import { Showcase } from "@/components/Showcase";
import { WheelThumb } from "@/components/RimIcon";
import { useWheelModels } from "@/components/three/WheelRim";
import type { SceneHandle } from "@/components/three/CarScene";
import { MyCar, useSpec, useStore } from "@/lib/store";
import { useHydrated } from "@/components/ui";

/* Home = the configurator itself (reference: OEM configurator — make top-left, price top-right,
   car in profile on a turntable, three option cards along the bottom). */

const DEMO_CAR: MyCar = { year: 2024, make: "BMW", model: "M4", trim: "Competition", specSource: "curated", location: "", mods: [], color: { name: "Brooklyn Grey", hex: "#8c9091", finish: "metallic" } };
const DEMO_CFG: BuildConfig = { ...STOCK, wheel: { id: "volk-te37-ultra", dia: 19, finish: "bronze" }, tire: "michelin-ps4s", height: "springs" };
// the showcase fleet — the home page always demonstrates the product on these, never on the visitor's own car
const FLEET: { car: MyCar; cfg: BuildConfig }[] = [
  { car: DEMO_CAR, cfg: { ...DEMO_CFG, paint: { color: "hex:#0f5e48|Isle of Man Green", finish: "metallic", method: "paint" }, aero: { ...STOCK.aero, lip: true, wing: "ducktail", trim: "carbon", picks: { lip: "adro-lip", wing: "adro-ducktail" } } } },
  { car: { year: 2022, make: "Porsche", model: "911", trim: "Carrera S", specSource: "curated", location: "", mods: [], color: { name: "GT Silver", hex: "#a6a9ad", finish: "metallic" } }, cfg: { ...STOCK, wheel: { id: "hre-522m", dia: 20, finish: "brushed" }, height: "springs", paint: { color: "hex:#1d5fb3|Shark Blue", finish: "gloss", method: "paint" } } },
  { car: { year: 2023, make: "Toyota", model: "Supra", trim: "3.0 Premium", specSource: "curated", location: "", mods: [], color: { name: "Renaissance Red", hex: "#b3121b", finish: "gloss" } }, cfg: { ...STOCK, wheel: { id: "bbs-lm", dia: 19, finish: "gold" }, height: "coilovers", aero: { ...STOCK.aero, lip: true, skirts: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts", wing: "adro-swan" } } } },
];

type AeroOpt = { id: string; label: string; aero: BuildConfig["aero"] };
const AERO_OPTS: AeroOpt[] = [
  { id: "none", label: "Factory", aero: STOCK.aero },
  { id: "lip", label: "Lip kit", aero: { ...STOCK.aero, lip: true, skirts: true, trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts" } } },
  { id: "duck", label: "Ducktail", aero: { ...STOCK.aero, lip: true, wing: "ducktail", trim: "carbon", picks: { lip: "adro-lip", wing: "adro-ducktail" } } },
  { id: "swan", label: "Swan-neck", aero: { lip: true, skirts: true, diffuser: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts", diffuser: "adro-diffuser", wing: "adro-swan" } } },
  { id: "gt", label: "GT wing", aero: { lip: true, skirts: true, diffuser: true, wing: "gtwing", trim: "carbon", picks: { lip: "verus-splitter", wing: "apr-gtc300" } } },
];
const aeroId = (a: BuildConfig["aero"]) => (a.wing === "gtwing" ? "gt" : a.wing === "swan" ? "swan" : a.wing === "ducktail" ? "duck" : a.lip || a.skirts ? "lip" : "none");

function AeroGlyph({ id, on }: { id: string; on: boolean }) {
  const c = on ? "#17171c" : "#8b8a96";
  return (
    <svg viewBox="0 0 64 40" width="56" height="35" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 30h56M8 30c0-6 4-9 10-10l8-8c2-2 5-3 9-3h8c5 0 9 3 12 9l3 5c1 2 1 5 1 7" />
      {id !== "none" && <path d="M4 33h14" stroke="#ff5a1f" strokeWidth="2.5" />}
      {id === "duck" && <path d="M50 17l8-4" stroke="#ff5a1f" strokeWidth="2.5" />}
      {id === "swan" && <path d="M50 16c0-5 2-8 5-9M46 6h14" stroke="#ff5a1f" strokeWidth="2.5" />}
      {id === "gt" && <path d="M52 17V7M45 6h15" stroke="#ff5a1f" strokeWidth="2.5" />}
    </svg>
  );
}

function Card({ title, children, onPrev, onNext, delay }: { title: string; children: React.ReactNode; onPrev?: () => void; onNext?: () => void; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="relative w-[78vw] shrink-0 snap-center rounded-[22px] bg-white px-4 pb-4 pt-3 shadow-[0_10px_40px_rgba(40,38,70,.10)] sm:w-auto">
      <div className="text-center text-[10px] font-bold uppercase tracking-[0.18em] text-[#17171c]" style={{ fontStretch: "112%" }}>{title}</div>
      <div className="mt-2 flex h-[72px] items-center justify-center gap-2">
        {onPrev && <button onClick={onPrev} aria-label={`Previous ${title}`} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-black/40 transition hover:bg-black/5 hover:text-black"><ChevronLeft size={16} /></button>}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2.5">{children}</div>
        {onNext && <button onClick={onNext} aria-label={`Next ${title}`} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-black/40 transition hover:bg-black/5 hover:text-black"><ChevronRight size={16} /></button>}
      </div>
    </motion.div>
  );
}

export function HomeStage() {
  const h = useHydrated();
  const myCar = useStore((s) => s.car);
  const storeCfg = useStore((s) => s.config);
  const storeSet = useStore((s) => s.set);
  const saved = useStore((s) => s.saved);
  const activeBuild = useStore((s) => s.activeBuild);
  const garage = useStore((s) => s.garage);
  const switchCar = useStore((s) => s.switchCar);
  const mySpec = useSpec();
  const router = useRouter();
  const [fi, setFi] = useState(0);
  const [cfgs, setCfgs] = useState<BuildConfig[]>(() => FLEET.map((f) => f.cfg));
  const [intro, setIntro] = useState(true);
  const [spin, setSpin] = useState(false);
  const [view, setView] = useState(0);
  const [show, setShow] = useState(false);
  const [aspect, setAspect] = useState(1.7);
  const scene = useRef<SceneHandle>(null);
  const models = useWheelModels();
  useEffect(() => {
    const on = () => setAspect(window.innerWidth / window.innerHeight);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const owner = h && !!myCar;
  const car = FLEET[fi].car;
  const cfg = cfgs[fi];
  const update = (fn: (c: BuildConfig) => BuildConfig) => setCfgs((all) => all.map((c, i) => (i === fi ? fn(c) : c)));
  const spec = matchSpec(car.make, car.model, car.year);
  // entrance: the car arrives three-quarter on, then the camera settles into the configurator profile
  useEffect(() => {
    setView(0);
    const a = setTimeout(() => scene.current?.goto("config"), 2600);
    const b = setTimeout(() => setIntro(false), 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [fi]);
  const go = (d: number) => { setIntro(true); setPPage(0); setFi((i) => (i + d + FLEET.length) % FLEET.length); };
  const t = totals(lineItems(cfg, spec, car.trim));
  const buildName: string | undefined = undefined;

  // colours: the make's factory palette (falls back to the generic palette)
  const paints = useMemo(() => {
    const mk = makePaints(car.make);
    const list = mk.length ? mk : PAINTS.filter((p) => p.hex).map((p) => ({ name: p.name, hex: p.hex, finish: "gloss" as const }));
    const base = car.color && !list.some((p) => p.hex === car.color!.hex) ? [{ ...car.color }] : [];
    return [...base, ...list];
  }, [car.make, car.color]);
  const curHex = cfg.paint.color.startsWith("hex:") ? cfg.paint.color.slice(4, 11) : cfg.paint.color === "stock" ? car.color?.hex : PAINTS.find((p) => p.id === cfg.paint.color)?.hex;
  const [pPage, setPPage] = useState(0);
  const perPage = 4;
  const pages = Math.max(1, Math.ceil(paints.length / perPage));

  // wheels: real 3D models first
  const wheels = useMemo(() => [...WHEELS].sort((a, b) => Number(!!models[b.id]) - Number(!!models[a.id])).slice(0, 16), [models]);
  const wIdx = Math.max(0, wheels.findIndex((w) => w.id === cfg.wheel?.id));
  const pickWheel = (i: number) => {
    const w = wheels[(i + wheels.length) % wheels.length];
    const oe = spec?.oe.dia ?? 19;
    const dia = w.sizes.includes(oe + 1) ? oe + 1 : w.sizes.includes(oe) ? oe : w.sizes[Math.floor(w.sizes.length / 2)];
    update((c) => ({ ...c, wheel: { id: w.id, dia, finish: w.finishes[0].id } }));
  };
  const aIdx = AERO_OPTS.findIndex((a) => a.id === aeroId(cfg.aero));
  const pickAero = (i: number) => update((c) => ({ ...c, aero: AERO_OPTS[(i + AERO_OPTS.length) % AERO_OPTS.length].aero }));

  const VIEWS = ["config", "gt", "rear"] as const;
  const nextView = () => {
    const v = (view + 1) % VIEWS.length;
    setView(v);
    scene.current?.goto(VIEWS[v]);
  };
  const fov = aspect > 1.5 ? 20 : aspect > 1 ? 30 : 50;

  if (!h) return <section className="h-[100svh] min-h-[720px] bg-[#dedde5]" />;
  return (
    <section className="relative h-[100svh] min-h-[720px] overflow-hidden bg-[#dedde5] text-[#17171c]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,#ecebf2_0%,#dedde5_55%,#cfcdd9_100%)]" />
      {/* the car */}
      {/* giant model name behind the car */}
      <div className="pointer-events-none absolute inset-x-0 top-[17%] flex justify-center overflow-hidden" aria-hidden>
        <AnimatePresence mode="wait">
          <motion.div key={fi} initial={{ opacity: 0, y: 80, letterSpacing: "0.2em" }} animate={{ opacity: 1, y: 0, letterSpacing: "-0.02em" }} exit={{ opacity: 0, y: -60 }} transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }} className="font-display whitespace-nowrap text-[clamp(120px,27vw,430px)] leading-none text-white/70 mix-blend-soft-light" style={{ WebkitTextStroke: "1px rgba(23,23,28,.10)" }}>{car.model.toUpperCase()}</motion.div>
        </AnimatePresence>
      </div>
      <motion.div key={fi} initial={{ opacity: 0, x: 260 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-x-0 bottom-[150px] top-[70px] md:bottom-[170px]">
        <MyCarScene key={`${fov}-${fi}`} sceneRef={scene} forCar={car} config={cfg} className="h-full w-full" mode="paper" initial="gt" fov={fov} scrollZoom={false} autoRotate={spin} lightLoader />
      </motion.div>

      {/* top-left: make / model */}
      <div className="pointer-events-none absolute left-5 top-[92px] z-10 md:left-12 md:top-[112px]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.8 }}>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#17171c] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Live demo · try it</div>
          <h1 className="font-display text-[clamp(34px,4.4vw,64px)] leading-none">{car.make}</h1>
          <div className="mt-1.5 text-[13px] text-black/55">{car.model}{car.trim ? ` ${car.trim}` : ""} · {car.year}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="pointer-events-auto mt-5 flex flex-wrap items-center gap-2">
          {owner ? (
            <Link href="/preview?tab=configure" className="group flex items-center gap-2 rounded-full bg-[#17171c] px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-accent hover:text-black">Enter my garage · {myCar!.make} {myCar!.model} <ArrowRight size={14} className="transition group-hover:translate-x-0.5" /></Link>
          ) : (
            <Link href="/garage" className="group flex items-center gap-2 rounded-full bg-[#17171c] px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-accent hover:text-black">Start with your car <ArrowRight size={14} className="transition group-hover:translate-x-0.5" /></Link>
          )}
          <button onClick={() => setShow(true)} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-3 text-[13px] font-medium shadow-[0_4px_18px_rgba(40,38,70,.10)] transition hover:bg-black/5"><Sparkles size={13} /> Watch the reveal</button>
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-3 max-w-[280px] text-[12px] leading-relaxed text-black/50">See any colour, wheel or aero part on the car before you buy it — with fitment checked and the price worked out. Try it here, then do it on your own car.</motion.p>
      </div>

      {/* top-right: price */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.8 }} className="absolute right-5 top-[92px] z-10 text-right md:right-12 md:top-[116px]">
        <div className="text-[clamp(18px,1.9vw,26px)] font-bold tabular-nums" style={{ fontStretch: "110%" }}>{t.low > 0 ? usd(t.low) : "$0"}{t.high > t.low && <span className="text-black/35"> – {usd(t.high)}</span>}</div>
        <Link href={owner ? "/preview?tab=configure" : "/garage"} className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] text-black/50 hover:text-black">{t.low > 0 ? "Parts + install · all prices" : "Factory spec · nothing changed yet"} <ChevronRight size={11} /></Link>
      </motion.div>

      {/* right rail */}
      <div className="absolute right-5 top-1/2 z-10 hidden -translate-y-[90%] flex-col gap-2 md:right-12 md:flex">
        {[
          { icon: <Rotate3d size={14} />, label: spin ? "Stop turntable" : "Spin turntable", on: spin, fn: () => setSpin((s) => !s) },
          { icon: <Orbit size={14} />, label: "Next view", on: false, fn: nextView },
          { icon: <Maximize2 size={13} />, label: owner ? "Open in studio" : "Start with your car", on: false, fn: () => router.push(owner ? "/preview?tab=configure" : "/garage") },
        ].map((b) => (
          <button key={b.label} onClick={b.fn} title={b.label} aria-label={b.label} className={`flex h-9 w-9 items-center justify-center rounded-full shadow-[0_4px_18px_rgba(40,38,70,.12)] transition hover:scale-110 ${b.on ? "bg-accent text-black" : "bg-white text-black/70"}`}>{b.icon}</button>
        ))}
      </div>

      {/* turntable handle + builds */}
      <div className="absolute inset-x-0 bottom-[150px] z-10 flex flex-col items-center gap-2 md:bottom-[172px]">
        <div className="flex items-center gap-1 rounded-full bg-white px-1 py-1 shadow-[0_4px_18px_rgba(40,38,70,.12)]">
          <button onClick={() => scene.current?.rotate(-45)} aria-label="Rotate left" className="flex h-6 w-6 items-center justify-center rounded-full text-black/60 hover:bg-black/5"><ChevronLeft size={13} /></button>
          <span className="px-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-black/40">Drag to rotate</span>
          <button onClick={() => scene.current?.rotate(45)} aria-label="Rotate right" className="flex h-6 w-6 items-center justify-center rounded-full text-black/60 hover:bg-black/5"><ChevronRight size={13} /></button>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-white px-2 py-1.5 shadow-[0_4px_18px_rgba(40,38,70,.12)]">
          <button onClick={() => go(-1)} aria-label="Previous car" className="flex h-6 w-6 items-center justify-center rounded-full text-black/60 hover:bg-black/5"><ChevronLeft size={13} /></button>
          {FLEET.map((f, i) => (
            <button key={f.car.model} onClick={() => { if (i !== fi) { setIntro(true); setPPage(0); setFi(i); } }} className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${i === fi ? "bg-[#17171c] text-white" : "text-black/55 hover:bg-black/5"}`}>{f.car.make} {f.car.model}</button>
          ))}
          <button onClick={() => go(1)} aria-label="Next car" className="flex h-6 w-6 items-center justify-center rounded-full text-black/60 hover:bg-black/5"><ChevronRight size={13} /></button>
        </div>
      </div>

      {/* bottom: three option cards */}
      <div className="no-scrollbar absolute inset-x-0 bottom-4 z-20 mx-auto flex max-w-[980px] snap-x gap-2.5 overflow-x-auto px-3 sm:grid sm:grid-cols-3 sm:overflow-visible md:inset-x-10 md:bottom-7 md:gap-4 md:px-0">
        <Card title="Colours" delay={0.7} onPrev={pages > 1 ? () => setPPage((p) => (p - 1 + pages) % pages) : undefined} onNext={pages > 1 ? () => setPPage((p) => (p + 1) % pages) : undefined}>
          {paints.slice(pPage * perPage, pPage * perPage + perPage).map((p) => {
            const on = curHex?.toLowerCase() === p.hex.toLowerCase();
            return (
              <button key={p.name} title={p.name} aria-label={p.name} onClick={() => update((c) => ({ ...c, paint: car.color?.hex === p.hex ? { ...STOCK.paint } : { color: `hex:${p.hex}|${p.name}`, finish: p.finish ?? "gloss", method: c.paint.method ?? "wrap" } }))} className={`relative h-10 w-10 shrink-0 rounded-full transition hover:scale-110 ${on ? "ring-2 ring-[#17171c] ring-offset-2 ring-offset-white" : ""}`} style={{ background: `radial-gradient(circle at 32% 28%, #ffffff90, ${p.hex} 46%, ${p.hex} 70%, #00000055 130%)`, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08)" }} />
            );
          })}
        </Card>
        <Card title="Wheels" delay={0.8} onPrev={() => pickWheel(wIdx - 1)} onNext={() => pickWheel(wIdx + 1)}>
          {[-1, 0, 1].map((d) => {
            const w = wheels[(wIdx + d + wheels.length) % wheels.length];
            const on = d === 0 && !!cfg.wheel;
            return (
              <button key={`${w.id}${d}`} onClick={() => pickWheel(wIdx + d)} title={`${w.brand} ${w.model}`} className={`shrink-0 transition ${d === 0 ? "scale-100" : "scale-[.78] opacity-70 hover:opacity-100"}`}>
                <WheelThumb id={w.id} design={w.design} color="#6f7078" size={d === 0 ? 68 : 56} className={on ? "drop-shadow-[0_4px_10px_rgba(0,0,0,.25)]" : ""} />
              </button>
            );
          })}
        </Card>
        <Card title="Aero" delay={0.9} onPrev={() => pickAero(aIdx - 1)} onNext={() => pickAero(aIdx + 1)}>
          {[-1, 0, 1].map((d) => {
            const a = AERO_OPTS[(aIdx + d + AERO_OPTS.length) % AERO_OPTS.length];
            return (
              <button key={a.id} onClick={() => pickAero(aIdx + d)} className={`flex shrink-0 flex-col items-center transition ${d === 0 ? "" : "scale-[.8] opacity-60 hover:opacity-100"}`}>
                <AeroGlyph id={a.id} on={d === 0} />
                <span className={`text-[9px] font-semibold uppercase tracking-[0.1em] ${d === 0 ? "text-[#17171c]" : "text-black/45"}`}>{a.label}</span>
              </button>
            );
          })}
        </Card>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-[104px] z-10 hidden text-center text-[11px] text-black/45 md:bottom-[124px] sm:block">
        {cfg.wheel ? `${WHEELS.find((w) => w.id === cfg.wheel!.id)?.brand} ${WHEELS.find((w) => w.id === cfg.wheel!.id)?.model} ${cfg.wheel.dia}″` : "Factory wheels"}
      </div>
      <AnimatePresence>{show && <Showcase car={car} config={cfg} name={buildName} onClose={() => setShow(false)} onStudio={() => router.push(owner ? "/preview?tab=configure" : "/garage")} />}</AnimatePresence>
    </section>
  );
}

/** The whole product in four steps — always visible under the stage so nobody has to guess. */
export function HowItWorks() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const cfg = useStore((s) => s.config);
  const saved = useStore((s) => s.saved.length);
  const modified = JSON.stringify(cfg) !== JSON.stringify(STOCK);
  const steps = [
    { n: "01", t: "Add your car", d: "Make, model, year, trim and your factory colour — shown in 3D like an OEM configurator.", href: "/garage", cta: car ? `${car.year} ${car.make} ${car.model}` : "Choose my car", done: h && !!car },
    { n: "02", t: "Build it in the studio", d: "Real wheels, aero, stance, paint and more on your own car. Fitment is checked as you go.", href: "/preview?tab=configure", cta: "Open studio", done: h && modified },
    { n: "03", t: "Borrow from real builds", d: "Live builds of your model from tuner sites and owner forums. Apply one to your car in a tap.", href: "/inspiration", cta: "See builds", done: false },
    { n: "04", t: "Price it and book a shop", d: "Parts and labour, itemised. Save the build, reveal it, send it to a shop near you.", href: "/cost", cta: "See the quote", done: h && saved > 0 },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-16 md:px-10">
      <div className="hud-label">How it works</div>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        {steps.map((s, i) => (
          <Link key={s.n} href={s.href} className={`group relative flex flex-col rounded-[22px] border p-5 transition ${i === current ? "border-accent/60 bg-accent/[0.07]" : "border-line bg-bg2 hover:border-line2"}`} data-cursor="hover">
            <div className="flex items-center justify-between">
              <span className={`font-display text-2xl ${i === current ? "text-accent" : s.done ? "text-ok" : "text-white/30"}`}>{s.n}</span>
              {s.done ? <span className="rounded-full bg-ok/15 px-2 py-0.5 text-[10px] text-ok">Done</span> : i === current ? <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-black">Next</span> : null}
            </div>
            <div className="mt-4 text-[15px] font-semibold">{s.t}</div>
            <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">{s.d}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink">{s.cta} <ArrowRight size={12} className="transition group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
