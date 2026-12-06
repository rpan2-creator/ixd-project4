"use client";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BuildConfig, STOCK } from "@/lib/build";
import type { MyCar } from "@/lib/store";
import { useStore } from "@/lib/store";
import { MyCarScene } from "@/components/MyCarScene";
import { AnyCar } from "@/components/three/AnyCar";
import { HeadlightsOn } from "@/components/three/Reveal";
import { Logo } from "@/components/Shell";
import { useHydrated } from "@/components/ui";
import { proxied } from "@/lib/img";

/* Home — follows the luxury tuning-studio reference beat by beat:
   intro → line-up hero (scroll zooms into the centre car) → manifesto with photos bursting out →
   "our approach" full-bleed → stacked category screens → top-down "Ordinary ends here" →
   horizontal "previous builds" → line-up marquee → "Are you ready to refuse". */

// The demo car: a 2022 Corvette Stingray in Torch Red on its C8 fitment wheels, lowered, with a fitted carbon aero kit.
const HERO: MyCar = { year: 2022, make: "Chevrolet", model: "Corvette", trim: "Stingray 2LT", specSource: "curated", location: "", mods: [], specId: "chevy-corvette-c8", modelId: "60ee2f5a-e60c-4881-ad6e-dc9ea457952a", color: { name: "Torch Red", hex: "#a80f18", finish: "gloss" } };
const CDN = "https://gduhdsoenywxlcmefueb.supabase.co/storage/v1/object/public/car-models/sketchfab/";
const SIDE = {
  left: { url: `${CDN}7d3b9ae0f8014d58a9e8547b5c29aef9.glb`, hex: "#a9adb3", hints: undefined },
  right: { url: `${CDN}ab5cb316fba1425ab5ed38661ecb0c27.glb`, hex: "#14161a", hints: { paint: ["m4car_body1.006", "m4car_bodykit1.006", "m4car_hood1.006"] } },
};
const HERO_CFG: BuildConfig = { ...STOCK, paint: { color: "hex:#9f111a|Torch Red", finish: "gloss", method: "paint" }, wheel: { id: "vossen-hf5", dia: 19, finish: "black" }, height: "springs", aero: { ...STOCK.aero, lip: true, skirts: true, diffuser: true, trim: "carbon" } };
const EASE = [0.16, 1, 0.3, 1] as const;

/** Hand-picked real build photos from the cases library. */
const PHOTOS = {
  aero: "http://europeanautosource.com/cdn/shop/articles/bmw-m4-g82-carbon-aero-20-vff-103-carbon-graphite_51912010866_o.jpg?crop=center&height=1200&v=1681765612&width=1200",
  wheels: "https://vossenwheels.com/wp-content/uploads/2021/02/BMW-M8-Hybrid-Forged-Series-HF-3-%C2%A9-Vossen-Wheels-2021-825.jpg",
  stance: "https://martiniworks-image-service.s3.amazonaws.com/builds/cover/2023-nissan-400z-work-emotion-zr10-i9heoc.jpg",
  approach: "https://news.csfrace.com/wp-content/uploads/2021/03/DSC01437.jpg",
};
const FLYERS = [
  "https://news.csfrace.com/wp-content/uploads/2021/03/DSC01437.jpg",
  "https://vossenwheels.com/wp-content/uploads/2021/02/BMW-M8-Hybrid-Forged-Series-HF-3-%C2%A9-Vossen-Wheels-2021-825.jpg",
  "https://www.vividracing.com/blog/wp-content/uploads/VR_Forged_C8_Corvette-9.jpg",
  "https://mvforged.com/wp-content/uploads/2024/04/bmw-m8-005.jpg",
  PHOTOS.aero,
  "https://martiniworks-image-service.s3.amazonaws.com/builds/cover/2023-toyota-gr86-other-aljy0e.jpg",
  PHOTOS.stance,
  "https://www.aerolarri.com/uploads/1/2/2/4/122426714/21x13-wheels-c8-corvette-345-25-r21-michelin-z06-355-25-r21-9_orig.jpeg",
];
export const BAD_IMG = /logo|transparent|white_on|black-01|icon|badge|banner|favicon|placeholder|svg|og[-_]image|open-graph|bpfb/i;

