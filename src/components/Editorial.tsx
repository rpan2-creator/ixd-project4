"use client";
import { motion, useInView, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BuildConfig, STOCK } from "@/lib/build";
import type { MyCar } from "@/lib/store";
import { useStore } from "@/lib/store";
import { MyCarScene } from "@/components/MyCarScene";
import { AnyCar } from "@/components/three/AnyCar";
import { HeadlightsOn, NeonTubes } from "@/components/three/Reveal";
import { useHydrated } from "@/components/ui";
import { proxied } from "@/lib/img";

/* Home (reference: luxury tuning-studio site) — dark, serif, a scroll story:
   line-up hero → manifesto → one screen per kind of modification → top-down → previous builds → cars in 3D → close. */

const HERO: MyCar = { year: 2020, make: "Nissan", model: "GT-R", trim: "NISMO", specSource: "curated", location: "", mods: [], modelId: "3ed145f2-2363-44cd-9875-49c2217cf674", color: { name: "Solid Red", hex: "#b3121b", finish: "gloss" } };
const SUPRA: MyCar = { year: 2023, make: "Toyota", model: "Supra", trim: "3.0", specSource: "curated", location: "", mods: [], modelId: "bec9f917-ac63-42e3-a381-9f667367ca0d", color: { name: "Nocturnal", hex: "#141518", finish: "metallic" } };
const SIDE = {
  left: "https://gduhdsoenywxlcmefueb.supabase.co/storage/v1/object/public/car-models/sketchfab/980a52a5031a4b07a0f206b82ebb1275.glb",
  right: "https://gduhdsoenywxlcmefueb.supabase.co/storage/v1/object/public/car-models/sketchfab/7d3b9ae0f8014d58a9e8547b5c29aef9.glb",
};
const HERO_CFG: BuildConfig = { ...STOCK, wheel: { id: "volk-te37-ultra", dia: 19, finish: "bronze" }, height: "coilovers", aero: { ...STOCK.aero, lip: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", wing: "adro-swan" } } };

/** Mount a 3D scene only while it is on (or near) the screen — keeps the page light. */
function Lazy({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: "300px 0px 300px 0px" });
  const [mounted, setMounted] = useState(false);
  useEffect(() => { if (near) setMounted(true); }, [near]);
  useEffect(() => { if (!near && mounted) { const t = setTimeout(() => setMounted(false), 4000); return () => clearTimeout(t); } }, [near, mounted]);
  return <div ref={ref} className={className}>{mounted ? children : null}</div>;
}

function SideCar({ url, x, z, ry, hex }: { url: string; x: number; z: number; ry: number; hex: string }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), 1600); return () => clearTimeout(t); }, []);
  if (!go) return null;
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <Suspense fallback={null}><AnyCar url={url} config={STOCK} baseColor={hex} baseFinish="metallic" /></Suspense>
    </group>
  );
}

function Words({ text, className = "", delay = 0, now = false }: { text: string; className?: string; delay?: number; now?: boolean }) {
  // The wrapper is observed (not the clipped word), so IntersectionObserver always sees it.
  return (
    <motion.span className={className} initial="hide" {...(now ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.2 } })}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom">
          <motion.span className="inline-block" variants={{ hide: { y: "110%" }, show: { y: 0 } }} transition={{ delay: delay + i * 0.06, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>{w}&nbsp;</motion.span>
        </span>
      ))}
    </motion.span>
  );
}

export const BAD_IMG = /logo|transparent|white_on|black-01|icon|badge|banner|favicon|placeholder|svg|og[-_]image|open-graph|bpfb/i;
/** Hand-picked build photos from the cases library for the manifesto collage. */
const FLYERS = [
  "https://news.csfrace.com/wp-content/uploads/2021/03/DSC01437.jpg",
  "https://vossenwheels.com/wp-content/uploads/2021/02/BMW-M8-Hybrid-Forged-Series-HF-3-%C2%A9-Vossen-Wheels-2021-825.jpg",
  "https://www.vividracing.com/blog/wp-content/uploads/VR_Forged_C8_Corvette-9.jpg",
  "https://mvforged.com/wp-content/uploads/2024/04/bmw-m8-005.jpg",
  "http://europeanautosource.com/cdn/shop/articles/bmw-m4-g82-carbon-aero-20-vff-103-carbon-graphite_51912010866_o.jpg?crop=center&height=1200&v=1681765612&width=1200",
];

