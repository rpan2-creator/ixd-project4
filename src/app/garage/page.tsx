"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Showcase } from "@/components/Showcase";
import { MyCarScene } from "@/components/MyCarScene";
import type { MyCar, SavedPlan } from "@/lib/store";
import { STOCK } from "@/lib/build";
import { ArrowRight, Camera, Database, Eye, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { CarConfigurator } from "@/components/CarConfigurator";
import { useHydrated } from "@/components/ui";

export default function Garage() {
  return <Suspense fallback={<div className="h-screen bg-[#060608]" />}><GarageInner /></Suspense>;
}

function GarageInner() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const garage = useStore((s) => s.garage);
  const setCar = useStore((s) => s.setCar);
  const router = useRouter();
  const sp = useSearchParams();
  const mode = sp.get("new") ? "new" : sp.get("edit") ? "edit" : "list";
  if (!h) return <div className="h-screen bg-[#060608]" />;
  if (mode === "list" && garage.length) return <GarageList />;
  return (
    <>
      <CarConfigurator key={mode} startNew={mode === "new" || !garage.length} onSaved={() => router.push("/garage")} />
      {car && (
        <section className="mx-auto grid max-w-[1500px] gap-6 px-5 py-20 md:px-10 lg:grid-cols-3">
          <div className="rounded-3xl border border-line p-6">
            <div className="hud-label">Already modified?</div>
            <p className="mt-2 text-xs text-muted">Tell us what&rsquo;s already on your {car.model} so we flag conflicts (e.g. new coilovers when you already have springs).</p>
            <div className="mt-4"><ModsEditor /></div>
          </div>
          <div className="rounded-3xl border border-line p-6">
            <div className="hud-label">Your photo</div>
            <p className="mt-2 text-xs text-muted">Optional. Used to preview wheels on your real car. Stays on this device.</p>
            <div className="mt-4"><PhotoBox /></div>
          </div>
          <div className="rounded-3xl border border-line p-6">
            <div className="hud-label flex items-center gap-1.5"><MapPin size={11} /> Where are you?</div>
            <p className="mt-2 text-xs text-muted">For shops near you and local rules (tint, exhaust).</p>
            <input defaultValue={car.location} onBlur={(e) => setCar({ ...car, location: e.target.value })} className="mt-4 w-full rounded-2xl bg-white/5 px-4 py-3 text-sm outline-none" placeholder="City, State" />
            <div className="mt-6 flex items-center gap-2 text-[11px] text-muted">
              <Database size={11} /> {car.specSource === "curated" ? "Curated fitment specs" : car.specSource === "api" ? "Fitment via API" : car.specSource === "web" ? "Fitment found on the web — verify" : "No fitment data yet"}
            </div>
            <Link href="/inspiration" className="mt-6 inline-flex items-center gap-2 text-sm text-accent">See {car.model} builds <ArrowRight size={13} /></Link>
          </div>
        </section>
      )}
    </>
  );
}

const SUGGEST = ["Lowering springs", "Coilovers", "Aftermarket wheels", "Cat-back exhaust", "Intake", "Tune", "Wrap", "Window tint", "PPF", "Big brake kit"];

function ModsEditor() {
  const car = useStore((s) => s.car)!;
  const setCar = useStore((s) => s.setCar);
  const [v, setV] = useState("");
  const add = (m: string) => m.trim() && !car.mods.includes(m.trim()) && setCar({ ...car, mods: [...car.mods, m.trim()] });
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-black/40 p-2">
        {car.mods.map((m) => (
          <motion.span layout initial={{ scale: 0.6 }} animate={{ scale: 1 }} key={m} className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs">
            {m}
            <button onClick={() => setCar({ ...car, mods: car.mods.filter((x) => x !== m) })} aria-label={`Remove ${m}`}>
              <X size={10} />
            </button>
          </motion.span>
        ))}
        <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(v); setV(""); } }} placeholder={car.mods.length ? "" : "None — type and press Enter"} className="min-w-[120px] flex-1 bg-transparent px-1 text-xs outline-none" />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {SUGGEST.filter((m) => !car.mods.includes(m)).slice(0, 6).map((m) => (
          <button key={m} onClick={() => add(m)} className="flex items-center gap-0.5 rounded-full border border-line px-2 py-0.5 text-[10px] text-muted hover:text-ink">
            <Plus size={9} /> {m}
          </button>
        ))}
      </div>
    </div>
  );
}