/* ───────── helpers ───────── */
function Lazy({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: "200px 0px 200px 0px" });
  const [mounted, setMounted] = useState(false);
  useEffect(() => { if (near) setMounted(true); }, [near]);
  useEffect(() => { if (!near && mounted) { const t = setTimeout(() => setMounted(false), 3000); return () => clearTimeout(t); } }, [near, mounted]);
  return <div ref={ref} className={className}>{mounted ? children : null}</div>;
}
function Words({ text, className = "", delay = 0, now = false }: { text: string; className?: string; delay?: number; now?: boolean }) {
  return (
    <motion.span className={className} initial="hide" {...(now ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.2 } })}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span className="inline-block" variants={{ hide: { y: "110%" }, show: { y: 0 } }} transition={{ delay: delay + i * 0.06, duration: 1, ease: EASE }}>{w}&nbsp;</motion.span>
        </span>
      ))}
    </motion.span>
  );
}
/** Words that light up one by one as the section scrolls. */
function ScrollWords({ text, p, from, to, className = "" }: { text: string; p: MotionValue<number>; from: number; to: number; className?: string }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      {words.map((w, i) => <ScrollWord key={i} w={w} p={p} a={from + ((to - from) * i) / words.length} b={from + ((to - from) * (i + 1)) / words.length} />)}
    </span>
  );
}
function ScrollWord({ w, p, a, b }: { w: string; p: MotionValue<number>; a: number; b: number }) {
  const o = useTransform(p, [a, b], [0.12, 1]);
  const y = useTransform(p, [a, b], [14, 0]);
  return <motion.span style={{ opacity: o, y }} className="inline-block">{w}&nbsp;</motion.span>;
}
function Img({ src, className = "" }: { src: string; className?: string }) {
  return <img src={proxied(src)} alt="" loading="lazy" draggable={false} className={`h-full w-full object-cover ${className}`} />;
}
function SideCar({ url, x, z, ry, hex, hints }: { url: string; x: number; z: number; ry: number; hex: string; hints?: { paint: string[] } }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), 1800); return () => clearTimeout(t); }, []);
  if (!go) return null;
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <Suspense fallback={null}><AnyCar url={url} hints={hints} config={STOCK} baseColor={hex} baseFinish="metallic" /></Suspense>
    </group>
  );
}

/* ───────── page ───────── */
export function EditorialHome() {
  const h = useHydrated();
  const myCar = useStore((s) => s.car);
  const start = h && myCar ? { href: "/preview?tab=configure", label: `Modify my ${myCar.model}` } : { href: "/garage?new=1", label: "Build my car" };
  return (
    <div className="bg-[#070708] text-[#ecebe6]">
      <Intro />
      <Hero start={start} />
      <Manifesto />
      <Approach />
      <Stack />
      <TopDown />
      <PreviousBuilds />
      <Lineup start={start} />
      <Close start={start} />
    </div>
  );
}

