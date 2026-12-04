"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Share2, Wrench, X } from "lucide-react";
import { BuildConfig, paintName, heightDrop, encodeConfig } from "@/lib/build";
import { AERO_PRODUCTS, WHEELS } from "@/lib/catalog";
import type { MyCar } from "@/lib/store";
import { MyCarScene } from "@/components/MyCarScene";
import { Cloth, NeonTubes } from "@/components/three/Reveal";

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
      const k = Math.min(1, (t - t0) / 2600);
      progress.current = from + (1 - from) * (1 - Math.pow(1 - k, 3));
      if (progress.current > 0.62) setRevealed(true);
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
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="fixed inset-0 z-[120] bg-black">
      <div
        className="absolute inset-0"
        onPointerDown={(e) => { if (progress.current < 0.05) { start.current = e.clientY; setDragging(true); } }}
        onPointerMove={(e) => { if (start.current !== null) progress.current = Math.max(0, Math.min(0.6, (start.current - e.clientY) / 600)); }}
        onPointerUp={() => { if (start.current !== null) { start.current = null; setDragging(false); play(); } }}
      >
        <MyCarScene forCar={car} config={config} className="h-full w-full" initial="showcase" mode="night" autoRotate={revealed} scrollZoom={false} bare interactive={revealed}>
          <Cloth progress={progress} />
          <NeonTubes />
        </MyCarScene>
      </div>

      {/* header */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6 md:p-10">
        <div className="text-[11px] uppercase tracking-[0.3em] text-white/60">{car.make} · Build reveal</div>
        <button onClick={onClose} className="pointer-events-auto rounded-full bg-white/10 p-2.5 backdrop-blur hover:bg-white/20" aria-label="Close"><X size={16} /></button>
      </div>

      {/* before reveal */}
      <AnimatePresence>
        {!revealed && (
          <motion.div exit={{ opacity: 0, y: -20 }} className="pointer-events-none absolute inset-x-0 bottom-16 flex flex-col items-center text-center">
            <motion.button onClick={play} className="pointer-events-auto flex flex-col items-center gap-3" animate={{ y: dragging ? 0 : [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 backdrop-blur"><ArrowUp size={18} /></span>
              <span className="text-[11px] uppercase tracking-[0.35em] text-white/70">Drag up or tap to reveal</span>
            </motion.button>
            <div className="font-display mt-8 text-[clamp(32px,5vw,72px)] text-white/90">Your {car.model}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* after reveal */}
      <AnimatePresence>
        {revealed && (
          <motion.div initial="h" animate="s" className="pointer-events-none absolute inset-0">
            <motion.div variants={{ h: { opacity: 0 }, s: { opacity: 0.12, transition: { duration: 1.6, delay: 0.3 } } }} className="font-display absolute right-[4vw] top-[18vh] text-[clamp(120px,22vw,360px)] leading-none text-transparent" style={{ WebkitTextStroke: "1.5px rgba(255,255,255,0.9)" }}>
              {car.year}
            </motion.div>
            <div className="absolute left-6 top-[20vh] md:left-12">
              {[car.make, car.model].map((w, i) => (
                <div key={w} className="overflow-hidden">
                  <motion.div variants={{ h: { y: "110%" }, s: { y: 0, transition: { delay: 0.2 + i * 0.12, duration: 1, ease: [0.16, 1, 0.3, 1] } } }} className={`font-display text-[clamp(48px,8.5vw,150px)] leading-[0.9] ${i === 1 ? "text-accent" : ""}`}>
                    {w}
                  </motion.div>
                </div>
              ))}
              <motion.div variants={{ h: { opacity: 0, y: 10 }, s: { opacity: 1, y: 0, transition: { delay: 0.7 } } }} className="mt-4 text-sm uppercase tracking-[0.3em] text-white/70">{title}</motion.div>
            </div>
            <motion.div variants={{ h: { opacity: 0, y: 20 }, s: { opacity: 1, y: 0, transition: { delay: 1, duration: 0.8 } } }} className="absolute bottom-10 left-6 right-6 flex flex-wrap items-end justify-between gap-6 md:left-12 md:right-12">
              <div className="max-w-md space-y-1.5">
                {lines.map((l, i) => (
                  <div key={l} className="flex items-baseline gap-3 text-sm text-white/80">
                    <span className="text-[10px] tabular-nums text-white/40">0{i + 1}</span> {l}
                  </div>
                ))}
              </div>
              <div className="pointer-events-auto flex gap-2">
                <button onClick={share} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm backdrop-blur hover:bg-white/20"><Share2 size={14} /> Share</button>
                {onStudio && <button onClick={onStudio} className="flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-black"><Wrench size={14} /> Keep building</button>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
