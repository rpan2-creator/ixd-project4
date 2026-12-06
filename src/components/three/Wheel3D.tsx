"use client";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { WheelRim } from "./WheelRim";
import * as THREE from "three";
import type { Finish, RimDesign } from "@/lib/catalog";

/* ─────────────────────────────────────────────────────────────
   Parametric wheel: tire + rim (barrel, lip, spokes, hub) + brake.
   Local axes: axle = +X (outer face at +X), wheel plane = YZ.
   ───────────────────────────────────────────────────────────── */

const TIRE_R = 0.356;

/* Procedural surface detail, drawn once per page.
   Tyre: lathe UV runs u = around the wheel, v = across the profile (inner bead → tread → outer bead).
   The bump map carries tread sipes and the moulded sidewall (rings, size marking, wear bars). */
let tireTex: { bump: THREE.CanvasTexture; rough: THREE.CanvasTexture } | null = null;
function tireTextures() {
  if (tireTex || typeof document === "undefined") return tireTex;
  const W = 2048, H = 256;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = "#808080"; x.fillRect(0, 0, W, H);
  // sidewalls: fine concentric rings + a raised band near the rim
  for (const [a, b] of [[0, 0.3], [0.7, 1]] as const) {
    for (let y = a * H; y < b * H; y += 3) { x.fillStyle = (y / 3) % 2 ? "#7a7a7a" : "#858585"; x.fillRect(0, y, W, 1); }
  }
  x.fillStyle = "#9a9a9a"; x.fillRect(0, 0.08 * H, W, 4); x.fillRect(0, 0.92 * H - 4, W, 4);
  // moulded markings on the outer sidewall (repeated around the tyre)
  x.save(); x.fillStyle = "#a6a6a6"; x.font = "bold 22px Arial"; x.textBaseline = "middle";
  for (let k = 0; k < 4; k++) { const ox = k * (W / 4); x.fillText("295/30 ZR20  (101Y)", ox + 40, 0.82 * H); x.fillText("RADIAL TUBELESS", ox + 300, 0.82 * H); }
  x.restore();
  // tread: lateral sipes between the circumferential grooves
  for (let i = 0; i < W; i += 14) { x.fillStyle = "#5a5a5a"; x.fillRect(i, 0.34 * H, 3, 0.1 * H); x.fillRect(i + 7, 0.56 * H, 3, 0.1 * H); }
  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = THREE.RepeatWrapping; bump.anisotropy = 8;
  const r = document.createElement("canvas"); r.width = 512; r.height = 64;
  const y = r.getContext("2d")!;
  // tread is scuffed (rough), sidewalls keep a faint satin sheen
  const g = y.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "#c8c8c8"); g.addColorStop(0.3, "#c8c8c8"); g.addColorStop(0.33, "#f0f0f0"); g.addColorStop(0.67, "#f0f0f0"); g.addColorStop(0.7, "#c8c8c8"); g.addColorStop(1, "#c8c8c8");
  y.fillStyle = g; y.fillRect(0, 0, 512, 64);
  const rough = new THREE.CanvasTexture(r);
  tireTex = { bump, rough };
  return tireTex;
}

/* Brake disc: machined, concentric turning marks rather than a flat grey slab. */
let discTex: THREE.CanvasTexture | null = null;
function discTexture() {
  if (discTex || typeof document === "undefined") return discTex;
  const S = 512; const c = document.createElement("canvas"); c.width = S; c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#777"; x.fillRect(0, 0, S, S);
  for (let r = 60; r < S / 2; r += 1.5) { const v = 100 + Math.floor(Math.random() * 60); x.strokeStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(S / 2, S / 2, r, 0, Math.PI * 2); x.stroke(); }
  discTex = new THREE.CanvasTexture(c);
  return discTex;
}

function tireGeometry(rimR: number, W: number) {
  const R = TIRE_R;
  const h = W / 2;
  const pts: [number, number][] = [
    [rimR + 0.004, -h + 0.018],
    [rimR + 0.03, -h + 0.004],
    [R - 0.05, -h - 0.002],
    [R - 0.018, -h + 0.008],
    [R - 0.004, -h + 0.03],
    [R, -h + 0.05],
    [R, h - 0.05],
    [R - 0.004, h - 0.03],
    [R - 0.018, h - 0.008],
    [R - 0.05, h + 0.002],
    [rimR + 0.03, h - 0.004],
    [rimR + 0.004, h - 0.018],
  ];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 96);
  g.rotateZ(-Math.PI / 2); // lathe axis Y → X
  return g;
}