/** First visit of the session: the mark draws itself, then the curtain lifts. */
function Intro() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (sessionStorage.getItem("offset-intro")) return; sessionStorage.setItem("offset-intro", "1"); } catch {}
    setShow(true);
    const t = setTimeout(() => setShow(false), 2300);
    return () => clearTimeout(t);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="intro" initial={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }} className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#070708]">
          <motion.div initial={{ opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1, ease: EASE }}><Logo size={64} /></motion.div>
          <div className="mt-6 flex overflow-hidden text-[13px] tracking-[0.7em] text-white/80">
            {"OFFSET".split("").map((c, i) => <motion.span key={i} initial={{ y: "120%" }} animate={{ y: 0 }} transition={{ delay: 0.5 + i * 0.07, duration: 0.8, ease: EASE }}>{c}</motion.span>)}
          </div>
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.4, duration: 1.6, ease: EASE }} className="mt-8 h-px w-40 origin-left bg-accent" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Line-up hero. Scrolling pushes the camera into the centre car and the title blurs away. */
function Hero({ start }: { start: { href: string; label: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const cam = useRef<import("@/components/three/CarScene").SceneHandle>(null);
  useMotionValueEvent(p, "change", (v) => cam.current?.blend("heroLine", "heroIn", Math.min(1, v / 0.85) ** 1.4));
  const titleO = useTransform(p, [0, 0.3], [1, 0]);
  const titleBlur = useTransform(p, [0, 0.3], ["blur(0px)", "blur(14px)"]);
  const titleScale = useTransform(p, [0, 0.3], [1, 1.12]);
  const dark = useTransform(p, [0.7, 1], [0, 1]);
  const dotsO = useTransform(p, [0, 0.15], [1, 0]);
  return (
    <section ref={ref} className="relative h-[230svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="absolute inset-0">
          <MyCarScene sceneRef={cam} forCar={HERO} config={HERO_CFG} className="h-full w-full" mode="hero" initial="heroLine" fov={30} scrollZoom={false} interactive={false}>
            <SideCar {...SIDE.left} x={-3.5} z={1.3} ry={0.16} />
            <SideCar {...SIDE.right} x={3.5} z={1.3} ry={-0.16} />
          </MyCarScene>
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,transparent_30%,rgba(7,7,8,.85)_100%)]" />
        {/* hotspot rings, like the reference */}
        <motion.div style={{ opacity: dotsO }} className="pointer-events-none absolute inset-0 hidden md:block">
          {[[22, 63, "Wheels"], [50, 66, "Aero"], [78, 63, "Lighting"]].map(([x, y, l], i) => (
            <motion.div key={i} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.4 + i * 0.15, duration: 0.8, ease: EASE }} className="absolute flex items-center gap-2" style={{ left: `${x}%`, top: `${y}%` }}>
              <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-white/60"><span className="h-1.5 w-1.5 rounded-full bg-white" /><span className="absolute inset-0 animate-ping rounded-full border border-white/40" /></span>
              <span className="text-[10px] uppercase tracking-[0.25em] text-white/70">{l}</span>
            </motion.div>
          ))}
        </motion.div>
        <motion.div style={{ opacity: titleO, filter: titleBlur, scale: titleScale }} className="absolute inset-x-0 top-[11vh] text-center">
          <h1 className="font-editorial text-[clamp(44px,6.6vw,116px)] leading-[0.95]">
            <Words now delay={0.3} text="For those who" /><br /><Words now text="refuse ordinary" delay={0.55} className="italic" />
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mx-auto mt-5 max-w-3xl px-6 text-[11px] uppercase tracking-[0.18em] text-white/55 md:text-[12px] md:tracking-[0.3em]">Your exact car · real parts in 3D · real prices</motion.p>
        </motion.div>
        <motion.div style={{ opacity: titleO }} className="absolute inset-x-0 bottom-[8vh] flex flex-col items-center gap-6 px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="flex flex-wrap justify-center gap-3">
            <Link href={start.href} className="group flex items-center gap-2 rounded-full bg-[#ecebe6] px-6 py-3 text-[13px] font-semibold text-black transition hover:bg-accent">{start.label} <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link>
            <Link href="/inspiration" className="flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-[13px] backdrop-blur transition hover:border-white/60">See real builds</Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="flex flex-col items-center gap-2 text-[9px] uppercase tracking-[0.35em] text-white/40">Scroll<span className="relative h-10 w-px overflow-hidden bg-white/15"><motion.span animate={{ y: ["-100%", "100%"] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }} className="absolute inset-x-0 h-1/2 bg-white/70" /></span></motion.div>
        </motion.div>
        <motion.div style={{ opacity: dark }} className="pointer-events-none absolute inset-0 bg-[#070708]" />
      </div>
    </section>
  );
}

/** "We don't sell you parts" — build photos burst out of the centre as you scroll, then fly past. */
const BURST: [number, number, number, number][] = [[-36, -26, -9, 1], [33, -30, 7, 0.9], [-40, 22, 6, 1.05], [38, 26, -6, 1], [-12, -40, 3, 0.75], [14, 40, -4, 0.8], [-31, 3, -3, 0.62], [31, -5, 5, 0.64]];
function Manifesto() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section ref={ref} className="relative h-[300svh]">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden px-6">
        {FLYERS.map((src, i) => <Burst key={i} p={p} pos={BURST[i]} src={src} i={i} />)}
        <h2 className="font-editorial relative z-10 max-w-5xl text-center text-[clamp(38px,6vw,104px)] leading-[1.02]">
          <ScrollWords p={p} from={0.02} to={0.3} text="We don't modify cars." />
          <br />
          <ScrollWords p={p} from={0.3} to={0.55} text="We show you yours, finished." className="italic text-white/85" />
        </h2>
        <motion.p style={{ opacity: useTransform(p, [0.55, 0.65], [0, 1]) }} className="absolute bottom-[10vh] max-w-md text-center text-[13px] leading-relaxed text-white/55">Every photo here is a real build from the owners, tuners and brands in our library — open them on your own car in the Studio.</motion.p>
      </div>
    </section>
  );
}
function Burst({ p, pos, src, i }: { p: MotionValue<number>; pos: [number, number, number, number]; src: string; i: number }) {
  const [x, y, r, s] = pos;
  const a = 0.08 + i * 0.03;
  const X = useTransform(p, [a, a + 0.35, 0.95], ["0vw", `${x}vw`, `${x * 1.8}vw`]);
  const Y = useTransform(p, [a, a + 0.35, 0.95], ["0vh", `${y}vh`, `${y * 1.8}vh`]);
  const R = useTransform(p, [a, a + 0.35], [0, r]);
  const S = useTransform(p, [a, a + 0.35, 0.95], [0.2, s, s * 1.25]);
  const O = useTransform(p, [a, a + 0.08, 0.8, 0.95], [0, 1, 1, 0]);
  return (
    <motion.div style={{ x: X, y: Y, rotate: R, scale: S, opacity: O }} className="absolute h-[24vh] w-[17vh] overflow-hidden rounded-md shadow-[0_30px_80px_rgba(0,0,0,.6)] md:h-[30vh] md:w-[22vh]">
      <Img src={src} />
    </motion.div>
  );
}

