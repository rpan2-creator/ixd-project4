"use client";
import { PerformanceMonitor, CameraControls, ContactShadows, Environment, Html, Lightformer, MeshReflectorMaterial, useProgress, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { BuildConfig } from "@/lib/build";
import type { Category } from "@/lib/catalog";
import { CarModel } from "./CarModel";
import { AnyCar } from "./AnyCar";
import type { CarAnalysis } from "./analyze";
import type { ModelAnalysis } from "@/lib/models";
import { Component, type ReactNode } from "react";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/** Studio HDRI (Poly Haven, CC0, via @pmndrs/assets) — loaded once, only when a scene needs it. */
let hdriP: Promise<string> | null = null;
function useStudioHdri(on: boolean) {
  const [u, setU] = useState<string | undefined>();
  useEffect(() => {
    if (!on) return;
    hdriP ??= import("@pmndrs/assets/hdri/studio.exr").then((m) => m.default as string);
    hdriP.then(setU).catch(() => {});
  }, [on]);
  return on ? u : undefined;
}

export type SceneCar = { url: string; hints?: ModelAnalysis; tire?: string; baseColor?: string; baseFinish?: "gloss" | "metallic" | "matte"; onReady?: (a: CarAnalysis) => void; onError?: (e: Error) => void };

class CarBoundary extends Component<{ fallback: ReactNode; onError?: (e: Error) => void; children: ReactNode; k: string }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch(e: Error) { this.props.onError?.(e); }
  componentDidUpdate(prev: { k: string }) { if (prev.k !== this.props.k && this.state.err) this.setState({ err: false }); }
  render() { return this.state.err ? this.props.fallback : this.props.children; }
}

import { CAMS, type CamPreset, type SceneMode } from "./cams";
export { CAMS };
export type { CamPreset, SceneMode };

const SCENES: Record<SceneMode, { bg: string; floor: string; mix: number; strips: string; ambient: number }> = {
  studio: { bg: "#060608", floor: "#0a0a0c", mix: 3.5, strips: "#ffffff", ambient: 0.15 },
  showroom: { bg: "#c9cacd", floor: "#b8b9bc", mix: 1.4, strips: "#ffffff", ambient: 0.6 },
  night: { bg: "#05060c", floor: "#07080d", mix: 5, strips: "#ff6a2a", ambient: 0.08 },
  paper: { bg: "#dedde5", floor: "#dedde5", mix: 0, strips: "#ffffff", ambient: 0.3 },
  garage: { bg: "#0b0b0d", floor: "#101012", mix: 6, strips: "#ffffff", ambient: 0.12 },
  reveal: { bg: "#050506", floor: "#0a0a0b", mix: 9, strips: "#ffffff", ambient: 0.04 },
  // home hero: dark photo studio — real HDRI reflections, overhead softbox strips, polished floor
  hero: { bg: "#0c0c0e", floor: "#0d0d0f", mix: 5, strips: "#ffffff", ambient: 0.1 },
};

export type SceneHandle = { goto: (p: CamPreset) => void; rotate: (deg: number) => void; cine: (p: CamPreset, seconds: number, rotateDeg?: number) => void; jump: (p: CamPreset) => void; blend: (a: CamPreset, b: CamPreset, t: number) => void };

type Props = {
  config: BuildConfig;
  mode?: SceneMode;
  autoRotate?: boolean;
  hotspots?: boolean;
  onHotspot?: (c: Category) => void;
  interactive?: boolean;
  className?: string;
  initial?: CamPreset;
  focalX?: number;
  car?: SceneCar | null; // the user's own model; falls back to the reference body
  scrollZoom?: boolean; // false on pages that scroll, so the wheel scrolls the page
  noDemo?: boolean; // never show the reference body (e.g. while the user's own model loads)
  children?: React.ReactNode; // extra 3D content (e.g. the reveal cloth)
  fov?: number;
  fx?: boolean; // post-processing (ambient occlusion, bloom, AA, filmic tone)
  bare?: boolean; // hide strips/backdrop (showcase stage brings its own lights)
};