export function EditorialHome() {
  const h = useHydrated();
  const myCar = useStore((s) => s.car);
  const start = h && myCar ? { href: "/preview?tab=configure", label: `Modify my ${myCar.model}` } : { href: "/garage?new=1", label: "Build my car" };
  return (
    <div className="bg-[#070708] text-[#ecebe6]">
      <Hero start={start} />
      <Manifesto />
      <Category n="01" title="Bodystyling" copy="Lips, splitters, skirts, diffusers and wings from ADRO, Vorsteiner, APR, Verus and more — fitted to your car's measured body, priced per part." href="/parts?cat=aero" cfg={{ ...STOCK, aero: { lip: true, skirts: true, diffuser: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts", diffuser: "adro-diffuser", wing: "adro-swan" } } }} cam="rear" />
      <Category n="02" title="Wheels" copy="Real 3D wheels from HRE, BBS, Volk, Vossen and Apex. Bolt pattern, size and offset are checked against your exact car before you fall in love." href="/parts?cat=wheels" cfg={{ ...STOCK, wheel: { id: "bbs-lm", dia: 19, finish: "gold" }, height: "coilovers" }} cam="wheel" flip />
      <Category n="03" title="Exhaust" copy="Cat-back, axle-back and titanium systems with the brand, the part number and what it does to sound and power — then hear a simulation before you buy." href="/parts?cat=exhaust" cfg={{ ...STOCK, exhaust: { system: "titanium", tips: "burnt" } }} cam="exhaust" />
      <Category n="04" title="Lighting" copy="Smoked tails, tinted and selective-yellow heads, underglow — with the state rules that come with them." href="/parts?cat=lighting" cfg={{ ...STOCK, lighting: { tails: "smoked", heads: "stock", on: true } }} cam="front" flip lights />
      <TopDown />
      <PreviousBuilds />
      <Lineup start={start} />
      <Close start={start} />
    </div>
  );
}

function Hero({ start }: { start: { href: string; label: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  return (
    <section ref={ref} className="relative h-[100svh] min-h-[640px] overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-0">
        <MyCarScene forCar={HERO} config={HERO_CFG} className="h-full w-full" mode="reveal" initial="heroLine" fov={30} scrollZoom={false} interactive={false}>
          <NeonTubes />
          <HeadlightsOn />
          <SideCar url={SIDE.left} x={-3.05} z={1.1} ry={0.18} hex="#141518" />
          <SideCar url={SIDE.right} x={3.05} z={1.1} ry={-0.18} hex="#8c8f94" />
        </MyCarScene>
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,transparent_30%,rgba(7,7,8,.85)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#070708] to-transparent" />
      <motion.div style={{ opacity: fade }} className="absolute inset-x-0 top-[17vh] text-center">
        <h1 className="font-editorial text-[clamp(44px,7vw,120px)]">
          <Words now delay={0.3} text="For those who" /><br /><Words now text="refuse ordinary" delay={0.55} className="italic" />
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mx-auto mt-5 max-w-md px-6 text-[11px] uppercase tracking-[0.18em] text-white/55 md:text-[13px] md:tracking-[0.22em]">Build your exact car · fit real parts in 3D · price it</motion.p>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }} className="absolute inset-x-0 bottom-[9vh] flex flex-wrap justify-center gap-3 px-4">
        <Link href={start.href} className="group flex items-center gap-2 rounded-full bg-[#ecebe6] px-6 py-3 text-[13px] font-semibold text-black transition hover:bg-accent">{start.label} <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link>
        <Link href="/inspiration" className="flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-[13px] backdrop-blur transition hover:border-white/60">See real builds</Link>
      </motion.div>
    </section>
  );
}

function Manifesto() {
  const [cases, setCases] = useState<{ image?: string | null; title: string }[]>([]);
  useEffect(() => { setCases(FLYERS.map((image) => ({ image, title: "" }))); }, []);
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const spread = useTransform(scrollYProgress, [0.15, 0.55], [0, 1]);
  return (
    <section ref={ref} className="relative flex min-h-[110svh] items-center justify-center overflow-hidden px-6 py-32">
      {SLOTS.map((pos, i) => <Flyer key={i} spread={spread} pos={pos} image={cases[i]?.image} />)}
      <h2 className="font-editorial relative z-10 max-w-4xl text-center text-[clamp(36px,5.4vw,88px)]">
        <Words text="We don't sell you parts." /><br /><Words text="We show you the car you'll have." delay={0.3} className="italic text-white/80" />
      </h2>
    </section>
  );
}

const SLOTS: [number, number, number][] = [[-34, -22, -8], [30, -26, 6], [-30, 20, 5], [32, 22, -6], [0, -34, 2]];
function Flyer({ spread, pos, image }: { spread: import("framer-motion").MotionValue<number>; pos: [number, number, number]; image?: string | null }) {
  const x = useTransform(spread, [0, 1], ["0vw", `${pos[0]}vw`]);
  const y = useTransform(spread, [0, 1], ["0vh", `${pos[1]}vh`]);
  const rotate = useTransform(spread, [0, 1], [0, pos[2]]);
  const opacity = useTransform(spread, [0, 0.2], [0, 0.9]);
  if (!image) return null;
  return (
    <motion.div style={{ x, y, rotate, opacity }} className="absolute h-[22vh] w-[16vh] overflow-hidden rounded-md shadow-2xl">
      <img src={proxied(image)} alt="" className="h-full w-full object-cover" loading="lazy" />
    </motion.div>
  );
}

function Category({ n, title, copy, href, cfg, cam, flip = false, lights = false }: { n: string; title: string; copy: string; href: string; cfg: BuildConfig; cam: "rear" | "wheel" | "exhaust" | "front"; flip?: boolean; lights?: boolean }) {
  return (
    <section className={`grid min-h-[92svh] items-stretch md:grid-cols-[0.8fr_1.2fr] ${flip ? "md:[&>*:first-child]:order-2" : ""}`}>
      <div className="flex flex-col justify-center px-6 py-20 md:px-[6vw]">
        <div className="text-[11px] uppercase tracking-[0.3em] text-white/40">{n}</div>
        <h3 className="font-editorial mt-4 text-[clamp(52px,6vw,104px)]"><Words text={title} /></h3>
        <motion.p initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3, duration: 0.8 }} className="mt-6 max-w-sm text-[14px] leading-relaxed text-white/60">{copy}</motion.p>
        <Link href={href} className="group mt-8 inline-flex w-fit items-center gap-2 border-b border-white/30 pb-1 text-[12px] uppercase tracking-[0.2em] text-white/80 hover:border-white">Explore {title.toLowerCase()} <ArrowUpRight size={13} className="transition group-hover:rotate-45" /></Link>
      </div>
      <Lazy className="relative min-h-[60svh] overflow-hidden md:min-h-0">
        <MyCarScene forCar={cam === "wheel" ? SUPRA : HERO} config={cfg} className="absolute inset-0" mode={lights ? "reveal" : "night"} initial={cam} fov={30} scrollZoom={false} interactive={false} smallLoader>
          {lights ? <HeadlightsOn /> : null}
        </MyCarScene>
        <div className={`pointer-events-none absolute inset-y-0 ${flip ? "right-0 bg-gradient-to-l" : "left-0 bg-gradient-to-r"} w-24 from-[#070708] to-transparent`} />
      </Lazy>
    </section>
  );
}

function TopDown() {
  const [hex, setHex] = useState("#b3121b");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  useEffect(() => {
    if (!inView) return;
    const list = ["#b3121b", "#1c5ab8", "#e8c21a", "#0f5e48", "#ecebe6"];
    let i = 0;
    const t = setInterval(() => { i = (i + 1) % list.length; setHex(list[i]); }, 2200);
    return () => clearInterval(t);
  }, [inView]);
  const cfg: BuildConfig = { ...HERO_CFG, paint: { color: `hex:${hex}|Colour`, finish: "gloss", method: "paint" } };
  return (
    <section ref={ref} className="relative h-[110svh] overflow-hidden">
      <Lazy className="absolute inset-0">
        <MyCarScene forCar={HERO} config={cfg} className="h-full w-full" mode="night" initial="top" fov={30} scrollZoom={false} interactive={false} smallLoader />
      </Lazy>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_35%,rgba(7,7,8,.9)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-[16vh] text-center">
        <h2 className="font-editorial text-[clamp(56px,9vw,160px)]"><Words text="Ordinary" /><br /><Words text="ends here" delay={0.2} className="italic" /></h2>
        <p className="mt-4 text-[12px] uppercase tracking-[0.25em] text-white/50">Every colour sweeps across your car in real time</p>
      </div>
    </section>
  );
}

function PreviousBuilds() {
  const [items, setItems] = useState<{ url: string; title: string; image?: string | null; site?: string; vehicle?: string }[]>([]);
  useEffect(() => { fetch("/api/cases?limit=60").then((r) => r.json()).then((j) => setItems((j.items ?? []).filter((c: { image?: string }) => c.image && !BAD_IMG.test(c.image)).slice(0, 8))).catch(() => {}); }, []);
  if (!items.length) return null;
  return (
    <section className="px-6 py-28 md:px-[6vw]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="font-editorial text-[clamp(48px,6vw,104px)]"><Words text="Previous" /> <Words text="builds" className="italic" delay={0.15} /></h2>
        <Link href="/inspiration" className="group mb-3 inline-flex items-center gap-2 border-b border-white/30 pb-1 text-[12px] uppercase tracking-[0.2em] text-white/80 hover:border-white">All real builds <ArrowUpRight size={13} className="transition group-hover:rotate-45" /></Link>
      </div>
      <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map((c, i) => (
          <motion.a key={c.url} href={c.url} target="_blank" rel="noreferrer" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.08, duration: 0.8 }} className={`group relative overflow-hidden ${i % 3 === 0 ? "aspect-[3/4]" : "aspect-square"}`}>
            <img src={proxied(c.image!)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-[1.4s] group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-x-3 bottom-3"><div className="line-clamp-2 text-[13px]">{c.title}</div><div className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/50">{c.site}</div></div>
          </motion.a>
        ))}
      </div>
    </section>
  );
}

const LINEUP = ["Chevrolet Corvette · C6 · C7 · C8", "Toyota GR Supra · A80 · A90", "Porsche 911 · 991.2 · 992", "Nissan GT-R · R35", "BMW M3 · M4 · M2 · M5", "Honda Civic Type R · FK8 · FL5", "Ford Mustang · S550 · S650", "Subaru WRX · VA · VB", "Toyota GR86 · Subaru BRZ", "Mazda MX-5 · ND", "VW Golf GTI · Golf R", "Audi RS3 · RS5 · R8", "Tesla Model 3 · Model Y", "Jeep Wrangler · Ford Bronco", "Lamborghini Huracán"];
function Lineup({ start }: { start: { href: string; label: string } }) {
  return (
    <section className="border-y border-white/10 py-24">
      <div className="px-6 text-center md:px-[6vw]">
        <div className="text-[11px] uppercase tracking-[0.3em] text-white/40">65 generations · every trim · every factory colour</div>
        <h2 className="font-editorial mt-4 text-[clamp(44px,5.4vw,92px)]"><Words text="Your car," /> <Words text="exactly" className="italic" delay={0.15} /></h2>
      </div>
      <div className="relative mt-12 overflow-hidden">
        <motion.div className="flex w-max gap-10 whitespace-nowrap text-[clamp(20px,2.2vw,34px)] text-white/70" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 60, ease: "linear", repeat: Infinity }}>
          {[...LINEUP, ...LINEUP].map((l, i) => <span key={i} className="font-editorial">{l} <span className="text-accent">✦</span></span>)}
        </motion.div>
      </div>
      <div className="mt-12 flex justify-center"><Link href={start.href} className="group flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-[13px] transition hover:border-white/60">{start.label} <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link></div>
    </section>
  );
}

function Close({ start }: { start: { href: string; label: string } }) {
  return (
    <section className="relative flex min-h-[80svh] flex-col items-center justify-center px-6 py-28 text-center">
      <div className="text-[11px] uppercase tracking-[0.3em] text-white/40">Build · fit · price · install</div>
      <h2 className="font-editorial mt-6 text-[clamp(56px,9vw,170px)]"><Words text="Refuse" /><br /><Words text="ordinary" className="italic" delay={0.2} /></h2>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href={start.href} className="group flex items-center gap-2 rounded-full bg-[#ecebe6] px-7 py-3.5 text-[13px] font-semibold text-black transition hover:bg-accent">{start.label} <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link>
        <Link href="/parts" className="flex items-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-[13px] transition hover:border-white/60">Browse parts</Link>
      </div>
    </section>
  );
}