/** Full-bleed photo opening from a window, with the heading rising. */
function Approach() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const clip = useTransform(p, [0.1, 0.45], ["inset(22% 28% 22% 28% round 18px)", "inset(0% 0% 0% 0% round 0px)"]);
  const scale = useTransform(p, [0.1, 0.9], [1.35, 1]);
  return (
    <section ref={ref} className="relative h-[160svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div style={{ clipPath: clip }} className="absolute inset-0">
          <motion.div style={{ scale }} className="h-full w-full"><Img src={PHOTOS.approach} /></motion.div>
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
        </motion.div>
        <div className="relative flex h-full flex-col justify-end px-6 pb-[12vh] md:px-[7vw]">
          <div className="text-[11px] uppercase tracking-[0.3em] text-white/50">Our approach</div>
          <h2 className="font-editorial mt-4 text-[clamp(44px,6.5vw,120px)] leading-[0.95]"><Words text="To every" /><br /><Words text="build" className="italic" delay={0.15} /></h2>
          <p className="mt-6 max-w-md text-[14px] leading-relaxed text-white/70">Start from your exact car — generation, trim, factory colour. Only parts listed for that car show up. Every pick lands on the 3D car with its price, its fitment and what it really does.</p>
        </div>
      </div>
    </section>
  );
}

/** Category screens that stack over each other like cards. */
const CATS: { n: string; title: string; copy: string; brands: string; href: string; img?: string; scene?: { cfg: BuildConfig; cam: "exhaust" | "front" | "rear"; lights?: boolean } }[] = [
  { n: "01", title: "Bodystyling", copy: "Lips, splitters, skirts, diffusers and wings — only the ones made for your generation. See each one appear on your car the moment you pick it.", brands: "ADRO · Vorsteiner · APR · Verus · RSC · Maxton", href: "/preview?tab=configure&cat=aero", img: PHOTOS.aero },
  { n: "02", title: "Wheels", copy: "Forged and flow-formed wheels in real 3D, sized and offset-checked against your hubs, brakes and arches before you fall in love.", brands: "HRE · BBS · Volk · Vossen · Apex · MV Forged", href: "/preview?tab=configure&cat=wheels", img: PHOTOS.wheels },
  { n: "03", title: "Stance", copy: "Springs, coilovers and air — with the exact drop in millimetres for your car and what it does to ride and handling.", brands: "KW · Eibach · Bilstein · BC Racing · Ohlins", href: "/preview?tab=configure&cat=height", img: PHOTOS.stance },
  { n: "04", title: "Exhaust", copy: "Cat-back, axle-back and titanium systems with part numbers, decibels and dyno gains — then watch real sound clips of that exact system.", brands: "Akrapovič · Borla · AWE · Corsa · Remus", href: "/preview?tab=configure&cat=exhaust", scene: { cfg: { ...STOCK, exhaust: { system: "titanium", tips: "burnt" }, height: "coilovers" }, cam: "exhaust" } },
  { n: "05", title: "Lighting", copy: "Smoked tails, selective-yellow heads, sequential signals — with the road rules where you live.", brands: "Morimoto · Spyder · OEM retrofits", href: "/preview?tab=configure&cat=lighting", scene: { cfg: { ...STOCK, lighting: { tails: "smoked", heads: "stock", on: true } }, cam: "front", lights: true } },
];
function Stack() {
  return (
    <section className="relative">
      {CATS.map((c, i) => <CatCard key={c.n} c={c} i={i} />)}
    </section>
  );
}
function CatCard({ c, i }: { c: (typeof CATS)[number]; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const imgScale = useTransform(p, [0, 1], [1.3, 1]);
  const clip = useTransform(p, [0.2, 1], ["inset(18% 0% 18% 12%)", "inset(0% 0% 0% 0%)"]);
  return (
    <div ref={ref} className="sticky top-0 h-[100svh] overflow-hidden bg-[#070708]" style={{ zIndex: i + 1 }}>
      <div className="grid h-full md:grid-cols-[0.85fr_1.15fr]">
        <div className="relative flex flex-col justify-center px-6 py-24 md:px-[6vw]">
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-white/40"><span className="font-mono text-accent">{c.n}</span><span className="h-px w-10 bg-white/20" />{String(CATS.length).padStart(2, "0")}</div>
          <h3 className="font-editorial mt-5 text-[clamp(56px,7vw,128px)] leading-[0.9]"><Words text={c.title} /></h3>
          <motion.p initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.25, duration: 0.8 }} className="mt-6 max-w-sm text-[14px] leading-relaxed text-white/60">{c.copy}</motion.p>
          <div className="mt-5 text-[11px] uppercase tracking-[0.18em] text-white/35">{c.brands}</div>
          <Link href={c.href} className="group mt-9 inline-flex w-fit items-center gap-2 border-b border-white/30 pb-1 text-[12px] uppercase tracking-[0.25em] text-white/85 hover:border-white">Try it on my car <ArrowUpRight size={13} className="transition group-hover:rotate-45" /></Link>
        </div>
        <motion.div style={{ clipPath: clip }} className="relative min-h-[50svh] overflow-hidden">
          {c.img ? (
            <motion.div style={{ scale: imgScale }} className="h-full w-full"><Img src={c.img} /></motion.div>
          ) : c.scene ? (
            <Lazy className="absolute inset-0">
              <MyCarScene forCar={HERO} config={c.scene.cfg} className="absolute inset-0" mode={c.scene.lights ? "reveal" : "night"} initial={c.scene.cam} fov={28} scrollZoom={false} interactive={false} smallLoader>
                {c.scene.lights ? <HeadlightsOn /> : null}
              </MyCarScene>
            </Lazy>
          ) : null}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#070708] to-transparent" />
        </motion.div>
      </div>
    </div>
  );
}

