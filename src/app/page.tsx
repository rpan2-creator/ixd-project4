"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Box, Car, Compass, DollarSign, Layers, MapPin, Search, Sparkles, Wrench } from "lucide-react";
import { BuildConfig, STOCK, lineItems, paintName, totals, usd } from "@/lib/build";
import { CATEGORIES, WHEELS, AERO_PRODUCTS, makePaints } from "@/lib/catalog";
import { matchSpec } from "@/lib/vehicles";
import { MyCarScene } from "@/components/MyCarScene";
import { BuildSwitcher, buildsFor } from "@/components/BuildSwitcher";
import { Showcase } from "@/components/Showcase";
import { RimIcon } from "@/components/RimIcon";
import { img } from "@/lib/inspiration";
import { proxied } from "@/lib/img";
import { MyCar, useStore } from "@/lib/store";
import { VehiclePicker } from "@/components/VehiclePicker";
import { CaseCard, CaseDrawer, CaseItem } from "@/components/CaseDrawer";
import { Reveal, useHydrated } from "@/components/ui";


export default function Home() {
  const [open, setOpen] = useState<CaseItem | null>(null);
  return (
    <>
      <Hero />
      <Entries />
      <ForYourCar onOpen={setOpen} />
      <ByPart />
      <ByStyle />
      <Trending onOpen={setOpen} />
      <Continue />
      <Map />
      <CaseDrawer c={open} onClose={() => setOpen(null)} />
    </>
  );
}

/* ───────────────────────── hero ───────────────────────── */
function Hero() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  if (!h) return <section className="h-[100svh] bg-[#060608]" />;
  return car ? <MyHero /> : <GuestHero />;
}

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};
const DEMO_CAR: MyCar = { year: 2024, make: "BMW", model: "M4", trim: "Competition", specSource: "curated", location: "", mods: [], color: { name: "Brooklyn Grey", hex: "#8c9091", finish: "metallic" } };
const DEMO_WHEELS = ["volk-te37-ultra", "bbs-lm", "volk-ce28n", "vossen-hf5", "bbs-fir"];
const DEMO_AERO: { id: string; label: string; aero: BuildConfig["aero"] }[] = [
  { id: "none", label: "Factory", aero: STOCK.aero },
  { id: "duck", label: "Ducktail", aero: { ...STOCK.aero, lip: true, wing: "ducktail", trim: "carbon", picks: { lip: "adro-lip", wing: "adro-ducktail" } } },
  { id: "swan", label: "Swan-neck", aero: { lip: true, skirts: true, diffuser: true, wing: "swan", trim: "carbon", picks: { lip: "adro-lip", skirts: "adro-skirts", diffuser: "adro-diffuser", wing: "adro-swan" } } },
  { id: "gt", label: "GT wing", aero: { lip: true, skirts: true, diffuser: true, wing: "gtwing", trim: "carbon", picks: { lip: "verus-splitter", wing: "apr-gtc300" } } },
];

