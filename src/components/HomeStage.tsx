"use client";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, ArrowRight, Bookmark, ChevronLeft, ChevronRight, Maximize2, Orbit, Rotate3d, Share, Sparkles } from "lucide-react";
import { BuildConfig, STOCK, lineItems, totals, usd } from "@/lib/build";
import { Category, WHEELS, makePaints, PAINTS } from "@/lib/catalog";
import { matchSpec } from "@/lib/vehicles";
import { MyCarScene } from "@/components/MyCarScene";
import { BuildSwitcher, buildsFor } from "@/components/BuildSwitcher";
import { Showcase } from "@/components/Showcase";
import { WheelThumb } from "@/components/RimIcon";
import { useWheelModels } from "@/components/three/WheelRim";
import type { SceneHandle } from "@/components/three/CarScene";
import { MyCar, useSpec, useStore } from "@/lib/store";
import { Ticker } from "@/components/ui";
import { useHydrated } from "@/components/ui";

/* Home = the configurator itself (reference: OEM configurator — make top-left, price top-right,
   car in profile on a turntable, three option cards along the bottom). */

const DEMO_CAR: MyCar = { year: 2020, make: "Nissan", model: "GT-R", trim: "NISMO", specSource: "curated", location: "", mods: [], modelId: "3ed145f2-2363-44cd-9875-49c2217cf674", color: { name: "Pearl White", hex: "#eeeeea", finish: "metallic" } };
const FLEET_PRICE = [220000, 131000, 57500];
const DEMO_CFG: BuildConfig = { ...STOCK, wheel: { id: "volk-te37-ultra", dia: 19, finish: "bronze" }, tire: "michelin-ps4s", height: "springs" };
const CREDITS = [
  { by: "vecarz", url: "https://creativecommons.org/licenses/by/4.0/" },
  { by: "Ddiaz Design", url: "https://creativecommons.org/licenses/by/4.0/" },
  { by: "Mona x Supercars", url: "https://creativecommons.org/licenses/by/4.0/" },
];
// the showcase fleet — the home page always demonstrates the product on these, never on the visitor's own car
const FLEET: { car: MyCar; cfg: BuildConfig }[] = [
  { car: DEMO_CAR, cfg: { ...DEMO_CFG, paint: { color: "hex:#1c5ab8|Bayside Blue", finish: "metallic", method: "paint" }, aero: { ...STOCK.aero, lip: true, wing: "ducktail", trim: "carbon", picks: { lip: "adro-lip", wing: "adro-ducktail" } } } },
  { car: { year: 2022, make: "Porsche", model: "911", trim: "Carrera S Cabriolet", specSource: "curated", location: "", mods: [], modelId: "5a86ce7b-4ab3-4dc1-8249-657729b819b9", color: { name: "GT Silver", hex: "#a6a9ad", finish: "metallic" } }, cfg: { ...STOCK, wheel: { id: "vossen-hf5", dia: 20, finish: "black" }, height: "springs", paint: { color: "hex:#1d5fb3|Shark Blue", finish: "gloss", method: "paint" } } },
  { car: { year: 2023, make: "Toyota", model: "Supra", trim: "3.0 Premium", specSource: "curated", location: "", mods: [], modelId: "bec9f917-ac63-42e3-a381-9f667367ca0d", color: { name: "Renaissance Red", hex: "#b3121b", finish: "gloss" } }, cfg: { ...STOCK, wheel: { id: "bbs-lm", dia: 19, finish: "gold" }, height: "coilovers", aero: { ...STOCK.aero, lip: true, skirts: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts", wing: "adro-swan" } } } },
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

function Card({ title, children, delay }: { title: string; children: React.ReactNode; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="relative h-[calc(100%+24px)] w-[78vw] shrink-0 snap-center rounded-[18px] bg-white px-4 pt-3 shadow-[0_8px_30px_rgba(40,38,70,.08)] md:w-auto">
      <div className="text-center text-[11px] font-bold uppercase tracking-[0.04em] text-[#141418]">{title}</div>
      <div className="mt-[2.2vh] flex items-center justify-center gap-[1.2vw]">{children}</div>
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
  const [factory, setFactory] = useState(false);
  const [prices, setPrices] = useState(false);
  const [copied, setCopied] = useState(false);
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
  const fov = aspect > 1.5 ? 17 : aspect > 1 ? 26 : 50;

  // lights card (the reference's third card)
  const LIGHTS: { id: string; label: string; l: BuildConfig["lighting"] }[] = [
    { id: "stock", label: "Factory", l: { tails: "stock", heads: "stock" } },
    { id: "smoked", label: "Smoked", l: { tails: "smoked", heads: "tinted" } },
        { id: "yellow", label: "Yellow", l: { tails: "stock", heads: "yellow", on: true } },
    { id: "glow", label: "Underglow", l: { tails: "stock", heads: "stock", on: true, glow: "#2a7bff" } },
  ];
  const lIdx = Math.max(0, LIGHTS.findIndex((x) => x.l.tails === cfg.lighting.tails && x.l.heads === cfg.lighting.heads && !!x.l.glow === !!cfg.lighting.glow));
  const pickLight = (i: number) => update((c) => ({ ...c, lighting: LIGHTS[(i + LIGHTS.length) % LIGHTS.length].l }));
  const cardStep = (d: number) => { setPPage((p) => (p + d + pages) % pages); pickWheel(wIdx + d); pickLight(lIdx + d); };
  const [dir, setDir] = useState(1);
  const switchTo = (d: number) => { setDir(d); go(d); };

  if (!h) return <section className="h-[100svh] min-h-[720px] bg-[#dcdce5]" />;
  const letters = car.make.toUpperCase().split("");
  const msrp = FLEET_PRICE[fi];
  const toggleFactory = () => setFactory((f) => !f);
  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try { if (navigator.share) await navigator.share({ title: `${car.year} ${car.make} ${car.model} on OFFSET`, url }); else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } } catch {}
  };
  const useOnMine = () => {
    if (owner) { storeSet(() => ({ ...cfg })); router.push("/preview?tab=configure"); }
    else router.push("/garage");
  };
  return (
    <section id="try" className="relative h-[100svh] min-h-[680px] overflow-hidden bg-[#dcdce5] text-[#141418]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,#e9e9f0_0%,#dcdce5_60%,#d2d1dc_100%)]" />

      {/* the car: drives in from the right, settles on the turntable, drives out left when switching */}
      <AnimatePresence initial={true} custom={dir} mode="popLayout">
        <motion.div
          key={fi}
          custom={dir}
          variants={{ in: (d: number) => ({ x: d > 0 ? "70vw" : "-70vw", opacity: 0 }), at: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d > 0 ? "-70vw" : "70vw", opacity: 0 }) }}
          initial="in" animate="at" exit="out"
          transition={{ x: { duration: 1.6, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.5 } }}
          className="absolute inset-x-0 bottom-[22vh] top-[14vh]"
        >
          <MyCarScene key={`${fov}-${fi}`} sceneRef={scene} forCar={car} config={factory ? STOCK : cfg} className="h-full w-full" mode="paper" initial="config" fov={fov} scrollZoom={false} autoRotate={spin} lightLoader smallLoader />
        </motion.div>
      </AnimatePresence>

      {/* top-left: make (bold) + model line (small) — reference layout */}
      <div className="pointer-events-none absolute left-[4.5vw] top-[19vh] z-10">
        <h1 key={`m${fi}`} className="flex overflow-hidden text-[clamp(30px,3.3vw,52px)] font-extrabold leading-[1.05] tracking-[-0.01em]" aria-label={car.make}>
          {letters.map((ch, i) => (
            <motion.span key={i} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay: 0.15 + i * 0.045, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="inline-block">{ch === " " ? " " : ch}</motion.span>
          ))}
        </h1>
        <motion.div key={`s${fi}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-1 text-[12px] font-medium uppercase tracking-[0.02em] text-black/70">{car.model} {car.trim}.</motion.div>
      </div>

      {/* top-right: price + All prices */}
      <motion.div key={`p${fi}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }} className="absolute right-[4.5vw] top-[19.5vh] z-20 text-right">
        <div className="text-[clamp(15px,1.35vw,21px)] font-extrabold tabular-nums">$ <Ticker value={msrp} format={(n) => Math.round(n).toLocaleString("en-US")} />.00</div>
        <button onClick={() => setPrices((x) => !x)} className="mt-0.5 inline-flex items-center gap-0.5 text-[12px] text-black/60 transition hover:text-black">All prices <ChevronRight size={12} className={`transition ${prices ? "rotate-90" : ""}`} /></button>
        <AnimatePresence>
          {prices && (
            <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} className="absolute right-0 mt-2 w-[260px] rounded-2xl bg-white p-4 text-left text-[12px] shadow-[0_18px_50px_rgba(40,38,70,.18)]">
              <div className="flex justify-between py-1"><span className="text-black/55">Car · {car.year} {car.model} {car.trim}</span><span className="font-semibold tabular-nums">{usd(msrp)}</span></div>
              <div className="flex justify-between py-1"><span className="text-black/55">This build · parts + install</span><span className="font-semibold tabular-nums">{usd(t.low)}–{usd(t.high)}</span></div>
              <div className="mt-1 flex justify-between border-t border-black/10 pt-2"><span className="font-semibold">All-in</span><span className="font-bold tabular-nums">{usd(msrp + t.low)}+</span></div>
              <p className="mt-2 text-[10.5px] leading-snug text-black/45">Car price is approximate US base MSRP. Parts and labour are estimates — the shop's quote is final.</p>
              <button onClick={useOnMine} className="mt-3 w-full rounded-full bg-[#141418] py-2 text-[12px] font-semibold text-white transition hover:bg-accent hover:text-black">{owner ? `Put this build on my ${myCar!.model}` : "Do this on my car"}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* right rail: save · share · factory/build */}
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.1 }} className="absolute right-[4.5vw] top-[42vh] z-10 hidden flex-col gap-2 md:flex">
        {[
          { icon: <Bookmark size={13} fill="#d01f2b" stroke="#d01f2b" />, label: owner ? `Put this build on my ${myCar!.model}` : "Do this on my car", on: false, fn: useOnMine },
          { icon: <Share size={13} />, label: copied ? "Link copied" : "Share", on: copied, fn: share },
          { icon: <ArrowLeftRight size={13} />, label: factory ? "Show the build" : "Show factory", on: factory, fn: toggleFactory },
        ].map((b) => (
          <button key={b.label} onClick={b.fn} aria-label={b.label} className={`group relative flex h-[34px] w-[34px] items-center justify-center rounded-full shadow-[0_3px_12px_rgba(40,38,70,.10)] transition hover:scale-110 ${b.on ? "bg-[#141418] text-white" : "bg-white text-black/80"}`}>
            {b.icon}
            <span className="pointer-events-none absolute right-11 whitespace-nowrap rounded-full bg-[#141418] px-2.5 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">{b.label}</span>
          </button>
        ))}
      </motion.div>

      {/* the small ‹ › pill under the turntable */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="absolute inset-x-0 bottom-[23.5vh] z-10 flex justify-center">
        <div className="flex items-center rounded-full bg-white px-0.5 py-0.5 shadow-[0_3px_12px_rgba(40,38,70,.10)]">
          <button onClick={() => switchTo(-1)} aria-label="Previous car" className="flex h-[26px] w-[22px] items-center justify-center rounded-full text-black/70 hover:text-black"><ChevronLeft size={12} strokeWidth={2.4} /></button>
          <button onClick={() => switchTo(1)} aria-label="Next car" className="flex h-[26px] w-[22px] items-center justify-center rounded-full text-black/70 hover:text-black"><ChevronRight size={12} strokeWidth={2.4} /></button>
        </div>
      </motion.div>
      <p className="absolute bottom-[19.5vh] left-[4.5vw] z-10 hidden text-[9px] text-black/30 md:block">
        3D model by {CREDITS[fi].by} · <a href={CREDITS[fi].url} target="_blank" rel="noreferrer" className="underline">CC BY 4.0</a>
      </p>

      {/* three option cards along the bottom, running off the bottom edge — Colors / Wheels / Lights */}
      <div className="absolute inset-x-0 bottom-0 z-20 h-[17.5vh] min-h-[118px]">
        <button onClick={() => cardStep(-1)} aria-label="Previous options" className="absolute left-[1.2vw] top-[38%] z-10 hidden h-[30px] w-[30px] items-center justify-center rounded-full bg-white text-black/70 shadow-[0_3px_12px_rgba(40,38,70,.12)] transition hover:scale-110 md:flex"><ChevronLeft size={14} /></button>
        <button onClick={() => cardStep(1)} aria-label="Next options" className="absolute right-[1.2vw] top-[38%] z-10 hidden h-[30px] w-[30px] items-center justify-center rounded-full bg-white text-black/70 shadow-[0_3px_12px_rgba(40,38,70,.12)] transition hover:scale-110 md:flex"><ChevronRight size={14} /></button>
        <div className="no-scrollbar mx-auto flex h-full snap-x gap-[1.6vw] overflow-x-auto px-[4.5vw] md:grid md:grid-cols-3 md:overflow-visible">
          <Card title="Colors" delay={1.0}>
            {paints.slice(pPage * perPage, pPage * perPage + perPage).map((p, i) => {
              const on = curHex?.toLowerCase() === p.hex.toLowerCase();
              return (
                <motion.button key={p.name} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.1 + i * 0.05, type: "spring", stiffness: 300, damping: 18 }} title={p.name} aria-label={p.name} onClick={() => update((c) => ({ ...c, paint: car.color?.hex === p.hex ? { ...STOCK.paint } : { color: `hex:${p.hex}|${p.name}`, finish: p.finish ?? "gloss", method: c.paint.method ?? "wrap" } }))} className={`h-[clamp(30px,3.1vw,46px)] w-[clamp(30px,3.1vw,46px)] shrink-0 rounded-full transition hover:scale-110 ${on ? "ring-2 ring-[#141418] ring-offset-[3px] ring-offset-white" : ""}`} style={{ background: p.hex, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.06)" }} />
              );
            })}
          </Card>
          <Card title="Wheels" delay={1.08}>
            {[-1, 0, 1].map((d) => {
              const w = wheels[(wIdx + d + wheels.length) % wheels.length];
              return (
                <button key={`${w.id}${d}`} onClick={() => pickWheel(wIdx + d)} title={`${w.brand} ${w.model}`} className={`shrink-0 transition hover:scale-105 ${d === 0 ? "" : "opacity-90"}`}>
                  <motion.span className="block" animate={{ rotate: d === 0 ? 360 : 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} key={`r${w.id}${d}`}><WheelThumb id={w.id} design={w.design} color="#8a8b92" size={d === 0 ? 62 : 48} /></motion.span>
                </button>
              );
            })}
          </Card>
          <Card title="Lights" delay={1.16}>
            {[-1, 0, 1].map((d) => {
              const x = LIGHTS[(lIdx + d + LIGHTS.length) % LIGHTS.length];
              return (
                <button key={x.id} onClick={() => pickLight(lIdx + d)} title={x.label} aria-label={x.label} className={`shrink-0 overflow-hidden rounded-full transition hover:scale-105 ${d === 0 ? "h-[62px] w-[62px] ring-[3px] ring-[#141418]" : "h-[46px] w-[46px]"}`}>
                  <LampPhoto id={x.id} body={curHex ?? car.color?.hex ?? "#8a1a1a"} />
                </button>
              );
            })}
          </Card>
        </div>
      </div>
      <AnimatePresence>{show && <Showcase car={car} config={cfg} name={buildName} onClose={() => setShow(false)} onStudio={() => router.push(owner ? "/preview?tab=configure" : "/garage")} />}</AnimatePresence>
    </section>
  );
}