/** "Ordinary / ends here" — the car seen from above; the colour changes as you scroll. */
const SWEEP = ["#b3121b", "#1c5ab8", "#e8c21a", "#0f5e48", "#ecebe6", "#111214"];
function TopDown() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [hex, setHex] = useState(SWEEP[0]);
  useMotionValueEvent(p, "change", (v) => setHex(SWEEP[Math.min(SWEEP.length - 1, Math.max(0, Math.floor(v * SWEEP.length)))]));
  const o1 = useTransform(p, [0.05, 0.15, 0.4, 0.5], [0, 1, 1, 0]);
  const o2 = useTransform(p, [0.5, 0.6, 0.95], [0, 1, 1]);
  const carY = useTransform(p, [0, 1], ["18%", "-18%"]);
  const cfg: BuildConfig = { ...HERO_CFG, paint: { color: `hex:${hex}|Colour`, finish: "gloss", method: "paint" } };
  return (
    <section ref={ref} className="relative h-[320svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div style={{ y: carY }} className="absolute inset-0">
          <Lazy className="absolute inset-0">
            <MyCarScene forCar={HERO} config={cfg} className="absolute inset-0" mode="night" initial="top" fov={30} scrollZoom={false} interactive={false} smallLoader />
          </Lazy>
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_30%,rgba(7,7,8,.92)_100%)]" />
        <motion.h2 style={{ opacity: o1 }} className="font-editorial pointer-events-none absolute inset-x-0 top-[38%] text-center text-[clamp(70px,13vw,240px)] leading-none">Ordinary</motion.h2>
        <motion.h2 style={{ opacity: o2 }} className="font-editorial pointer-events-none absolute inset-x-0 top-[38%] text-center text-[clamp(70px,13vw,240px)] italic leading-none">ends here</motion.h2>
        <div className="pointer-events-none absolute inset-x-0 bottom-[8vh] text-center text-[11px] uppercase tracking-[0.3em] text-white/45">Every factory colour and wrap — swept across your car in real time</div>
      </div>
    </section>
  );
}