function PhotoBox() {
  const car = useStore((s) => s.car)!;
  const setCar = useStore((s) => s.setCar);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line p-3">
      {car.photo ? (
        <div className="relative">
          <img src={car.photo} alt="My car" className="h-16 w-24 rounded-lg object-cover" />
          <button onClick={() => setCar({ ...car, photo: undefined })} className="absolute -right-2 -top-2 rounded-full bg-bad p-1" aria-label="Delete photo">
            <Trash2 size={10} />
          </button>
        </div>
      ) : (
        <Camera size={20} className="text-muted" />
      )}
      <div className="flex-1 text-[11px] text-muted">
        <div className="text-xs text-ink">Photo of your car (optional)</div>
        Used only for the photo preview. Stays on this device; delete anytime.
      </div>
      <label className="cursor-pointer rounded-full px-3 py-1.5 text-xs hairline">
        {car.photo ? "Replace" : "Upload"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              const im = new Image();
              im.onload = () => {
                const cv = document.createElement("canvas");
                const k = Math.min(1, 1600 / im.width);
                cv.width = im.width * k;
                cv.height = im.height * k;
                cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height);
                setCar({ ...car, photo: cv.toDataURL("image/jpeg", 0.85) });
              };
              im.src = r.result as string;
            };
            r.readAsDataURL(f);
          }}
        />
      </label>
    </div>
  );
}


/** My garage: every car the user built, and under each car its saved builds (open one → the reveal). */
let thumbQueue: Promise<void> = Promise.resolve();
/** A still of each car. Cars never opened in the Studio get one rendered here, one at a time. */
function Thumb({ car, hex }: { car: MyCar; hex: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [render, setRender] = useState(false);
  const [live, setLive] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let had: string | null = null;
    try { had = car.id ? localStorage.getItem(`offset-thumb3-${car.id}`) : null; } catch {}
    if (had) { setSrc(had); return; }
    let done = false;
    const inView = () => new Promise<void>((ok) => {
      const el = box.current;
      if (!el) return ok();
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); ok(); } }, { threshold: 0.2 });
      io.observe(el);
    });
    // wait for this card to scroll into view, then take the (single) render slot
    const shoot = (attempt: number): Promise<void> => new Promise<void>((res) => {
      if (done) return res();
      setRender(true);
      let tries = 0;
      const t = setInterval(() => {
        tries++;
        const c = box.current?.querySelector("canvas") as HTMLCanvasElement | null;
        const loading = box.current?.querySelector("[data-car-loading]");
        if (c && c.width && !loading && tries > 3) {
          clearInterval(t);
          setTimeout(() => {
            let ok = false;
            try {
              const o = document.createElement("canvas"); o.width = 720; o.height = Math.round((720 * c.height) / c.width);
              o.getContext("2d")?.drawImage(c, 0, 0, o.width, o.height);
              const x = o.getContext("2d")!;
              const px = x.getImageData(o.width * 0.3, o.height * 0.4, o.width * 0.4, o.height * 0.3).data;
              let lum = 0; for (let i = 0; i < px.length; i += 16) lum += px[i] + px[i + 1] + px[i + 2];
              if (lum / (px.length / 16) > 18) { const url = o.toDataURL("image/webp", 0.82); try { localStorage.setItem(`offset-thumb3-${car.id}`, url); } catch {} setSrc(url); ok = true; }
            } catch {}
            if (ok || attempt >= 2) { if (!ok) setLive(true); else setRender(false); res(); }
            else setTimeout(() => shoot(attempt + 1).then(res), 1500);
          }, 2200);
        } else if (tries > 120) { clearInterval(t); setLive(true); res(); } // keep the live view rather than a silhouette
      }, 500);
    });
    inView().then(() => { thumbQueue = thumbQueue.then(() => shoot(1)); });
    return () => { done = true; };
  }, [car.id]);
  if (src) return <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />;
  return (
    <div ref={box} className="absolute inset-0">
      {render || live ? <MyCarScene forCar={car} config={STOCK} className="absolute inset-0" mode="garage" initial="gt" interactive={false} scrollZoom={false} smallLoader /> : <div className="flex h-full items-center justify-center"><CarProfile hex={hex} /></div>}
    </div>
  );
}