/** New visitor: the product itself, configurator-style (side profile + three option cards). */
function GuestHero() {
  const [cfg, setCfg] = useState<BuildConfig>({ ...STOCK, wheel: { id: "volk-te37-ultra", dia: 19, finish: "bronze" }, tire: "michelin-ps4s", paint: { color: "hex:#0f5e48|Isle of Man Green", finish: "metallic", method: "paint" }, aero: DEMO_AERO[1].aero, height: "springs" });
  const spec = matchSpec("BMW", "M4", 2024);
  const t = totals(lineItems(cfg, spec, "Competition"));
  const paints = makePaints("BMW").slice(0, 6);
  const curPaint = cfg.paint.color.slice(4, 11);
  return (
    <section className="relative h-[100svh] min-h-[760px] overflow-hidden bg-[#060608]">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 }} className="absolute inset-0">
        <MyCarScene forCar={DEMO_CAR} config={cfg} className="h-full w-full" initial="profileLow" scrollZoom={false} interactive={false} />
      </motion.div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-black/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-black via-black/60 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-24 z-10 mx-auto flex max-w-[1500px] items-start justify-between px-5 md:top-28 md:px-10">
        <div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="hud-label !text-white/60">Live 3D · try it right here</motion.div>
          <h1 className="font-display mt-3 text-[clamp(36px,4.6vw,78px)] leading-[0.9]">
            {["Build it", "before you buy it."].map((w, k) => (
              <span key={w} className="block overflow-hidden">
                <motion.span className={`block ${k === 1 ? "text-accent" : ""}`} initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ delay: 0.3 + k * 0.12, duration: 1, ease: [0.16, 1, 0.3, 1] }}>{w}</motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-4 max-w-md text-sm text-white/65">Your exact car in 3D — real wheels from Volk, BBS, HRE, Vossen; aero from ADRO and Verus; real builds of your model, real prices, a shop to install it.</motion.p>
        </div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="hidden text-right md:block">
          <div className="hud-label !text-white/50">2024 BMW M4 · est. build</div>
          <div className="mt-1 text-3xl font-bold tabular-nums" style={{ fontStretch: "112%" }}>{usd(t.low)}<span className="text-white/40">–{usd(t.high)}</span></div>
          <div className="mt-1 text-[11px] text-white/50">parts + install · live as you change it</div>
        </motion.div>
      </div>

      {/* option cards (Porsche-configurator style) */}
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.8 }} className="absolute inset-x-3 bottom-6 z-20 mx-auto grid max-w-5xl gap-2 md:inset-x-10 md:grid-cols-[1fr_1.3fr_1fr_auto]">
        <div className="glass rounded-[22px] p-4">
          <div className="hud-label mb-3">Colour</div>
          <div className="flex gap-2">
            {paints.map((p) => (
              <button key={p.name} title={p.name} onClick={() => setCfg((c) => ({ ...c, paint: { color: `hex:${p.hex}|${p.name}`, finish: p.finish ?? "gloss", method: "paint" } }))} className={`h-8 w-8 rounded-full border-2 transition hover:scale-110 ${curPaint === p.hex ? "border-accent" : "border-white/15"}`} style={{ background: `radial-gradient(circle at 30% 25%, #ffffff70, ${p.hex} 50%, #000 125%)` }} />
            ))}
          </div>
        </div>
        <div className="glass rounded-[22px] p-4">
          <div className="hud-label mb-3">Wheels · real 3D</div>
          <div className="flex gap-2">
            {DEMO_WHEELS.map((id) => {
              const w = WHEELS.find((x) => x.id === id)!;
              const on = cfg.wheel?.id === id;
              return (
                <button key={id} title={`${w.brand} ${w.model}`} onClick={() => setCfg((c) => ({ ...c, wheel: { id, dia: w.sizes.includes(19) ? 19 : w.sizes[0], finish: w.finishes[0].id } }))} className={`rounded-full p-0.5 transition hover:scale-110 ${on ? "ring-2 ring-accent" : ""}`}>
                  <RimIcon design={w.design} color={lum(w.finishes[0].hex) < 0.25 ? "#9a9da3" : w.finishes[0].hex} size={32} />
                </button>
              );
            })}
          </div>
        </div>
        <div className="glass rounded-[22px] p-4">
          <div className="hud-label mb-3">Aero</div>
          <div className="flex flex-wrap gap-1">
            {DEMO_AERO.map((a) => (
              <button key={a.id} onClick={() => setCfg((c) => ({ ...c, aero: a.aero }))} className={`rounded-full px-2.5 py-1 text-[11px] transition ${JSON.stringify(cfg.aero) === JSON.stringify(a.aero) ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10"}`}>{a.label}</button>
            ))}
          </div>
        </div>
        <Link href="/garage" className="group flex items-center justify-center gap-2 rounded-[22px] bg-accent px-6 py-4 text-sm font-semibold text-black" data-cursor="hover">
          Now on my car <ArrowRight size={15} className="transition group-hover:translate-x-1" />
        </Link>
      </motion.div>
    </section>
  );
}