/** Close-up of a tail lamp on the car's own paint, cropped round (reference: photo crops). */
function LampPhoto({ id, body }: { id: string; body: string }) {
  const lamp = id === "smoked" ? "#6a1010" : id === "dark" ? "#2a0606" : id === "yellow" ? "#f2b81b" : "#ff2a32";
  const glow = id === "dark" ? 0.15 : id === "smoked" ? 0.45 : 1;
  const uid = `lp-${id}`;
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={body} stopOpacity="1" /><stop offset="0.55" stopColor={body} stopOpacity="0.8" /><stop offset="1" stopColor="#0c0c0f" /></linearGradient>
        <radialGradient id={`${uid}-g`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={lamp} stopOpacity={0.9 * glow} /><stop offset="1" stopColor={lamp} stopOpacity="0" /></radialGradient>
        <filter id={`${uid}-f`}><feGaussianBlur stdDeviation="1.2" /></filter>
      </defs>
      <rect width="64" height="64" fill={`url(#${uid}-b)`} />
      <path d="M-4 22 C 14 16, 40 14, 70 20 L 70 26 C 40 21, 14 23, -4 29Z" fill="#ffffff" opacity="0.28" />
      <path d="M2 34 L 62 30 L 62 44 L 2 46Z" fill="#141416" />
      <ellipse cx="34" cy="38" rx="30" ry="12" fill={`url(#${uid}-g)`} />
      <path d="M6 37 L 58 33.5 L 58 36.5 L 6 40Z" fill={lamp} filter={`url(#${uid}-f)`} />
      <path d="M10 38.2 L 54 35.2" stroke="#fff" strokeOpacity={0.55 * glow} strokeWidth="0.8" />
      {id === "glow" && <rect x="0" y="56" width="64" height="8" fill="#2a7bff" opacity="0.8" filter={`url(#${uid}-f)`} />}
    </svg>
  );
}