export const CarScene = forwardRef<SceneHandle, Props>(function CarScene({ config, mode = "studio", autoRotate = false, hotspots = false, onHotspot, interactive = true, className = "", initial = "hero", focalX = 0, car = null, scrollZoom = true, noDemo = false, children, bare = false, fov = 30, fx = true }, ref) {
  const s = SCENES[mode];
  const light = mode === "showroom" || mode === "paper";
  const cc = useRef<CameraControls>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [dpr, setDpr] = useState(1.5);
  const [fxOk, setFxOk] = useState(true);
  // portrait phones look up into the overhead strips; they read as stray white lines there
  const [narrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 700);
  // stop rendering when the canvas is off-screen or the tab is hidden — the biggest win for pages with several scenes
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let onScreen = true;
    const upd = () => setVisible(onScreen && !document.hidden);
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; upd(); }, { rootMargin: "120px" });
    io.observe(el);
    document.addEventListener("visibilitychange", upd);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", upd); };
  }, []);
  const hdri = useStudioHdri(mode === "hero" || mode === "garage" || mode === "showroom" || mode === "studio" || mode === "paper");
  const shadowKey = useMemo(() => JSON.stringify([config?.height, config?.wheel, config?.aero, car?.url]) + (autoRotate ? "|spin" : ""), [config?.height, config?.wheel, config?.aero, car?.url, autoRotate]);
  // close-ups aimed from the measured car (wheel position differs per model), the rest from the presets
  const sceneObj = useRef<THREE.Scene | null>(null);
  const adapt = (p: CamPreset): { pos: [number, number, number]; target: [number, number, number] } => {
    const base = CAMS[p];
    if (p !== "wheel" && p !== "exhaust") return base;
    let car: THREE.Object3D | null = null;
    sceneObj.current?.traverse((o) => { if (!car && o.userData?.isCar) car = o; });
    if (!car) return base;
    const box = new THREE.Box3().setFromObject(car as THREE.Object3D);
    if (box.isEmpty()) return base;
    const len = box.max.z - box.min.z, wid = box.max.x - box.min.x, hgt = box.max.y - box.min.y;
    if (p === "wheel") {
      const wx = box.min.x + wid * 0.06, wz = box.min.z + len * 0.19, wy = Math.max(0.3, hgt * 0.27);
      return { pos: [wx - 2.7, wy + 0.4, wz - 1.6], target: [wx + 0.1, wy, wz + 0.15] };
    }
    const ez = box.max.z, ey = Math.max(0.25, hgt * 0.22);
    // far enough back to see the whole tail around the tips (the part strip covers the lower screen)
    return { pos: [box.min.x + wid * 0.2 - 0.8, ey + 0.3, ez + 3.4], target: [box.min.x + wid * 0.32, ey + 0.16, ez - 0.2] };
  };
  // dev / QA hook: lets a reviewer frame any part from the console
  useEffect(() => { if (typeof window !== "undefined" && interactive) (window as unknown as { __cam?: unknown }).__cam = { look: (p: [number, number, number], t: [number, number, number]) => cc.current?.setLookAt(...p, ...t, false) }; }, [interactive]);
  useImperativeHandle(ref, () => ({
    goto: (p) => {
      const c = adapt(p);
      cc.current?.setLookAt(...c.pos, ...c.target, true);
    },
    rotate: (deg) => cc.current?.rotate((deg * Math.PI) / 180, 0, true),
    // slow, film-like camera move (used by the reveal)
    cine: (p, seconds, rotateDeg = 0) => {
      const c = cc.current;
      if (!c) return;
      c.smoothTime = seconds * 0.42;
      const k = CAMS[p];
      c.setLookAt(...k.pos, ...k.target, true);
      if (rotateDeg) c.rotate((rotateDeg * Math.PI) / 180, 0, true);
      setTimeout(() => { if (cc.current) cc.current.smoothTime = 0.25; }, seconds * 1000 + 200);
    },
    jump: (p) => { const k = CAMS[p]; cc.current?.setLookAt(...k.pos, ...k.target, false); },
    // scroll-driven camera: place the camera part-way between two presets
    blend: (a, b, t) => {
      const A = CAMS[a], B = CAMS[b];
      const l = (x: number[], y: number[]) => x.map((v, i) => v + (y[i] - v) * t) as [number, number, number];
      cc.current?.setLookAt(...l(A.pos, B.pos), ...l(A.target, B.target), false);
    },
  }));
  return (
    <div className={className} ref={wrap}>
      <div className="relative h-full w-full">
      <Canvas frameloop={visible ? "always" : "never"} dpr={dpr} camera={{ position: CAMS[initial].pos, fov, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: fx && fxOk ? THREE.NoToneMapping : THREE.NeutralToneMapping, toneMappingExposure: light ? 1.0 : mode === "reveal" ? 1.05 : mode === "hero" ? 1.0 : 1.25 }}>
        <AspectFov base={fov} />
        <GrabScene into={sceneObj} mode={mode} />
        {mode !== "paper" && <color attach="background" args={[s.bg]} />}
        <fog attach="fog" args={[s.bg, mode === "paper" ? 18 : 12, mode === "paper" ? 40 : 26]} />
        <ambientLight intensity={s.ambient} />
        <directionalLight position={[4, 8, 3]} intensity={light ? 1.2 : mode === "reveal" ? 0.25 : 0.6} />
        <PerformanceMonitor onDecline={() => { setDpr(1); setFxOk(false); }} onIncline={() => setDpr(1.5)} />
        <Suspense fallback={null}>
          <Suspense fallback={null}>
            <Car config={config} autoRotate={autoRotate} car={car} noDemo={noDemo} />
          </Suspense>
          {mode === "paper" ? <PaperFloor shadowKey={shadowKey} /> : <Floor color={s.floor} mix={s.mix} wet={mode === "reveal" || mode === "hero"} shadowKey={shadowKey} />}
          {!bare && !light && !narrow && mode !== "reveal" && <Strips color={s.strips} mode={mode} />}
          {!bare && mode !== "paper" && mode !== "reveal" && <Backdrop mode={mode} />}
          {children}
          {hotspots && onHotspot && <Hotspots onHit={onHotspot} />}
        </Suspense>
        <Environment resolution={512} frames={1} files={hdri} environmentIntensity={hdri ? 0.5 : undefined}>
          <color attach="background" args={[mode === "paper" ? "#34343c" : mode === "showroom" ? "#9a9b9f" : "#0a0a0d"]} />
          {mode === "paper" && <Lightformer form="rect" intensity={1.6} position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} color="#e4e3ec" />}
          {mode === "paper" && <Lightformer form="rect" intensity={5} position={[-7, 3, -4]} rotation-y={Math.PI / 3} scale={[6, 4, 1]} />}
          {/* overhead softbox + strip lights: these become the reflections on the paint */}
          <Lightformer form="rect" intensity={mode === "night" ? 1.5 : 3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} />
          {[-3, -1, 1, 3].map((z) => (
            <Lightformer key={z} form="rect" intensity={mode === "night" ? 3 : 6} position={[0, 4, z]} rotation-x={Math.PI / 2} scale={[10, 0.25, 1]} />
          ))}
          <Lightformer form="rect" intensity={4} position={[-6, 1.5, 0]} rotation-y={Math.PI / 2} scale={[14, 0.4, 1]} />
          <Lightformer form="rect" intensity={4} position={[6, 1.5, 0]} rotation-y={-Math.PI / 2} scale={[14, 0.4, 1]} color={mode === "night" ? "#ff7a3a" : "#ffffff"} />
          {/* the wall behind the camera: on the line-up hero it flattened the front into a cut-out, so it is only a faint fill there */}
          <Lightformer form="rect" intensity={mode === "hero" ? 0.35 : 2} position={[0, 1, -8]} scale={[12, 2, 1]} />
          {mode === "hero" && <Lightformer form="rect" intensity={5} position={[-5, 3.5, -4]} rotation-y={Math.PI / 4} scale={[3, 5, 1]} />}
          <Lightformer form="rect" intensity={2} position={[0, 1, 8]} rotation-y={Math.PI} scale={[12, 2, 1]} color={mode === "night" ? "#ff5a1f" : "#ffffff"} />
          <Lightformer form="ring" color={mode === "night" ? "#ff5a1f" : "#cfd8ff"} intensity={mode === "night" ? 8 : 3} scale={6} position={[-10, 4, -12]} target={[0, 0, 0]} />
        </Environment>
        <CameraControls
          ref={cc}
          mouseButtons={scrollZoom ? undefined : { left: 1, middle: 0, right: 0, wheel: 0 }}
          touches={scrollZoom ? undefined : { one: 0, two: 0, three: 0 }}
          makeDefault
          enabled={interactive}
          minDistance={2.2}
          maxDistance={11}
          maxPolarAngle={Math.PI / 2 - 0.04}
          smoothTime={0.6}
          dollySpeed={0.5}
        />
        <EnvK k={mode === "hero" ? 0.62 : mode === "reveal" ? 0.3 : mode === "garage" ? 0.55 : mode === "showroom" ? 0.75 : 0.9} />
        {fx && fxOk && (
          <EffectComposer multisampling={0} enableNormalPass={false}>
            <N8AO halfRes aoRadius={0.6} distanceFalloff={0.8} intensity={2.2} />
            <Bloom mipmapBlur luminanceThreshold={1} intensity={mode === "reveal" || mode === "night" ? 0.9 : 0.35} />
            <ToneMapping mode={ToneMappingMode.NEUTRAL} />
            <Vignette offset={0.25} darkness={mode === "showroom" || mode === "paper" ? 0.25 : 0.55} />
            <SMAA />
          </EffectComposer>
        )}
        <Target cc={cc} initial={initial} />
        <Focal cc={cc} x={focalX} />
      </Canvas>
      {!car && !noDemo && <Loader />}
      </div>
    </div>
  );
});

