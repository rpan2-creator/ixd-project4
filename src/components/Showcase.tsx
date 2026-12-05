"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { RotateCcw, Share2, Video, Wrench, X } from "lucide-react";
import { BuildConfig, paintName, heightDrop, encodeConfig } from "@/lib/build";
import { AERO_PRODUCTS, WHEELS } from "@/lib/catalog";
import type { MyCar } from "@/lib/store";
import { MyCarScene } from "@/components/MyCarScene";
import { Cloth, HeadBeams, HeadlightsOn, NeonTubes } from "@/components/three/Reveal";
import type { SceneHandle } from "@/components/three/CarScene";
import { Sparkles as Dust } from "@react-three/drei";
import { Wordmark } from "@/components/Shell";

/** Cinematic reveal of a finished build (dark studio, neon tubes, cloth pull). */
export function Showcase({ car, config, name, onClose, onStudio }: { car: MyCar; config: BuildConfig; name?: string; onClose: () => void; onStudio?: () => void }) {
  const progress = useRef(0);
  const lit = useRef<number[]>([0, 0, 0]);
  const scene = useRef<SceneHandle>(null);
  const [revealed, setRevealed] = useState(false);
  const [phase, setPhase] = useState<"wait" | "lights" | "dolly" | "pull" | "orbit" | "end">("wait");
  const [shown, setShown] = useState(0);
  const [recording, setRecording] = useState(false);
  const timers = useRef<number[]>([]);
  const anim = useRef<number | null>(null);
  const ready = useRef(false);
  const rec = useRef<MediaRecorder | null>(null);

  const clear = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = []; if (anim.current) cancelAnimationFrame(anim.current); anim.current = null; };
  const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const tween = (ms: number, fn: (k: number) => void) => {
    const t0 = performance.now();
    const step = (t: number) => { const k = Math.min(1, (t - t0) / ms); fn(k); if (k < 1) anim.current = requestAnimationFrame(step); };
    anim.current = requestAnimationFrame(step);
  };
  // the storyboard: lights on one by one → low dolly in → cloth pulled front-to-back → orbit with part callouts → end frame
  const run = () => {
    clear();
    progress.current = 0;
    lit.current = [0, 0, 0];
    setRevealed(false);
    setShown(0);
    setPhase("lights");
    scene.current?.jump("revealFar");
    [0, 380, 760].forEach((ms, i) => at(ms, () => tween(260, (k) => { lit.current[i] = k; })));
    at(1200, () => { setPhase("dolly"); scene.current?.cine("revealLow", 1.6); });
    at(2500, () => { setPhase("pull"); tween(2100, (k) => { progress.current = 1 - Math.pow(1 - k, 3); if (progress.current > 0.72) setRevealed(true); }); });
    at(4500, () => { setPhase("orbit"); scene.current?.cine("showcase", 1.6, -14); });
    lines.forEach((_, i) => at(4700 + i * 260, () => setShown(i + 1)));
    at(6200, () => setPhase("end"));
  };
  const onClothReady = () => { if (ready.current) return; ready.current = true; setTimeout(run, 400); };
  useEffect(() => () => clear(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  // record the whole sequence as a video to share
  const record = () => {
    const canvas = document.querySelector<HTMLCanvasElement>(".reveal-stage canvas");
    if (!canvas || !("MediaRecorder" in window)) return;
    const stream = canvas.captureStream(30);
    const type = MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4" : "video/webm";
    const r = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(chunks, { type }));
      a.download = `${car.year}-${car.make}-${car.model}-reveal.${type.includes("mp4") ? "mp4" : "webm"}`.replace(/\s+/g, "-");
      a.click();
      setRecording(false);
    };
    rec.current = r;
    setRecording(true);
    r.start();
    run();
    setTimeout(() => r.state === "recording" && r.stop(), 7600);
  };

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
      <div className="reveal-stage absolute inset-0">
        <MyCarScene sceneRef={scene} forCar={car} config={config} className="h-full w-full" initial="revealFar" mode="reveal" fov={32} scrollZoom={false} bare interactive={phase === "end"}>
          <Cloth progress={progress} onReady={onClothReady} />
          <NeonTubes lit={lit} />
          <HeadlightsOn />
          <HeadBeams on={phase !== "wait" && phase !== "lights"} />
          <Dust count={140} scale={[12, 4, 12]} position={[0, 1.6, 0]} size={2.2} speed={0.25} opacity={0.35} color="#dfe8ff" />
        </MyCarScene>
      </div>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_55%,transparent_40%,rgba(0,0,0,.7)_100%)]" />
      {/* header — reads like the hero of a launch page */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6 md:px-12 md:py-9">
        <div className="flex items-start gap-8">
          <Wordmark size={18} />
          <p className="hidden max-w-[190px] text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/55 md:block">{car.year} {car.make} {car.model}<br />built in the studio, yours to drive</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-6 text-[10px] uppercase tracking-[0.16em] text-white/70">
          
          
          <button onClick={onClose} className="rounded-full bg-white/10 p-2.5 backdrop-blur hover:bg-white/20" aria-label="Close"><X size={15} /></button>
        </div>
      </div>

      {/* while the sequence plays */}
      <AnimatePresence>
        {phase === "wait" && (
          <motion.div exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-[0.35em] text-white/50">Setting the stage…</motion.div>
        )}
      </AnimatePresence>
      {/* part callouts during the orbit — like a launch film */}
      <div className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-3 md:right-12 md:flex">
        {lines.slice(0, shown).map((l, i) => (
          <motion.div key={l} initial={{ opacity: 0, x: 30 }} animate={{ opacity: phase === "end" ? 0 : 1, x: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="flex items-center gap-3">
            <span className="text-right text-[13px] font-semibold tracking-wide">{l}</span>
            <span className="h-px w-14 bg-white/60" />
            <span className="text-[10px] tabular-nums text-accent">0{i + 1}</span>
          </motion.div>
        ))}
      </div>
      {phase !== "end" && phase !== "wait" && !recording && (
        <button onClick={() => { clear(); progress.current = 1; lit.current = [1, 1, 1]; setRevealed(true); setShown(lines.length); setPhase("end"); scene.current?.goto("showcase"); }} className="absolute bottom-8 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-white/45 hover:text-white">Skip</button>
      )}
      {recording && <div className="absolute left-6 top-24 flex items-center gap-2 text-[11px] text-white/80 md:left-12"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> Recording</div>}

      {/* after reveal */}
      <AnimatePresence>
        {phase === "end" && (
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
                <button onClick={record} disabled={recording} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-[13px] backdrop-blur hover:bg-white/20 disabled:opacity-40"><Video size={13} /> Save video</button>
                <button onClick={run} className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[13px] backdrop-blur hover:bg-white/20" aria-label="Replay"><RotateCcw size={13} /></button>
                {onStudio && <button onClick={onStudio} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-[13px] backdrop-blur hover:bg-white/20"><Wrench size={13} /> Keep building</button>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