function LampGlyph({ id }: { id: string }) {
  const lamp = id === "smoked" ? "#7a1414" : id === "dark" ? "#2a0808" : "#e0242c";
  return (
    <svg viewBox="0 0 64 40" width="58" height="36" aria-hidden>
      <rect x="2" y="6" width="60" height="28" rx="14" fill="#1d1d22" />
      <path d="M10 20 Q20 10 34 12 L56 14 Q58 20 56 26 L34 28 Q20 30 10 20Z" fill={id === "yellow" ? "#f2c31b" : lamp} opacity={id === "yellow" ? 1 : 0.95} />
      {(id === "yellow" || id === "glow") && <path d="M10 20 Q20 10 34 12 L56 14 Q58 20 56 26 L34 28 Q20 30 10 20Z" fill="none" stroke={id === "glow" ? "#2a7bff" : "#ffe27a"} strokeWidth="2" />}
      {id === "glow" && <rect x="6" y="35" width="52" height="3" rx="1.5" fill="#2a7bff" />}
    </svg>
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
    <section id="how" className="mx-auto max-w-[1500px] px-5 pt-24 md:px-10">
      <div className="hud-label">Four steps</div>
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


/* ───────────── opening: the big animation (dark showroom, headline, builds cycling on the car) ───────────── */
const OPEN_BUILDS: { label: string; sub: string; cfg: BuildConfig }[] = [
  { label: "Isle of Man Green", sub: "Volk TE37 Ultra 19″ bronze · ADRO lip + ducktail · lowered", cfg: { ...STOCK, wheel: { id: "volk-te37-ultra", dia: 19, finish: "bronze" }, height: "springs", paint: { color: "hex:#0f5e48|Isle of Man Green", finish: "metallic", method: "paint" }, aero: { ...STOCK.aero, lip: true, wing: "ducktail", trim: "carbon", picks: { lip: "adro-lip", wing: "adro-ducktail" } } } },
  { label: "Frozen Portimao Blue", sub: "Vossen HF-5 20″ · carbon roof + hood · coilovers", cfg: { ...STOCK, wheel: { id: "vossen-hf5", dia: 20, finish: "black" }, height: "coilovers", carbon: ["roof", "hood"], paint: { color: "hex:#2a4a82|Frozen Portimao Blue", finish: "matte", method: "wrap" } } },
  { label: "São Paulo Yellow", sub: "BBS LM 19″ gold · ADRO swan-neck · track stance", cfg: { ...STOCK, wheel: { id: "bbs-lm", dia: 19, finish: "gold" }, height: "coilovers", paint: { color: "hex:#e8c21a|São Paulo Yellow", finish: "gloss", method: "paint" }, aero: { lip: true, skirts: true, diffuser: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts", diffuser: "adro-diffuser", wing: "adro-swan" } } } },
  { label: "Black Sapphire", sub: "Volk G025 19″ · 20% tint · smoked tails", cfg: { ...STOCK, wheel: { id: "volk-g025", dia: 19, finish: "black" }, tint: "20", lighting: { tails: "smoked", heads: "stock" }, paint: { color: "hex:#0c0d10|Black Sapphire", finish: "metallic", method: "paint" } } },
];

export function HomeOpening() {
  const h = useHydrated();
  const myCar = useStore((s) => s.car);
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold) return;
    const t = setInterval(() => setI((x) => (x + 1) % OPEN_BUILDS.length), 5200);
    return () => clearInterval(t);
  }, [hold]);
  const b = OPEN_BUILDS[i];
  const words = ["Build it", "before you", "buy it."];
  return (
    <section ref={ref} className="relative h-[100svh] min-h-[720px] overflow-hidden bg-[#060608] text-white">
      <motion.div initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0" onPointerDown={() => setHold(true)}>
        <MyCarScene forCar={DEMO_CAR} config={b.cfg} className="h-full w-full" initial="hero" mode="night" focalX={-0.55} autoRotate={!hold} scrollZoom={false} />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-black/60" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-black/80 via-black/25 to-transparent" />
      {/* light sweep on load */}
      <motion.div className="pointer-events-none absolute inset-y-0 w-[40%] bg-gradient-to-r from-transparent via-white/10 to-transparent" initial={{ x: "-60%" }} animate={{ x: "260%" }} transition={{ delay: 0.4, duration: 2.2, ease: [0.65, 0, 0.35, 1] }} />

      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-20 md:px-10 md:pb-24">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="hud-label mb-6 flex items-center gap-3 !text-white/70">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> OFFSET · the car-mod configurator
        </motion.div>
        <h1 className="font-display text-[clamp(56px,10vw,180px)] leading-[0.84]">
          {words.map((w, k) => (
            <span key={w} className="block overflow-hidden">
              <motion.span className={`block ${k === 2 ? "text-accent" : ""}`} initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ delay: 0.35 + k * 0.12, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>{w}</motion.span>
            </span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="mt-6 max-w-md text-[15px] leading-relaxed text-white/70">
          Your exact car — make, model, year and colour — in 3D. Put real wheels, aero, carbon, suspension, lights and exhaust on it, check that everything fits, hear it, see the hp, and get the full price before you spend a dollar.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="pointer-events-auto mt-8 flex flex-wrap gap-3">
          {h && myCar ? (
            <Link href="/preview?tab=configure" className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-black">Enter my garage · {myCar.make} {myCar.model} <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></Link>
          ) : (
            <Link href="/garage" className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-black">Start with your car <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></Link>
          )}
          <a href="#try" className="flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 text-sm backdrop-blur hover:bg-white/20">Try it first ↓</a>
        </motion.div>
      </div>

      {/* builds cycling on the car */}
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="absolute bottom-20 right-5 z-20 hidden w-[340px] md:right-10 md:block">
        <div className="glass rounded-[22px] p-4">
          <div className="hud-label !text-white/50">Same car · four builds</div>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }} className="mt-2">
              <div className="text-[17px] font-semibold" style={{ fontStretch: "112%" }}>{b.label}</div>
              <div className="mt-0.5 text-xs text-white/55">{b.sub}</div>
            </motion.div>
          </AnimatePresence>
          <div className="mt-4 flex gap-1.5">
            {OPEN_BUILDS.map((x, k) => (
              <button key={x.label} onClick={() => { setHold(true); setI(k); }} className="group flex-1" aria-label={x.label}>
                <span className="block h-1 overflow-hidden rounded-full bg-white/15">
                  {k === i && !hold && <motion.span key={`${i}-p`} className="block h-full bg-accent" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 5.2, ease: "linear" }} />}
                  {k === i && hold && <span className="block h-full w-full bg-accent" />}
                </span>
                <span className="mt-2 block h-5 w-5 rounded-full border border-white/20 transition group-hover:scale-110" style={{ background: x.cfg.paint.color.slice(4, 11) }} />
              </button>
            ))}
          </div>
        </div>
      </motion.div>
      <motion.div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-white/40" animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 2 }}>Scroll</motion.div>
    </section>
  );
}

/* ───────────── every kind of part, and how you see it before buying ───────────── */
const SHOW: { cat: Category; t: string; k: string; tag: string }[] = [
  { cat: "wheels", t: "Wheels", k: "Real 3D wheels in your size and finish, fitment checked", tag: "3D" },
  { cat: "aero", t: "Aero & carbon", k: "Lip, skirts, diffuser, wing, carbon hood / roof / mirrors", tag: "3D" },
  { cat: "height", t: "Suspension", k: "Springs, coilovers, air — the body drops by the real amount", tag: "3D" },
  { cat: "paint", t: "Paint & wrap", k: "Factory palettes or any colour, gloss to matte", tag: "3D" },
  { cat: "lighting", t: "Lights", k: "Smoked tails, yellow lamps, underglow — check them at night", tag: "3D · night" },
  { cat: "exhaust", t: "Exhaust", k: "Tip close-up, a simulated rev, loudness and weight", tag: "Close-up · sound" },
  { cat: "engine", t: "Engine & power", k: "Intake, tune, downpipe, turbo — estimated hp and torque", tag: "Close-up · dyno" },
  { cat: "brakes", t: "Brakes", k: "Big-brake kits and caliper colour behind your wheel", tag: "3D" },
  { cat: "tires", t: "Tyres", k: "Summer, all-season, track — sizes that fit", tag: "Data" },
  { cat: "tint", t: "Window tint", k: "Darkness by VLT, with your state's legal limit", tag: "3D" },
  { cat: "interior", t: "Interior", k: "Seats, wheels, trim and leather colour", tag: "3D · data" },
];
export function WhatYouCanChange() {
  const [n, setN] = useState<number | null>(null);
  const [brands, setBrands] = useState<number | null>(null);
  useEffect(() => { fetch("/api/parts?limit=1").then((r) => r.json()).then((j) => setN(j.total ?? null)).catch(() => {}); fetch("/api/parts/brands").then((r) => r.json()).then((j) => setBrands(j.brands ?? null)).catch(() => {}); }, []);
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-24 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="hud-label">Everything you can change</div>
          <h2 className="font-display mt-3 text-[clamp(36px,5vw,76px)] leading-[0.9]">See it. Hear it.<br />Know the numbers.</h2>
        </div>
        <p className="max-w-sm text-sm text-muted">{n ? `${n.toLocaleString()} parts` : "Hundreds of parts"}{brands ? ` from ${brands} brands` : ""}, each with sizes, install time and price. Parts you can see go on the 3D car; parts you can&rsquo;t — exhaust, engine — get a close-up, a sound check and a dyno estimate.</p>
      </div>
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SHOW.map((x, k) => (
          <Link key={x.cat} href={`/parts?cat=${x.cat}`} className={`group relative flex min-h-[170px] flex-col justify-between overflow-hidden rounded-[22px] border border-line bg-bg2 p-5 transition hover:border-accent/60 ${k === 0 ? "lg:col-span-2 lg:row-span-2 lg:min-h-[352px]" : ""}`}>
            <div className="flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">{x.tag}</span><ArrowRight size={14} className="text-white/30 transition group-hover:translate-x-1 group-hover:text-white" /></div>
            {k === 0 && <div className="pointer-events-none absolute -right-10 top-10 grid grid-cols-3 gap-2 opacity-90">{["volk-te37-ultra", "bbs-lm", "vossen-hf5", "volk-g025", "apex-arc8", "enkei-nt03rr"].map((id) => { const w = WHEELS.find((q) => q.id === id); return w ? <WheelThumb key={id} id={id} design={w.design} size={110} /> : null; })}</div>}
            <div className="relative">
              <div className={`font-display ${k === 0 ? "text-4xl" : "text-xl"}`}>{x.t}</div>
              <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-muted">{x.k}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ───────────── scroll story: the big pinned animation under the configurator ───────────── */
const STORY = [
  { k: "01", w: "See it", d: "Your exact car — make, model, year, trim and factory colour — in 3D. Real wheels, aero, carbon, stance and lights go straight onto it." },
  { k: "02", w: "Fit it", d: "Bolt pattern, offset, diameter, brake clearance and ride height are checked against your car's factory fitment before you buy." },
  { k: "03", w: "Hear it", d: "Exhaust and engine parts get close-ups, a sound check and a dyno estimate — the parts you can't see, made tangible." },
  { k: "04", w: "Price it", d: "Every part, labour hour and alignment, itemised with its source. Then send the whole build to a shop near you." },
];
export function ScrollStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [i, setI] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setI(Math.min(STORY.length - 1, Math.max(0, Math.floor(v * STORY.length)))));
  const ring = useTransform(scrollYProgress, [0, 1], [0, 540]);
  const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const ids = ["volk-te37-ultra", "bbs-lm", "vossen-hf5", "volk-g025", "apex-arc8", "enkei-nt03rr", "volk-ce28n", "work-meister-s1"];
  return (
    <section ref={ref} className="relative h-[400vh] bg-[#060608] text-white">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_50%,rgba(255,90,31,.16),transparent_55%)]" />
        {/* orbiting wheels */}
        <motion.div style={{ rotate: ring }} className="pointer-events-none absolute right-[-12vw] top-1/2 h-[78vh] w-[78vh] -translate-y-1/2 md:right-[-4vw]">
          {ids.map((id, k) => {
            const w = WHEELS.find((x) => x.id === id);
            const a = (k / ids.length) * Math.PI * 2;
            return w ? (
              <div key={id} className="absolute left-1/2 top-1/2" style={{ transform: `translate(-50%,-50%) translate(${Math.cos(a) * 34}vh, ${Math.sin(a) * 34}vh)` }}>
                <WheelThumb id={id} design={w.design} size={120} />
              </div>
            ) : null;
          })}
          <div className="absolute inset-[22%] rounded-full border border-white/10" />
        </motion.div>
        <div className="relative z-10 mx-auto w-full max-w-[1500px] px-5 md:px-10">
          <div className="hud-label !text-white/50">How OFFSET works</div>
          <div className="relative mt-4 h-[clamp(90px,16vw,240px)]">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ y: 80, opacity: 0, filter: "blur(12px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: -80, opacity: 0, filter: "blur(12px)" }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
                <div className="font-display text-[clamp(72px,15vw,230px)] leading-[0.85]">{STORY[i].w}<span className="text-accent">.</span></div>
              </motion.div>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait">
            <motion.p key={`d${i}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="mt-6 max-w-md text-[16px] leading-relaxed text-white/70">{STORY[i].d}</motion.p>
          </AnimatePresence>
          <div className="mt-10 flex max-w-md items-center gap-4">
            {STORY.map((x, k) => <span key={x.k} className={`text-xs tabular-nums transition ${k === i ? "text-accent" : "text-white/30"}`}>{x.k}</span>)}
            <div className="h-px flex-1 bg-white/10"><motion.div style={{ width: bar }} className="h-px bg-accent" /></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  return (
    <section className="relative mx-auto mt-24 max-w-[1500px] overflow-hidden px-5 md:px-10">
      <div className="relative overflow-hidden rounded-[32px] bg-[#dedde5] px-8 py-16 text-[#17171c] md:px-16 md:py-24">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-accent/30 blur-3xl" />
        <div className="font-display relative text-[clamp(44px,7vw,110px)] leading-[0.88]">Your car.<br />Your build.</div>
        <p className="relative mt-5 max-w-md text-[15px] text-black/60">Pick your make, model, year, trim and factory colour — it takes 20 seconds — then build it in your own garage.</p>
        <Link href={h && car ? "/preview?tab=configure" : "/garage"} className="group relative mt-8 inline-flex items-center gap-2 rounded-full bg-[#17171c] px-7 py-4 text-sm font-semibold text-white transition hover:bg-accent hover:text-black">{h && car ? `Open my garage · ${car.make} ${car.model}` : "Start with my car"} <ArrowRight size={15} className="transition group-hover:translate-x-1" /></Link>
      </div>
    </section>
  );
}