function EnvK({ k }: { k: number }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => { (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = k; }, [scene, k]);
  return null;
}

function Target({ cc, initial }: { cc: React.RefObject<CameraControls | null>; initial: CamPreset }) {
  useEffect(() => {
    const c = CAMS[initial];
    cc.current?.setLookAt(...c.pos, ...c.target, false);
  }, [cc, initial]);
  return null;
}

function Focal({ cc, x }: { cc: React.RefObject<CameraControls | null>; x: number }) {
  useEffect(() => {
    cc.current?.setFocalOffset(x, 0, 0, true);
  }, [cc, x]);
  return null;
}

function Car({ config, autoRotate, car, noDemo }: { config: BuildConfig; autoRotate: boolean; car?: SceneCar | null; noDemo?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (autoRotate && g.current) g.current.rotation.y += dt * 0.18;
  });
  return (
    <group ref={g}>
      {car?.url ? (
        <CarBoundary k={car.url} onError={car.onError} fallback={<CarModel config={config} />}>
          <AnyCar url={car.url} hints={car.hints} config={config} tire={car.tire} onReady={car.onReady} baseColor={car.baseColor} baseFinish={car.baseFinish} />
        </CarBoundary>
      ) : noDemo ? null : (
        <CarModel config={config} />
      )}
      <AoShadow />
    </group>
  );
}

