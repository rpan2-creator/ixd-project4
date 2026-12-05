"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Share2, Wrench, X } from "lucide-react";
import { BuildConfig, paintName, heightDrop, encodeConfig } from "@/lib/build";
import { AERO_PRODUCTS, WHEELS } from "@/lib/catalog";
import type { MyCar } from "@/lib/store";
import { MyCarScene } from "@/components/MyCarScene";
import { Cloth, HeadlightsOn, NeonTubes } from "@/components/three/Reveal";
import { Sparkles as Dust } from "@react-three/drei";
import { Logo } from "@/components/Shell";

/** Cinematic reveal of a finished build (dark studio, neon tubes, cloth pull). */
export function Showcase({ car, config, name, onClose, onStudio }: { car: MyCar; config: BuildConfig; name?: string; onClose: () => void; onStudio?: () => void }) {
  const progress = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const anim = useRef<number | null>(null);

  const play = () => {
    if (anim.current) return;
    const from = progress.current;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 4200);
      progress.current = from + (1 - from) * (1 - Math.pow(1 - k, 3));
      if (progress.current > 0.7) setRevealed(true);
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  };
  useEffect(() => () => { if (anim.current) cancelAnimationFrame(anim.current); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const wheel = config.wheel ? WHEELS.find((w) => w.id === config.wheel!.id) : null;
  const aero = Object.values(config.aero.picks ?? {}).map((id) => AERO_PRODUCTS.find((p) => p.id === id)).filter(Boolean);
  const drop = heightDrop(config);
  const lines = [
    config.paint.color !== "stock" ? paintName(config) : car.color?.name ?? "Factory colour",
    wheel ? `${wheel.brand} ${wheel.model} ${config.wheel!.dia}"` : "Factory wheels",
    aero.length ? aero.map((a) => `${a!.brand} ${a!.name}`).slice(0, 2).join(" · ") : null,
    drop > 0 ? `Lowered ${Math.round(drop * 39.37 * 10) / 10}"` : null,
  ].filter(Boolean) as string[];
  const title = name ?? (wheel ? `${wheel.brand} ${wheel.model}` : "Factory spec");

  const share = async () => {
    const url = `${location.origin}/share?c=${encodeConfig(config)}&car=${encodeURIComponent([car.year, car.make, car.model, car.trim].join("|"))}`;
    try {
      if (navigator.share) await navigator.share({ title: `${car.year} ${car.make} ${car.model} — ${title}`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="fixed inset-0 z-[120] bg-black text-white">
      <div
        className="absolute inset-0"
        onPointerDown={(e) => { if (progress.current < 0.05) { start.current = e.clientY; setDragging(true); } }}
        onPointerMove={(e) => { if (start.current !== null) progress.current = Math.max(0, Math.min(0.6, (start.current - e.clientY) / 600)); }}
        onPointerUp={() => { if (start.current !== null) { start.current = null; setDragging(false); play(); } }}
      >
        <MyCarScene forCar={car} config={config} className="h-full w-full" initial="showcase" mode="reveal" fov={34} scrollZoom={false} bare interactive={revealed}>
          <Cloth progress={progress} />
          <NeonTubes />
          <HeadlightsOn />
          <Dust count={140} scale={[12, 4, 12]} position={[0, 1.6, 0]} size={2.2} speed={0.25} opacity={0.35} color="#dfe8ff" />
        </MyCarScene>
      </div>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_55%,transparent_40%,rgba(0,0,0,.7)_100%)]" />
      {/* header — reads like the hero of a launch page */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6 md:px-12 md:py-9">
        <div className="flex items-start gap-8">
          <div className="flex items-center gap-2"><Logo size={20} /><span className="font-display text-xs tracking-[0.3em]">OFFSET</span></div>
          <p className="hidden max-w-[190px] text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/55 md:block">{car.year} {car.make} {car.model}<br />built in the studio, yours to drive</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-6 text-[10px] uppercase tracking-[0.16em] text-white/70">
          {revealed && <button onClick={share} className="hidden items-center gap-1.5 hover:text-white md:flex"><Share2 size={12} /> Share</button>}
          {revealed && onStudio && <button onClick={onStudio} className="hidden items-center gap-1.5 hover:text-white md:flex"><Wrench size={12} /> Keep building</button>}
          <button onClick={onClose} className="rounded-full bg-white/10 p-2.5 backdrop-blur hover:bg-white/20" aria-label="Close"><X size={15} /></button>
        </div>
      </div>

      {/* before reveal */}
      <AnimatePresence>
        {!revealed && (
          <motion.div exit={{ opacity: 0, y: -20 }} className="pointer-events-none absolute inset-x-0 bottom-12 flex flex-col items-center text-center">
            <motion.button onClick={play} className="pointer-events-auto flex flex-col items-center gap-3" animate={{ y: dragging ? 0 : [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 backdrop-blur"><ArrowUp size={18} /></span>
              <span className="text-[10px] uppercase tracking-[0.35em] text-white/70">Pull the cover — drag up or tap</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* after reveal */}
      <AnimatePresence>
        {revealed && (
          <motion.div initial="h" animate="s" className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-6 p-6 md:p-12">
            <div>
              <motion.div variants={{ h: { opacity: 0 }, s: { opacity: 1, transition: { delay: 0.5 } } }} className="mb-2 text-[10px] uppercase tracking-[0.3em] text-accent">{title}</motion.div>
              {[car.make, car.model].map((w, i) => (
                <div key={w} className="overflow-hidden">
                  <motion.div variants={{ h: { y: "110%" }, s: { y: 0, transition: { delay: 0.2 + i * 0.12, duration: 1, ease: [0.16, 1, 0.3, 1] } } }} className="font-display text-[clamp(40px,6.2vw,104px)] leading-[0.9]">{w}</motion.div>
                </div>
              ))}
            </div>
            <motion.div variants={{ h: { opacity: 0, y: 20 }, s: { opacity: 1, y: 0, transition: { delay: 0.9, duration: 0.8 } } }} className="max-w-sm">
              <div className="space-y-1.5 border-l border-white/20 pl-4">
                {lines.map((l, i) => (
                  <div key={l} className="flex items-baseline gap-3 text-[13px] text-white/85"><span className="text-[10px] tabular-nums text-white/40">0{i + 1}</span> {l}</div>
                ))}
              </div>
              <div className="pointer-events-auto mt-5 flex gap-2">
                <button onClick={share} className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black hover:bg-accent"><Share2 size={13} /> Share this build</button>
                {onStudio && <button onClick={onStudio} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-[13px] backdrop-blur hover:bg-white/20"><Wrench size={13} /> Keep building</button>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