/** Returning user: their own car is the hero; switch between their builds, start a new one, or showcase. */
function MyHero() {
  const car = useStore((s) => s.car)!;
  const config = useStore((s) => s.config);
  const saved = useStore((s) => s.saved);
  const activeBuild = useStore((s) => s.activeBuild);
  const garage = useStore((s) => s.garage);
  const switchCar = useStore((s) => s.switchCar);
  const [show, setShow] = useState(false);
  const router = useRouter();
  const builds = buildsFor(saved, car);
  const name = builds.find((b) => b.id === activeBuild)?.name;
  return (
    <section className="relative h-[100svh] min-h-[720px] overflow-hidden bg-[#060608]">
      <motion.div initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
        <MyCarScene config={config} className="h-full w-full" initial="hero" mode="night" autoRotate scrollZoom={false} focalX={-0.5} />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-transparent to-black/60" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-black/70 to-transparent" />

      <div className="relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-14 md:px-10">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="hud-label flex items-center gap-3 !text-white/70">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent text-accent" /> My garage
          {garage.length > 1 && (
            <span className="pointer-events-auto flex gap-1">
              {garage.map((g) => (
                <button key={g.id} onClick={() => switchCar(g.id!)} className={`rounded-full px-2 py-0.5 text-[10px] normal-case tracking-normal ${g.id === car.id ? "bg-white text-black" : "bg-white/10 text-white/70 hover:bg-white/20"}`}>{g.model}</button>
              ))}
            </span>
          )}
        </motion.div>
        <h1 className="font-display mt-4 text-[clamp(52px,9vw,160px)] leading-[0.84]">
          <span className="block overflow-hidden"><motion.span className="block" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ delay: 0.25, duration: 1, ease: [0.16, 1, 0.3, 1] }}>{car.make}</motion.span></span>
          <span className="block overflow-hidden"><motion.span className="block text-accent" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ delay: 0.37, duration: 1, ease: [0.16, 1, 0.3, 1] }}>{car.model}</motion.span></span>
        </h1>
        <div className="mt-3 text-sm text-white/60">{car.year}{car.trim ? ` · ${car.trim}` : ""}{car.color ? ` · ${car.color.name}` : ""} — {name ? `build “${name}”` : builds.length ? `${builds.length} build${builds.length > 1 ? "s" : ""}` : "your base car"}</div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <BuildSwitcher />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/preview?tab=configure" className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-black" data-cursor="hover">Open in 3D Studio <ArrowRight size={14} className="transition group-hover:translate-x-1" /></Link>
          <button onClick={() => setShow(true)} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm backdrop-blur hover:bg-white/20"><Sparkles size={14} /> Showcase</button>
          <Link href="/inspiration" className="flex items-center gap-2 rounded-full px-5 py-3 text-sm text-white/80 hairline hover:bg-white/5">Find {car.model} builds</Link>
        </div>
      </div>
      <AnimatePresence>{show && <Showcase car={car} config={config} name={name} onClose={() => setShow(false)} onStudio={() => router.push("/preview?tab=configure")} />}</AnimatePresence>
    </section>
  );
}