function barrelGeometry(rimR: number, W: number) {
  const h = W / 2;
  const pts: [number, number][] = [
    [rimR * 0.9, -h + 0.012],
    [rimR * 0.96, -h + 0.02],
    [rimR * 0.9, -h + 0.06],
    [rimR * 0.86, h - 0.07],
    [rimR * 0.95, h - 0.035],
    [rimR * 1.0, h - 0.025],
  ];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 96);
  g.rotateZ(-Math.PI / 2);
  return g;
}

/* Spokes are swept solids, not flat cut-outs: each one tapers from hub to rim, has a chamfered top face
   and follows a concave profile (sunk at the hub, flush at the lip) like a real forged face. */
type SpokePath = { th: (t: number) => number; w0: number; w1: number; r0: number; r1: number };
function sweptSpoke(sp: SpokePath, concave: number, thick: number, steps = 18) {
  const pos: number[] = [];
  const idx: number[] = [];
  const ring = 8; // cross-section points
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = sp.r0 + (sp.r1 - sp.r0) * t;
    const th = sp.th(t);
    const w = sp.w0 + (sp.w1 - sp.w0) * t;
    // concave: hub end sits deeper (−X), rim end flush; slight crown in the middle
    const x = -concave * Math.pow(1 - t, 1.6) + 0.004 * Math.sin(Math.PI * t);
    const dir = new THREE.Vector2(Math.sin(th), Math.cos(th));
    const nrm = new THREE.Vector2(dir.y, -dir.x);
    const top = w * 0.36, bot = w * 0.5, ch = thick * 0.28;
    // cross-section (u across spoke, v = depth): bottom-left → top chamfers → bottom-right
    const sec: [number, number][] = [[-bot, -thick], [-bot, -ch * 1.5], [-top - ch * 0.6, -ch * 0.4], [-top, 0], [top, 0], [top + ch * 0.6, -ch * 0.4], [bot, -ch * 1.5], [bot, -thick]];
    for (const [u, v] of sec) {
      const px = dir.x * r + nrm.x * u, py = dir.y * r + nrm.y * u;
      pos.push(x + v, py, px); // X = axle (outer face +X), Y up, Z
    }
    if (i < steps) for (let k = 0; k < ring; k++) {
      const a = i * ring + k, b = i * ring + ((k + 1) % ring), c = (i + 1) * ring + k, d = (i + 1) * ring + ((k + 1) % ring);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export type CustomSpokes = { n: number; style: "straight" | "split" | "twin" | "mesh" };
function spokeGeometries(design: RimDesign, r: number, hub: number, custom?: CustomSpokes): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const R1 = r, R0 = hub * 0.92;
  const ring = (n: number, fn: (b: number) => void) => { for (let i = 0; i < n; i++) fn((i / n) * Math.PI * 2); };
  const straight = (b: number) => () => b;
  const add = (sp: SpokePath, concave = 0.034, thick = 0.03) => out.push(sweptSpoke(sp, concave, thick));
  if (custom) {
    const n = custom.n;
    if (custom.style === "mesh") { ring(10, (b) => { add({ th: (t) => b + 0.3 * t, w0: 0.018, w1: 0.022, r0: R0, r1: R1 }, 0.026, 0.024); add({ th: (t) => b - 0.3 * t, w0: 0.018, w1: 0.022, r0: R0, r1: R1 }, 0.026, 0.024); }); return out; }
    if (custom.style === "twin") { const g = 0.32 / n; ring(n, (b) => { add({ th: (t) => b - g * 0.5 - g * 0.5 * t, w0: 0.12 / n, w1: 0.15 / n, r0: R0, r1: R1 }, 0.03); add({ th: (t) => b + g * 0.5 + g * 0.5 * t, w0: 0.12 / n, w1: 0.15 / n, r0: R0, r1: R1 }, 0.03); }); return out; }
    if (custom.style === "split") { const sp = 1.4 / n; ring(n, (b) => { const mid = R0 + (R1 - R0) * 0.4; add({ th: straight(b), w0: 0.27 / n, w1: 0.25 / n, r0: R0, r1: mid + 0.01 }, 0.022); add({ th: (t) => b - 0.02 - sp * 0.5 * t, w0: 0.14 / n, w1: 0.16 / n, r0: mid, r1: R1 }, 0.013); add({ th: (t) => b + 0.02 + sp * 0.5 * t, w0: 0.14 / n, w1: 0.16 / n, r0: mid, r1: R1 }, 0.013); }); return out; }
    ring(n, (b) => add({ th: straight(b), w0: Math.min(0.06, 0.29 / n), w1: Math.min(0.085, 0.4 / n), r0: R0, r1: R1 }, n <= 6 ? 0.042 : 0.03));
    return out;
  }
  switch (design) {
    case "six": ring(6, (b) => add({ th: straight(b), w0: 0.05, w1: 0.072, r0: R0, r1: R1 }, 0.045)); break;
    case "five": ring(5, (b) => add({ th: straight(b), w0: 0.058, w1: 0.08, r0: R0, r1: R1 }, 0.03)); break;
    case "seven": ring(7, (b) => add({ th: straight(b), w0: 0.042, w1: 0.06, r0: R0, r1: R1 }, 0.036)); break;
    case "multi10": ring(10, (b) => add({ th: straight(b), w0: 0.022, w1: 0.03, r0: R0, r1: R1 }, 0.02, 0.026)); break;
    case "twin5": ring(5, (b) => { add({ th: (t) => b - 0.07 - 0.07 * t, w0: 0.024, w1: 0.03, r0: R0, r1: R1 }, 0.03); add({ th: (t) => b + 0.07 + 0.07 * t, w0: 0.024, w1: 0.03, r0: R0, r1: R1 }, 0.03); }); break;
    case "mesh": ring(10, (b) => { add({ th: (t) => b + 0.3 * t, w0: 0.018, w1: 0.022, r0: R0, r1: R1 }, 0.026, 0.024); add({ th: (t) => b - 0.3 * t, w0: 0.018, w1: 0.022, r0: R0, r1: R1 }, 0.026, 0.024); }); break;
    case "split5": ring(5, (b) => {
      const mid = R0 + (R1 - R0) * 0.42;
      add({ th: straight(b), w0: 0.05, w1: 0.046, r0: R0, r1: mid + 0.01 }, 0.02);
      add({ th: (t) => b - 0.02 - 0.2 * t, w0: 0.026, w1: 0.032, r0: mid, r1: R1 }, 0.012);
      add({ th: (t) => b + 0.02 + 0.2 * t, w0: 0.026, w1: 0.032, r0: mid, r1: R1 }, 0.012);
    }); break;
    case "y5": ring(5, (b) => {
      const mid = R0 + (R1 - R0) * 0.36;
      add({ th: straight(b), w0: 0.054, w1: 0.05, r0: R0, r1: mid + 0.01 }, 0.025);
      add({ th: (t) => b - 0.03 - 0.3 * t, w0: 0.03, w1: 0.034, r0: mid, r1: R1 }, 0.014);
      add({ th: (t) => b + 0.03 + 0.3 * t, w0: 0.03, w1: 0.034, r0: mid, r1: R1 }, 0.014);
    }); break;
  }
  return out;
}

export function Wheel3D({
  dia,
  width = 0.255,
  design,
  finish,
  caliper,
  bbk,
  rimModel,
  custom,
}: {
  custom?: CustomSpokes; // spoke layout read from a product photo; overrides `design`
  rimModel?: { url: string; flip?: boolean }; // a real rim model; replaces the parametric rim (which shows while it loads)
  dia: number;
  width?: number;
  design: RimDesign;
  finish: Finish;
  caliper: string;
  bbk: boolean;
}) {
  const rimR = dia * 0.0127;
  const [hideTire, setHideTire] = useState(false);
  useEffect(() => {
    if (!rimModel) setHideTire(false);
  }, [rimModel]);
  const W = width;
  const face = W / 2 - 0.03;
  const spinRef = useRef<THREE.Group>(null);
  const t0 = useRef(0);
  useEffect(() => {
    t0.current = Math.PI * 2;
  }, [design, dia, finish.id, custom?.n, custom?.style]);

  // spin-in micro-animation whenever the design changes
  useFrame((_, dt) => {
    if (!spinRef.current) return;
    if (t0.current > 0) {
      const step = Math.min(t0.current, dt * 9);
      t0.current -= step;
      spinRef.current.rotation.x += step;
    }
  });

  const geo = useMemo(() => {
    const tire = tireGeometry(rimR, W);
    const barrel = barrelGeometry(rimR, W);
    const spokes = spokeGeometries(design, rimR * 0.93, 0.07, custom);
    const lip = new THREE.TorusGeometry(rimR * 0.985, 0.011, 12, 96);
    lip.rotateY(Math.PI / 2);
    // stepped outer lip: machined ring + the spoke mounting ring just inside it
    const lipRing = new THREE.RingGeometry(rimR * 0.9, rimR * 0.975, 96, 1);
    lipRing.rotateY(Math.PI / 2);
    const faceRing = new THREE.CylinderGeometry(rimR * 0.935, rimR * 0.935, 0.018, 96, 1, true);
    faceRing.rotateZ(Math.PI / 2);
    const capRing = new THREE.TorusGeometry(0.034, 0.004, 8, 48);
    capRing.rotateY(Math.PI / 2);
    const holes = new THREE.CylinderGeometry(0.0045, 0.0045, 0.03, 8);
    holes.rotateZ(Math.PI / 2);
    const hat = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 48);
    hat.rotateZ(Math.PI / 2);
    const groove = new THREE.TorusGeometry(TIRE_R - 0.0015, 0.0035, 6, 120);
    groove.rotateY(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(0.075, 0.08, 0.05, 40);
    hub.rotateZ(Math.PI / 2);
    const cap = new THREE.CylinderGeometry(0.032, 0.032, 0.012, 32);
    cap.rotateZ(Math.PI / 2);
    const nut = new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 6);
    nut.rotateZ(Math.PI / 2);
    const discR = bbk ? Math.min(0.19, rimR * 0.82) : Math.min(0.165, rimR * 0.74);
    const disc = new THREE.CylinderGeometry(discR, discR, 0.028, 64);
    disc.rotateZ(Math.PI / 2);
    const caliperShape = new THREE.Shape();
    const a0 = -0.55, a1 = bbk ? 0.6 : 0.4;
    const ro = discR + 0.022, ri = discR - (bbk ? 0.06 : 0.05);
    caliperShape.absarc(0, 0, ro, Math.PI / 2 - a1, Math.PI / 2 - a0, false);
    caliperShape.absarc(0, 0, ri, Math.PI / 2 - a0, Math.PI / 2 - a1, true);
    const cal = new THREE.ExtrudeGeometry(caliperShape, { depth: bbk ? 0.07 : 0.055, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 });
    cal.rotateY(Math.PI / 2);
    return { tire, barrel, spokes, lip, lipRing, faceRing, capRing, holes, hat, groove, hub, cap, nut, disc, cal, discR };
  }, [rimR, W, design, bbk, custom?.n, custom?.style]); // eslint-disable-line react-hooks/exhaustive-deps

  const mats = useMemo(() => {
    const face = new THREE.MeshPhysicalMaterial({ color: finish.hex, metalness: finish.metal, roughness: finish.rough, clearcoat: 0.6, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
    const lip = finish.lip ? new THREE.MeshPhysicalMaterial({ color: finish.lip, metalness: 1, roughness: 0.12 }) : face;
    return {
      face,
      lip,
      barrel: new THREE.MeshStandardMaterial({ color: new THREE.Color(finish.hex).multiplyScalar(0.55), metalness: 0.7, roughness: 0.5 }),
      tire: (() => {
        const t = tireTextures();
        const m = new THREE.MeshPhysicalMaterial({ color: "#19191b", roughness: 0.9, metalness: 0, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color("#3a3a40") });
        if (t) { m.bumpMap = t.bump; m.bumpScale = 1.2; m.roughnessMap = t.rough; }
        return m;
      })(),
      groove: new THREE.MeshStandardMaterial({ color: "#050506", roughness: 1 }),
      machined: new THREE.MeshPhysicalMaterial({ color: finish.lip ?? "#cfd3d8", metalness: 1, roughness: finish.lip ? 0.12 : 0.28, clearcoat: 0.5 }),
      dark: new THREE.MeshStandardMaterial({ color: "#0a0a0b", roughness: 0.7 }),
      disc: (() => {
        const tx = discTexture();
        // machined cast iron: metallic, mid-rough, concentric turning marks; a faint fill keeps it out of pure black in the well
        return new THREE.MeshStandardMaterial({ color: "#9a9ca2", metalness: 0.9, roughness: 0.42, roughnessMap: tx ?? null, emissive: "#202124", emissiveIntensity: 0.6 });
      })(),
      // the wheel well is in deep shadow: a small fill keeps painted calipers readable without making them glow
      cal: new THREE.MeshPhysicalMaterial({ color: caliper, metalness: 0.1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, emissive: caliper, emissiveIntensity: 0.12 }),
      nut: new THREE.MeshStandardMaterial({ color: "#c9ccd1", metalness: 1, roughness: 0.2 }),
      cap: new THREE.MeshStandardMaterial({ color: "#111", metalness: 0.5, roughness: 0.3 }),
    };
  }, [finish, caliper]);

  const procRim = (
    <group>
      <mesh geometry={geo.barrel} material={mats.barrel} />
      <mesh geometry={geo.lip} material={mats.lip} position={[face + 0.012, 0, 0]} />
      <mesh geometry={geo.lipRing} material={finish.lip ? mats.lip : mats.face} position={[face + 0.006, 0, 0]} />
      <mesh geometry={geo.faceRing} material={mats.face} position={[face - 0.004, 0, 0]} />
      {geo.spokes.map((g, i) => <mesh key={i} geometry={g} material={mats.face} position={[face + 0.002, 0, 0]} castShadow />)}
      <mesh geometry={geo.capRing} material={mats.machined} position={[face + 0.02, 0, 0]} />
      <mesh geometry={geo.hub} material={mats.face} position={[face - 0.01, 0, 0]} />
      <mesh geometry={geo.cap} material={mats.cap} position={[face + 0.018, 0, 0]} />
      {Array.from({ length: 5 }).map((_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <mesh key={i} geometry={geo.nut} material={mats.nut} position={[face + 0.016, Math.cos(a) * 0.052, Math.sin(a) * 0.052]} />;
      })}
    </group>
  );

  return (
    <group>
      {!hideTire && <mesh geometry={geo.tire} material={mats.tire} castShadow />}
      {!hideTire && [-0.32, -0.11, 0.11, 0.32].map((k) => <mesh key={k} geometry={geo.groove} material={mats.groove} position={[k * W, 0, 0]} />)}
      {/* brake (static, doesn't spin): vented disc, hat, cross-drilling */}
      <mesh geometry={geo.disc} material={mats.disc} position={[-0.02, 0, 0]} />
      <mesh geometry={geo.hat} material={mats.dark} position={[-0.005, 0, 0]} />
      {Array.from({ length: 36 }).map((_, i) => { const a = (i / 36) * Math.PI * 2; const rr = geo.discR * (0.62 + 0.28 * ((i % 3) / 2)); return <mesh key={i} geometry={geo.holes} material={mats.dark} position={[-0.019, Math.cos(a) * rr, Math.sin(a) * rr]} />; })}
      <mesh geometry={geo.cal} material={mats.cal} position={[face - (bbk ? 0.11 : 0.095), 0, 0]} rotation={[0.9, 0, 0]} />
      <group ref={spinRef}>
        {rimModel ? (
          <Suspense fallback={procRim}>
            <WheelRim url={rimModel.url} flip={rimModel.flip} dia={dia} width={W} finish={finish} onKeepTire={setHideTire} />
          </Suspense>
        ) : (
          procRim
        )}
      </group>
    </group>
  );
}

export const TIRE_RADIUS = TIRE_R;