/** Real builds, scrolling sideways. */
function PreviousBuilds() {
  const [items, setItems] = useState<{ url: string; title: string; image?: string | null; site?: string }[]>([]);
  useEffect(() => { fetch("/api/cases?limit=80").then((r) => r.json()).then((j) => setItems((j.items ?? []).filter((c: { image?: string }) => c.image && !BAD_IMG.test(c.image) && !/ytimg/.test(c.image)).slice(0, 10))).catch(() => {}); }, []);
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(p, [0.05, 0.95], ["0%", "-72%"]);
  if (!items.length) return null;
  return (
    <section ref={ref} className="relative h-[300svh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="flex items-end justify-between gap-6 px-6 md:px-[6vw]">
          <h2 className="font-editorial text-[clamp(48px,6.5vw,120px)] leading-[0.9]"><Words text="Previous" /> <Words text="builds" className="italic" delay={0.15} /></h2>
          <Link href="/inspiration" className="group mb-3 hidden items-center gap-2 border-b border-white/30 pb-1 text-[12px] uppercase tracking-[0.2em] text-white/80 hover:border-white md:inline-flex">All real builds <ArrowUpRight size={13} className="transition group-hover:rotate-45" /></Link>
        </div>
        <motion.div style={{ x }} className="mt-10 flex w-max gap-5 pl-6 md:pl-[6vw]">
          {items.map((c) => (
            <a key={c.url} href={c.url} target="_blank" rel="noreferrer" className="group relative h-[56vh] w-[38vh] shrink-0 overflow-hidden rounded-sm md:w-[44vh]">
              <div className="h-full w-full transition duration-[1.4s] group-hover:scale-105"><Img src={c.image!} /></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute inset-x-4 bottom-4"><div className="line-clamp-2 text-[14px]">{c.title}</div><div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/50">{c.site}</div></div>
            </a>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

const LINEUP = ["Chevrolet Corvette · C5 · C6 · C7 · C8", "Toyota GR Supra · A80 · A90", "Porsche 911 · 991.2 · 992", "Nissan GT-R · R35", "BMW M2 · M3 · M4 · M5 · M8", "Mercedes-AMG C63 · AMG GT", "Audi RS3 · RS5 · RS6 · RS7 · R8", "Honda Civic Type R · FK8 · FL5", "Ford Mustang · S550 · S650", "Subaru WRX · BRZ", "Toyota GR86 · GR Corolla", "Mazda MX-5 · ND", "VW Golf GTI · Golf R", "Lexus RC F · IS", "Cadillac CT5-V Blackwing", "Hyundai Ioniq 5 N · Elantra N", "Tesla Model 3 · Model Y"];
function Lineup({ start }: { start: { href: string; label: string } }) {
  return (
    <section className="border-y border-white/10 py-24">
      <div className="px-6 text-center md:px-[6vw]">
        <div className="text-[11px] uppercase tracking-[0.3em] text-white/40">82 generations · every trim · every factory colour</div>
        <h2 className="font-editorial mt-4 text-[clamp(44px,5.4vw,92px)]"><Words text="Your car," /> <Words text="exactly" className="italic" delay={0.15} /></h2>
      </div>
      <div className="relative mt-12 overflow-hidden">
        <motion.div className="flex w-max gap-10 whitespace-nowrap text-[clamp(20px,2.2vw,34px)] text-white/70" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 70, ease: "linear", repeat: Infinity }}>
          {[...LINEUP, ...LINEUP].map((l, i) => <span key={i} className="font-editorial">{l} <span className="text-accent">✦</span></span>)}
        </motion.div>
      </div>
      <div className="mt-12 flex justify-center"><Link href={start.href} className="group flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-[13px] transition hover:border-white/60">{start.label} <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link></div>
    </section>
  );
}

function Close({ start }: { start: { href: string; label: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const s = useTransform(p, [0, 1], [0.7, 1]);
  const ls = useTransform(p, [0, 1], ["0.4em", "0em"]);
  return (
    <section ref={ref} className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 py-28 text-center">
      <div className="text-[11px] uppercase tracking-[0.35em] text-white/40">Are you ready to</div>
      <motion.h2 style={{ scale: s, letterSpacing: ls }} className="font-editorial mt-6 text-[clamp(72px,15vw,280px)] leading-[0.85]">Refuse</motion.h2>
      <div className="font-editorial text-[clamp(28px,4vw,64px)] italic text-white/70">ordinary</div>
      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Link href={start.href} className="group flex items-center gap-2 rounded-full bg-[#ecebe6] px-7 py-3.5 text-[13px] font-semibold text-black transition hover:bg-accent">{start.label} <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link>
        <Link href="/parts" className="flex items-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-[13px] transition hover:border-white/60">Browse parts</Link>
      </div>
    </section>
  );
}
