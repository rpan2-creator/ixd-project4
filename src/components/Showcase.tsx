"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { RotateCcw, Share2, Video, Wrench, X } from "lucide-react";
import { BuildConfig, paintName, heightDrop, encodeConfig } from "@/lib/build";
import { AERO_PRODUCTS, WHEELS } from "@/lib/catalog";
import type { MyCar } from "@/lib/store";
import { MyCarScene } from "@/components/MyCarScene";
import { Cloth, HeadBeams, HeadFlare, HeadlightsOn, NeonTubes, TaillightsOn } from "@/components/three/Reveal";
import type { SceneHandle } from "@/components/three/CarScene";
import { Sparkles as Dust } from "@react-three/drei";
import { Wordmark } from "@/components/Shell";

/** Cinematic reveal of a finished build (dark studio, neon tubes, cloth pull). */
export function Showcase({ car, config, name, onClose, onStudio }: { car: MyCar; config: BuildConfig; name?: string; onClose: () => void; onStudio?: () => void }) {
  const progress = useRef(0);
  const lit = useRef<number[]>([0, 0, 0]);
  const scene = useRef<SceneHandle>(null);
  const [revealed, setRevealed] = useState(false);
  const [phase, setPhase] = useState<"wait" | "hero" | "pull" | "flare" | "end">("wait");
  const flare = useRef(0);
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
  // Storyboard (Ford reference, ~13 s): launch-page hero with the covered car → tubes ignite → low on the nose
  // as the cloth starts to slide → follow it along the side → past the tail (lamps red) → high wide as it drops
  // to the floor → head-on with a headlight flare → end layout (name left, outlined year right, tagline).
  const run = () => {
    clear();
    progress.current = 0;
    flare.current = 0;
    lit.current = [0, 0, 0];
    setRevealed(false);
    setShown(0);
    setPhase("hero");
    scene.current?.jump("revealFar");
    [300, 650, 1000].forEach((ms, i) => at(ms, () => tween(260, (k) => { lit.current[i] = k; })));
    at(2600, () => { setPhase("pull"); scene.current?.cine("rvFront", 0.9); });
    at(3300, () => tween(6400, (k) => { const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; progress.current = e; if (e > 0.6) setRevealed(true); }));
    at(4000, () => scene.current?.cine("rvSide", 1.9));
    at(6100, () => scene.current?.cine("rvRear", 1.7));
    at(8000, () => scene.current?.cine("rvHigh", 1.5));
    at(9800, () => { setPhase("flare"); scene.current?.cine("rvFlare", 1.0); tween(900, (k) => { flare.current = k; }); });
    at(11300, () => { tween(700, (k) => { flare.current = 1 - k; }); scene.current?.cine("rvEnd", 1.4); });
    at(11900, () => setPhase("end"));
    lines.forEach((_, i) => at(12400 + i * 200, () => setShown(i + 1)));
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
    setTimeout(() => r.state === "recording" && r.stop(), 14500);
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
          <HeadBeams on={phase !== "wait"} />
          <TaillightsOn />
          <HeadFlare level={flare} />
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
      {/* launch-page hero over the covered car (reference opening) */}
      <AnimatePresence>
        {phase === "hero" && (
          <motion.div initial="h" animate="s" exit={{ opacity: 0, x: -40, transition: { duration: 0.5 } }} className="pointer-events-none absolute left-6 top-[26%] md:left-[7vw]">
            {[["Unveil", false], ["your", true], ["build", false]].map(([w, it], i) => (
              <div key={String(w)} className="overflow-hidden">
                <motion.div variants={{ h: { y: "110%" }, s: { y: 0, transition: { delay: 0.2 + i * 0.12, duration: 1, ease: [0.16, 1, 0.3, 1] } } }} className={`leading-[0.95] ${it ? "font-serif text-[clamp(30px,4.2vw,64px)] italic text-white/80" : "font-display text-[clamp(36px,5.2vw,82px)] uppercase"}`}>{w as string}</motion.div>
              </div>
            ))}
            <motion.p variants={{ h: { opacity: 0 }, s: { opacity: 1, transition: { delay: 0.8 } } }} className="mt-5 max-w-[260px] text-[11px] uppercase leading-relaxed tracking-[0.14em] text-white/55">{car.year} {car.make} {car.model} · {lines.length} changes · built in the OFFSET studio</motion.p>
          </motion.div>
        )}
      </AnimatePresence>
      {phase !== "end" && phase !== "wait" && !recording && (
        <button onClick={() => { clear(); progress.current = 1; flare.current = 0; lit.current = [1, 1, 1]; setRevealed(true); setShown(lines.length); setPhase("end"); scene.current?.goto("rvEnd"); }} className="absolute bottom-8 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-white/45 hover:text-white">Skip</button>
      )}
      {recording && <div className="absolute left-6 top-24 flex items-center gap-2 text-[11px] text-white/80 md:left-12"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> Recording</div>}

      {/* end frame (reference: MUSTANG / FASTBACK left, outlined 1968 right, tagline bottom-right) */}
      <AnimatePresence>
        {phase === "end" && (
          <motion.div initial="h" animate="s" className="pointer-events-none absolute inset-0">
            <div className="absolute left-6 top-[24%] md:left-[7vw]">
              <div className="overflow-hidden"><motion.div variants={{ h: { y: "110%" }, s: { y: 0, transition: { delay: 0.1, duration: 0.9, ease: [0.16, 1, 0.3, 1] } } }} className="text-[clamp(18px,2.2vw,34px)] font-light uppercase tracking-[0.04em] text-white/90">{car.make}</motion.div></div>
              <div className="overflow-hidden"><motion.div variants={{ h: { y: "110%" }, s: { y: 0, transition: { delay: 0.22, duration: 1, ease: [0.16, 1, 0.3, 1] } } }} className="font-display text-[clamp(40px,6vw,96px)] uppercase leading-[0.9]">{car.model}</motion.div></div>
              <motion.div variants={{ h: { opacity: 0 }, s: { opacity: 1, transition: { delay: 0.6 } } }} className="mt-3 text-[10px] uppercase tracking-[0.3em] text-accent">{title}</motion.div>
            </div>
            <motion.div variants={{ h: { opacity: 0, x: 60 }, s: { opacity: 1, x: 0, transition: { delay: 0.3, duration: 1.2, ease: [0.16, 1, 0.3, 1] } } }} className="absolute right-4 top-[22%] select-none font-display text-[clamp(90px,15vw,240px)] leading-none text-transparent md:right-[5vw]" style={{ WebkitTextStroke: "1px rgba(255,255,255,.35)" }}>{car.year}</motion.div>
            <motion.div variants={{ h: { opacity: 0, y: 20 }, s: { opacity: 1, y: 0, transition: { delay: 0.7, duration: 0.8 } } }} className="absolute bottom-[22%] right-6 text-right md:right-[7vw]">
              <div className="text-[clamp(18px,2vw,30px)] uppercase leading-[1.05]">Built, <span className="font-serif italic">not</span></div>
              <div className="text-[clamp(18px,2vw,30px)] uppercase leading-[1.05]">bought</div>
              <div className="mt-3 space-y-1 text-[11px] text-white/60">{lines.slice(0, shown || lines.length).map((l) => <div key={l}>{l}</div>)}</div>
            </motion.div>
            <motion.div variants={{ h: { opacity: 0, y: 16 }, s: { opacity: 1, y: 0, transition: { delay: 1.0 } } }} className="pointer-events-auto absolute inset-x-0 bottom-6 flex flex-wrap justify-center gap-2 px-4 md:bottom-10">
              <button onClick={share} className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black hover:bg-accent"><Share2 size={13} /> Share this build</button>
              <button onClick={record} disabled={recording} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-[13px] backdrop-blur hover:bg-white/20 disabled:opacity-40"><Video size={13} /> Save video</button>
              <button onClick={run} className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[13px] backdrop-blur hover:bg-white/20" aria-label="Replay"><RotateCcw size={13} /></button>
              {onStudio && <button onClick={onStudio} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-[13px] backdrop-blur hover:bg-white/20"><Wrench size={13} /> Keep building</button>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