function AoShadow() {
  const tex = useTexture("/models/ferrari_ao.png");
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} renderOrder={2}>
      <planeGeometry args={[0.655 * 4, 1.3 * 4]} />
      <meshBasicMaterial map={tex} blending={THREE.MultiplyBlending} toneMapped={false} transparent premultipliedAlpha />
    </mesh>
  );
}

/** Light configurator stage: no visible floor, just a soft shadow and a turntable ring. */
function PaperFloor({ shadowKey = "" }: { shadowKey?: string }) {
  return (
    <>
      <ContactShadows key={shadowKey} frames={shadowKey.endsWith("|spin") ? Infinity : 45} resolution={512} position={[0, 0.003, 0]} opacity={0.5} scale={12} blur={2.2} far={1.4} color="#3a3948" />
      {/* turntable: a thin ring just longer than the car, with a faint lighter disc (reference) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0.15]}>
        <circleGeometry args={[2.5, 128]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.1} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0.15]}>
        <ringGeometry args={[2.5, 2.515, 160]} />
        <meshBasicMaterial color="#a9a8b6" toneMapped={false} />
      </mesh>
    </>
  );
}

function Floor({ color, mix, wet = false, shadowKey = "" }: { color: string; mix: number; wet?: boolean; shadowKey?: string }) {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[18, 64]} />
        {wet ? <MeshReflectorMaterial blur={[220, 60]} resolution={512} mixBlur={wet ? 0.7 : 1} mixStrength={mix} roughness={wet ? 0.55 : 0.85} depthScale={1.1} minDepthThreshold={0.4} maxDepthThreshold={1.3} color={color} metalness={0.5} mirror={0.4} /> : <meshStandardMaterial color={color} roughness={0.42} metalness={0.35} envMapIntensity={0.6} />}
      </mesh>
      <ContactShadows key={shadowKey} frames={shadowKey.endsWith("|spin") ? Infinity : 45} resolution={512} position={[0, 0.003, 0]} opacity={0.55} scale={10} blur={2.4} far={1.2} />
    </>
  );
}

/* visible strip lights overhead — the "studio" look from the references */
function Strips({ color, mode }: { color: string; mode: SceneMode }) {
  if (mode === "showroom") return null;
  return (
    <group>
      {[-1.8, 0, 1.8].map((z, i) => (
        <mesh key={z} position={[0, 5.2, z]} rotation={[Math.PI / 2, 0, i === 1 ? 0.2 : -0.15]}>
          <planeGeometry args={[mode === "hero" ? 13 : 7, mode === "hero" ? 0.12 : 0.09]} />
          <meshBasicMaterial color={color} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}

    </group>
  );
}

const HOTSPOTS: { c: Category; label: string; pos: [number, number, number] }[] = [
  { c: "wheels", label: "Wheels", pos: [-1.05, 0.62, -1.15] },
  { c: "paint", label: "Paint", pos: [-0.75, 0.95, 0.4] },
  { c: "aero", label: "Aero", pos: [0, 1.05, 2.0] },
  { c: "brakes", label: "Brakes", pos: [-1.05, 0.38, 1.5] },
  { c: "tint", label: "Tint", pos: [-0.55, 1.12, -0.25] },
  { c: "height", label: "Height", pos: [-1.1, 0.2, 0.2] },
];

function Hotspots({ onHit }: { onHit: (c: Category) => void }) {
  return (
    <>
      {HOTSPOTS.map((h) => (
        <Html key={h.c} position={h.pos} center zIndexRange={[20, 0]} occlude={false}>
          <button onClick={() => onHit(h.c)} className="group/hs relative flex h-7 w-7 items-center justify-center" aria-label={`Edit ${h.label}`}>
            <span className="absolute inset-0 animate-ping rounded-full bg-white/30" />
            <span className="relative h-3 w-3 rounded-full border-2 border-white bg-[var(--accent)] shadow-[0_0_12px_rgba(255,90,31,.8)] transition group-hover/hs:scale-125" />
            <span className="pointer-events-none absolute left-8 whitespace-nowrap rounded-full bg-black/70 px-2 py-0.5 text-[10px] text-white opacity-0 backdrop-blur transition group-hover/hs:opacity-100">{h.label}</span>
          </button>
        </Html>
      ))}
    </>
  );
}

function Loader() {
  const { active, progress } = useProgress();
  return (
    <div className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-700 ${active && progress < 100 ? "opacity-100" : "opacity-0"}`}>
      <div className="font-mono text-xs tracking-[0.3em] text-white/60">LOADING 3D</div>
      <div className="mt-3 h-px w-40 overflow-hidden bg-white/10">
        <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-2 font-mono text-[10px] text-white/40">{Math.round(progress)}%</div>
    </div>
  );
}

function Backdrop({ mode }: { mode: SceneMode }) {
  const tex = useRef<THREE.CanvasTexture | null>(null);
  if (!tex.current && typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, mode === "night" ? "rgba(255,90,31,0.35)" : mode === "showroom" ? "rgba(255,255,255,0.7)" : "rgba(120,130,160,0.28)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    tex.current = new THREE.CanvasTexture(c);
  }
  return (
    <mesh position={[0, 2.2, 9]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[26, 9]} />
      <meshBasicMaterial map={tex.current ?? undefined} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Keep the car's width in frame on narrow (portrait) screens: widen the vertical FOV so the
 *  horizontal view matches a 16:10 screen, instead of cropping the car. */
function AspectFov({ base }: { base: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const ref = 1.6;
    const f = aspect >= ref ? base : Math.min(75, (2 * Math.atan((Math.tan((base * Math.PI) / 360) * ref) / aspect) * 180) / Math.PI);
    if (Math.abs(cam.fov - f) > 0.1) { cam.fov = f; cam.updateProjectionMatrix(); }
  }, [camera, size.width, size.height, base]);
  return null;
}

function GrabScene({ into, mode }: { into: React.MutableRefObject<THREE.Scene | null>; mode?: string }) {
  const { scene, gl } = useThree();
  useEffect(() => {
    into.current = scene;
    // QA: every live scene by mode, so lighting / materials can be inspected from the console
    const w = window as unknown as { __scenes?: Record<string, { scene: THREE.Scene; gl: THREE.WebGLRenderer }> };
    if (mode) (w.__scenes ??= {})[mode] = { scene, gl };
  }, [scene, into, gl, mode]);
  return null;
}