function GarageList() {
  const garage = useStore((s) => s.garage);
  const active = useStore((s) => s.car);
  const saved = useStore((s) => s.saved);
  const switchCar = useStore((s) => s.switchCar);
  const openSaved = useStore((s) => s.openSaved);
  const removeCar = useStore((s) => s.removeCar);
  const cfg = useStore((s) => s.config);
  const router = useRouter();
  const [reveal, setReveal] = useState<{ car: MyCar; plan: SavedPlan } | null>(null);
  const buildsOf = (c: MyCar) => saved.filter((p) => p.car && (p.car.id === c.id || (p.car.make === c.make && p.car.model === c.model && p.car.year === c.year)));
  return (
    <div className="min-h-screen bg-[#060608] pb-24">
      {active && (
        <section className="relative h-[78svh] min-h-[520px] overflow-hidden">
          <MyCarScene forCar={active} config={cfg ?? STOCK} mode="hero" initial="gt" focalX={-0.32} autoRotate fov={30} scrollZoom={false} smallLoader className="absolute inset-0" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#060608] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#060608]/80 to-transparent" />
          <div className="absolute inset-x-0 bottom-10 mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-6 px-5 md:px-10">
            <div>
              <div className="hud-label">In the bay · {active.year}</div>
              <div className="font-display mt-2 text-[clamp(36px,4.6vw,72px)] leading-[0.92]">{active.make}<br /><span className="text-accent">{active.model}</span></div>
              <div className="mt-2 text-[13px] text-white/60">{[active.trim, active.gen, active.color?.name].filter(Boolean).join(" · ")}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setReveal({ car: active, plan: buildsOf(active)[0] ?? ({ id: "current", name: "Current build", config: cfg ?? STOCK } as unknown as SavedPlan) })} className="rounded-full border border-white/25 px-5 py-3 text-[13px] backdrop-blur hover:border-white/60">Play reveal</button>
              <button onClick={() => router.push("/preview?tab=configure")} className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[13px] font-semibold text-black hover:bg-accent">Modify in Studio <ArrowRight size={13} /></button>
            </div>
          </div>
        </section>
      )}
      <div className={`mx-auto max-w-[1400px] px-5 md:px-10 ${active ? "pt-10" : "pt-28"}`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="hud-label">My garage</div>
            <h1 className="font-display mt-2 text-[clamp(40px,6vw,88px)] leading-[0.95]">{garage.length} car{garage.length > 1 ? "s" : ""}, {saved.length} build{saved.length === 1 ? "" : "s"}</h1>
          </div>
          <Link href="/garage?new=1" className="flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-black"><Plus size={15} /> Add a car</Link>
        </div>
        <div className="mt-10 space-y-6">
          {garage.map((c, i) => {
            const builds = buildsOf(c);
            const isActive = active?.id === c.id;
            return (
              <motion.div key={c.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className={`overflow-hidden rounded-[28px] border ${isActive ? "border-accent/50" : "border-line"} bg-[radial-gradient(ellipse_at_30%_0%,#1a1b20,#0b0b0e_70%)]`}>
                <div className="grid gap-0 md:grid-cols-[1.25fr_1fr]">
                  <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden p-6">
                    <div className="absolute inset-x-10 bottom-10 h-10 rounded-[50%] bg-black/60 blur-xl" />
                    <Thumb car={c} hex={c.color?.hex ?? "#666"} />
                    <span className="absolute left-5 top-5 text-[11px] uppercase tracking-[0.25em] text-white/40">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="flex flex-col p-6 md:border-l md:border-line">
                    <div className="text-[11px] uppercase tracking-[0.2em] text-white/50">{c.make}</div>
                    <div className="font-display mt-1 text-3xl">{c.model} <span className="text-white/40">{c.trim}</span></div>
                    <div className="mt-1 text-[12.5px] text-white/60">{[c.year, c.gen, c.color?.name].filter(Boolean).join(" · ")}</div>
                    {c.trimSpec?.hp ? <div className="mt-4 grid grid-cols-3 gap-3 text-center">{[[c.trimSpec.hp, "hp"], [c.trimSpec.drive ?? "—", "drive"], [c.trimSpec.zero60_s ? `${c.trimSpec.zero60_s}s` : "—", "0–60"]].map(([v, l]) => <div key={String(l)} className="rounded-xl bg-white/[0.04] py-2"><div className="text-lg font-semibold">{v}</div><div className="text-[10px] text-white/45">{l}</div></div>)}</div> : null}
                    <div className="mt-5 hud-label">Builds of this car</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {builds.length ? builds.map((b) => (
                        <div key={b.id} className="flex items-center gap-1 rounded-full border border-line bg-white/[0.03] py-1 pl-3 pr-1 text-[12px]">
                          {b.name}
                          <button onClick={() => setReveal({ car: c, plan: b })} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-accent">Reveal</button>
                          <button onClick={() => { openSaved(b.id); router.push("/preview?tab=configure"); }} className="rounded-full px-2.5 py-1 text-[11px] text-white/70 hover:bg-white/10">Edit</button>
                        </div>
                      )) : <span className="text-[12px] text-white/45">No saved builds yet.</span>}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2 pt-6">
                      <button onClick={() => { if (!isActive) switchCar(c.id!); router.push("/preview?tab=configure"); }} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black hover:bg-accent">Modify in Studio <ArrowRight size={13} /></button>
                      <button onClick={() => { if (!isActive) switchCar(c.id!); router.push(`/garage?edit=${c.id}`); }} className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] hover:border-line2"><Pencil size={13} /> Edit spec</button>
                      <Link href="/inspiration" onClick={() => { if (!isActive) switchCar(c.id!); }} className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[13px] hover:border-line2"><Eye size={13} /> Builds of this car</Link>
                      <button onClick={() => confirm(`Remove ${c.year} ${c.make} ${c.model}?`) && removeCar(c.id!)} className="ml-auto rounded-full p-2 text-white/40 hover:text-white" aria-label="Remove car"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
      <AnimatePresence>{reveal && <Showcase car={reveal.car} config={reveal.plan.config ?? STOCK} name={reveal.plan.name} onClose={() => setReveal(null)} onStudio={() => { openSaved(reveal.plan.id); router.push("/preview?tab=configure"); }} />}</AnimatePresence>
    </div>
  );
}

/** Side profile drawn in the car's own colour (light, instant — the 3D car lives in the Studio). */
function CarProfile({ hex }: { hex: string }) {
  return (
    <svg viewBox="0 0 420 140" className="relative w-full max-w-[520px]" aria-hidden>
      <defs>
        <linearGradient id={`b${hex.slice(1)}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".35" stopColor={hex} /><stop offset="1" stopColor="#000" stopOpacity=".55" /></linearGradient>
      </defs>
      <path d="M18 96 C 34 92 46 86 66 82 L 120 72 C 150 50 182 38 228 36 C 276 34 312 46 344 66 L 384 72 C 402 75 412 84 412 96 L 410 104 L 18 106 Z" fill={`url(#b${hex.slice(1)})`} stroke="#ffffff22" />
      <path d="M140 70 C 164 52 190 44 226 43 C 262 42 290 52 312 66 Z" fill="#0b0c10" opacity=".85" />
      {[98, 340].map((x) => <g key={x}><circle cx={x} cy={104} r={26} fill="#0c0c0f" /><circle cx={x} cy={104} r={17} fill="none" stroke="#9a9ca2" strokeWidth="5" strokeDasharray="6 4" /></g>)}
    </svg>
  );
}