/* ───────────────────────── two ways in ───────────────────────── */
function Entries() {
  const router = useRouter();
  const [pick, setPick] = useState(false);
  return (
    <section className="relative z-10 mx-auto -mt-6 max-w-[1500px] px-5 md:px-10">
      <div className="grid gap-4 md:grid-cols-2">
        <Reveal>
          <Link href="/inspiration?scope=any" className="group relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] border border-line bg-bg2 p-7 md:p-9" data-cursor="hover">
            <img src={img("photo-1617531653332-bd46c24f2068", 1400)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-[1.4s] group-hover:scale-105 group-hover:opacity-55" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
            <div className="relative flex items-center gap-2 text-xs text-white/70"><Compass size={14} className="text-accent" /> Not sure yet</div>
            <div className="relative">
              <div className="font-display text-[clamp(34px,4vw,60px)]">Find inspiration</div>
              <p className="mt-2 max-w-sm text-sm text-white/70">Browse real builds by car, part, style and budget. See what owners changed and what it cost — then put it on your car.</p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm backdrop-blur transition group-hover:bg-accent group-hover:text-black">Browse builds <ArrowUpRight size={14} /></span>
            </div>
          </Link>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] border border-line bg-[linear-gradient(135deg,#1a0d06,#0c0d10_60%)] p-7 md:p-9">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl" />
            <div className="relative flex items-center gap-2 text-xs text-white/70"><Wrench size={14} className="text-accent" /> I know what I want</div>
            <AnimatePresence mode="wait">
              {!pick ? (
                <motion.div key="a" exit={{ opacity: 0, y: -10 }} className="relative">
                  <div className="font-display text-[clamp(34px,4vw,60px)]">Start with my car</div>
                  <p className="mt-2 max-w-sm text-sm text-white/70">Pick your car, choose the parts, see them on your 3D model, check fitment and price, then book a shop.</p>
                  <button onClick={() => setPick(true)} className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black" data-cursor="hover">Choose my car <ArrowRight size={14} /></button>
                </motion.div>
              ) : (
                <motion.div key="b" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative">
                  <VehiclePicker compact cta="Open my car in 3D" onDone={() => router.push("/preview?tab=configure")} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── builds for your car ───────────────────────── */
function useCases(params: Record<string, string> | null) {
  const [items, setItems] = useState<CaseItem[]>([]);
  const key = params ? new URLSearchParams(params).toString() : "";
  useEffect(() => {
    if (params === null) return;
    fetch(`/api/cases?${key}`).then((r) => r.json()).then((j) => setItems(j.items ?? [])).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return items;
}

function ForYourCar({ onOpen }: { onOpen: (c: CaseItem) => void }) {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const items = useCases(h && car ? { make: car.make, model: car.model, limit: "12" } : null);
  if (!h) return null;
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-28 md:px-10">
      <Head kicker="For your car" title={car ? `${car.make} ${car.model} builds` : "Builds for your car"} desc={car ? "Real builds of your model from forums, galleries and owners." : "Add your car and we'll pull builds of your exact model from around the web."} href={car ? "/inspiration" : "/garage"} cta={car ? "See all" : "Add my car"} />
      {car && (
        <div className="no-scrollbar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 md:-mx-10 md:px-10">
          {items.filter((c) => c.image || c.video_id).map((c, i) => (
            <div key={c.url} className="w-[260px] shrink-0 snap-start md:w-[300px]"><CaseCard c={c} i={i} onOpen={onOpen} /></div>
          ))}
          {!items.length && (
            <Link href="/inspiration" className="flex h-[300px] w-[300px] shrink-0 flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-line2 text-sm text-muted hover:text-ink">
              <Search size={18} /> Search the web for {car.model} builds
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

/* ───────────────────────── by part ───────────────────────── */
const PART_META: Record<string, { n: string; d: string }> = {
  wheels: { n: `${WHEELS.length}`, d: "HRE · BBS · Volk · Vossen · Apex · Enkei · Titan 7" },
  aero: { n: `${AERO_PRODUCTS.length}`, d: "ADRO · Verus · Vorsteiner · APR · Maxton" },
  paint: { n: "∞", d: "Factory colours for your make, any wrap colour" },
  height: { n: "4", d: "Springs · coilovers · air" },
  exhaust: { n: "3", d: "Axle-back · cat-back · titanium + sound clips" },
  tires: { n: "5", d: "Summer · all-season · track · A/T" },
  lighting: { n: "3", d: "Smoked tails · tinted heads" },
  brakes: { n: "6", d: "Caliper colour · big brake kits" },
  interior: { n: "5", d: "Leather colours · trim" },
  tint: { n: "4", d: "Ceramic 70 → 5% VLT" },
};
function ByPart() {
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-28 md:px-10">
      <Head kicker="Browse by part" title="What do you want to change?" desc="Jump straight to builds and products for one part." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {CATEGORIES.map((c, i) => (
          <Reveal key={c.id} delay={(i % 5) * 0.05}>
            <Link href={`/inspiration?cat=${c.id}`} className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[22px] border border-line bg-bg2 p-5 transition hover:border-accent/50" data-cursor="hover">
              <div className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-accent/0 blur-2xl transition duration-700 group-hover:bg-accent/25" />
              <div className="flex items-start justify-between">
                <span className="text-[11px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                <ArrowUpRight size={16} className="text-dim transition group-hover:rotate-45 group-hover:text-accent" />
              </div>
              <div className="relative">
                <div className="text-[44px] font-bold leading-none tabular-nums" style={{ fontStretch: "125%" }}>{PART_META[c.id]?.n}</div>
                <div className="mt-3 text-lg font-semibold" style={{ fontStretch: "112%" }}>{c.label}</div>
                <div className="mt-1 text-[11px] leading-snug text-muted">{PART_META[c.id]?.d}</div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── by style ───────────────────────── */
const STYLE_TILES = [
  { s: "Track", d: "Aero, grip, brakes", photo: "photo-1617531653332-bd46c24f2068" },
  { s: "Stance", d: "Low, wide, fitment", photo: "photo-1580273916550-e323be2ae537" },
  { s: "OEM+", d: "Factory, only better", photo: "photo-1503376780353-7e6692767b70" },
  { s: "Clean", d: "Subtle, colour and wheels", photo: "photo-1555215695-3004980ad54e" },
  { s: "Show", d: "Wrap, widebody, lights", photo: "photo-1511919884226-fd3cad34687c" },
  { s: "Off-road", d: "Lift, A/T tires, armour", photo: "photo-1519641471654-76ce0107ad1b" },
];
function ByStyle() {
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-28 md:px-10">
      <Head kicker="Browse by style" title="Pick a direction" desc="Not sure about parts? Start from the feel you want." />
      <div className="grid gap-3 md:grid-cols-3">
        {STYLE_TILES.map((t, i) => (
          <Reveal key={t.s} delay={(i % 3) * 0.06}>
            <Link href={`/inspiration?style=${encodeURIComponent(t.s)}&scope=any`} className="group relative block aspect-[16/10] overflow-hidden rounded-[22px] border border-line" data-cursor="hover">
              <img src={img(t.photo, 1200)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[1.4s] ease-out group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
                <div>
                  <div className="font-display text-[clamp(30px,3vw,46px)]">{t.s}</div>
                  <div className="mt-1 text-xs text-white/70">{t.d}</div>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur transition group-hover:bg-accent group-hover:text-black"><ArrowUpRight size={16} /></span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── trending ───────────────────────── */
function Trending({ onOpen }: { onOpen: (c: CaseItem) => void }) {
  const items = useCases({ limit: "16" });
  const withPics = items.filter((c) => c.image || c.video_id);
  const list = withPics;
  if (!list.length) return null;
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-28 md:px-10">
      <Head kicker="Trending builds" title="Fresh from the community" desc="The latest builds people found on OFFSET — photos, part lists and costs." href="/inspiration?scope=any" cta="Discover all" />
      <div className="columns-2 gap-3 md:columns-4 [&>*]:mb-3 [&>*]:break-inside-avoid">
        {list.slice(0, 12).map((c, i) => <CaseCard key={c.url} c={c} i={i} onOpen={onOpen} />)}
      </div>
    </section>
  );
}

/* ───────────────────────── continue ───────────────────────── */
function Continue() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const config = useStore((s) => s.config);
  const saved = useStore((s) => s.saved);
  const cases = useStore((s) => s.cases);
  const modified = JSON.stringify(config) !== JSON.stringify(STOCK);
  if (!h || (!car && !saved.length && !cases.length)) return null;
  const w = config.wheel ? WHEELS.find((x) => x.id === config.wheel!.id) : null;
  return (
    <section className="mx-auto max-w-[1500px] px-5 pt-28 md:px-10">
      <Head kicker="Continue" title="Pick up where you left off" />
      <div className="grid gap-3 md:grid-cols-3">
        <Link href="/preview?tab=configure" className="group rounded-[22px] border border-line bg-bg2 p-6 transition hover:border-line2" data-cursor="hover">
          <div className="flex items-center gap-2 text-xs text-muted"><Box size={13} className="text-accent" /> Current build</div>
          <div className="mt-4 text-xl font-semibold" style={{ fontStretch: "112%" }}>{car ? `${car.year} ${car.make} ${car.model}` : "No car yet"}</div>
          <div className="mt-2 space-y-1 text-sm text-muted">
            {modified ? (
              <>
                {w && <div>{w.brand} {w.model} {config.wheel!.dia}&quot;</div>}
                {config.paint.color !== "stock" && <div>{paintName(config)}</div>}
                {config.aero.wing !== "none" && <div>Wing: {config.aero.wing}</div>}
              </>
            ) : <div>Factory configuration</div>}
          </div>
          <div className="mt-5 flex items-center gap-1 text-sm text-accent">Open 3D Studio <ArrowRight size={14} className="transition group-hover:translate-x-1" /></div>
        </Link>
        <Link href="/plan" className="group rounded-[22px] border border-line bg-bg2 p-6 transition hover:border-line2" data-cursor="hover">
          <div className="flex items-center gap-2 text-xs text-muted"><Layers size={13} className="text-accent" /> Saved plans</div>
          <div className="mt-4 text-5xl font-bold tabular-nums" style={{ fontStretch: "125%" }}>{saved.length}</div>
          <div className="mt-2 text-sm text-muted">{saved[0] ? `Latest: ${saved[0].name}` : "Save a build from the Studio"}</div>
          <div className="mt-5 flex items-center gap-1 text-sm text-accent">My plans <ArrowRight size={14} className="transition group-hover:translate-x-1" /></div>
        </Link>
        <Link href="/plan" className="group rounded-[22px] border border-line bg-bg2 p-6 transition hover:border-line2" data-cursor="hover">
          <div className="flex items-center gap-2 text-xs text-muted"><Sparkles size={13} className="text-accent" /> Saved builds</div>
          <div className="mt-4 flex -space-x-3">
            {cases.slice(0, 5).map((c) => (
              <span key={c.url} className="h-14 w-14 overflow-hidden rounded-full border-2 border-bg2 bg-black">{c.image && <img src={proxied(c.image)} alt="" className="h-full w-full object-cover" />}</span>
            ))}
            {!cases.length && <span className="text-sm text-muted">Nothing saved yet</span>}
          </div>
          <div className="mt-5 flex items-center gap-1 text-sm text-accent">{cases.length} saved <ArrowRight size={14} className="transition group-hover:translate-x-1" /></div>
        </Link>
      </div>
    </section>
  );
}

/* ───────────────────────── everything connects ───────────────────────── */
const NODES = [
  { t: "Discover", d: "Real builds by car, part, style, budget", href: "/inspiration", icon: Compass, x: 12, y: 18 },
  { t: "3D Studio", d: "Your exact car. Wheels, colour, aero, stance", href: "/preview?tab=configure", icon: Box, x: 50, y: 6 },
  { t: "Parts & fit", d: "Live products, prices, fitment checks", href: "/parts", icon: Wrench, x: 88, y: 18 },
  { t: "Budget", d: "Parts + labour + alignment, DIY vs shop", href: "/cost", icon: DollarSign, x: 88, y: 82 },
  { t: "Shops", d: "Installers near you, one-tap quote", href: "/shops", icon: MapPin, x: 50, y: 94 },
  { t: "AI Advisor", d: "Ask anything, get a matched build", href: "#advisor", icon: Sparkles, x: 12, y: 82 },
];
function Map() {
  return (
    <section className="mx-auto max-w-[1500px] px-5 py-28 md:px-10">
      <Head kicker="One place" title="Go anywhere, in any order" desc="Start from a photo, a part, a budget or your car. Everything you choose follows you between tools." />
      <div className="relative hidden aspect-[16/7] rounded-[28px] border border-line bg-[radial-gradient(circle_at_50%_50%,rgba(255,90,31,0.08),transparent_60%)] md:block">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {NODES.map((n) => (
            <motion.line key={n.t} x1="50" y1="50" x2={n.x} y2={n.y} stroke="rgba(255,255,255,0.12)" strokeWidth="0.15" strokeDasharray="0.8 0.8" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
          ))}
        </svg>
        <div className="absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-center">
          <Car size={22} className="text-accent" />
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider">Your car</div>
        </div>
        {NODES.map((n, i) => (
          <motion.div key={n.t} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.08 }} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${n.x}%`, top: `${n.y}%` }}>
            {n.href === "#advisor" ? (
              <button onClick={() => window.dispatchEvent(new Event("open-advisor"))} className="glass group flex w-56 items-start gap-3 rounded-2xl p-4 text-left transition hover:border-accent/50" data-cursor="hover">
                <n.icon size={16} className="mt-0.5 shrink-0 text-accent" />
                <span><span className="block text-sm font-semibold">{n.t}</span><span className="block text-[11px] text-muted">{n.d}</span></span>
              </button>
            ) : (
              <Link href={n.href} className="glass group flex w-56 items-start gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-accent/50" data-cursor="hover">
                <n.icon size={16} className="mt-0.5 shrink-0 text-accent" />
                <span><span className="block text-sm font-semibold">{n.t}</span><span className="block text-[11px] text-muted">{n.d}</span></span>
              </Link>
            )}
          </motion.div>
        ))}
      </div>
      <div className="grid gap-2 md:hidden">
        {NODES.map((n) => (
          <Link key={n.t} href={n.href === "#advisor" ? "/" : n.href} className="flex items-center gap-3 rounded-2xl border border-line p-4">
            <n.icon size={16} className="text-accent" />
            <span><span className="block text-sm font-semibold">{n.t}</span><span className="block text-[11px] text-muted">{n.d}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Head({ kicker, title, desc, href, cta }: { kicker: string; title: string; desc?: string; href?: string; cta?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <div className="hud-label">{kicker}</div>
        <h2 className="font-display mt-3 text-[clamp(34px,4.6vw,72px)]">{title}</h2>
        {desc && <p className="mt-3 text-[15px] text-muted">{desc}</p>}
      </div>
      {href && cta && (
        <Link href={href} className="group flex items-center gap-2 rounded-full px-5 py-2.5 text-sm hairline hover:bg-white/5" data-cursor="hover">
          {cta} <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
