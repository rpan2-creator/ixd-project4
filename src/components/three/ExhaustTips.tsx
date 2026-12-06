"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { AeroFit } from "./analyze";
import type { ExhaustLook, TipFinish } from "@/lib/exhaustSpec";

/* Aftermarket exhaust tips, drawn into this car's own tip openings (found by analyzeCar). The tip's
   size, count, shape and finish come from the chosen product, so two systems never look alike. */

let tiTex: THREE.CanvasTexture | null = null;
function titaniumTexture() {
  if (tiTex || typeof document === "undefined") return tiTex;
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#9da3ab"); gr.addColorStop(0.3, "#c9a86a"); gr.addColorStop(0.5, "#8a5bb0"); gr.addColorStop(0.72, "#3f5fc0"); gr.addColorStop(1, "#6fa0d8");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  tiTex = new THREE.CanvasTexture(c);
  tiTex.colorSpace = THREE.SRGBColorSpace;
  return tiTex;
}
let cfTex: THREE.CanvasTexture | null = null;
function carbonTexture() {
  if (cfTex || typeof document === "undefined") return cfTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#2a2b30" : "#141519"; g.fillRect(x * 8, y * 8, 8, 8); }
  cfTex = new THREE.CanvasTexture(c);
  cfTex.wrapS = cfTex.wrapT = THREE.RepeatWrapping;
  cfTex.repeat.set(10, 3);
  cfTex.colorSpace = THREE.SRGBColorSpace;
  return cfTex;
}
function mat(f: TipFinish) {
  // real tips: polished T-304 has a soft, slightly warm reflection, never a white mirror
  const m =
    f === "black" ? new THREE.MeshPhysicalMaterial({ color: "#1a1b1e", metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.12 })
    : f === "titanium" ? new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: titaniumTexture(), metalness: 1, roughness: 0.24 })
    : f === "carbon" ? new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: carbonTexture(), metalness: 0.2, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 })
    : f === "chrome" ? new THREE.MeshPhysicalMaterial({ color: "#b9bcc1", metalness: 1, roughness: 0.11, envMapIntensity: 0.75 })
    : new THREE.MeshPhysicalMaterial({ color: "#a9adb3", metalness: 1, roughness: 0.17, envMapIntensity: 0.75 });
  m.side = THREE.DoubleSide;
  return m;
}

/** inside of a tailpipe: brushed steel at the lip darkening to soot a few centimetres in */
let pipeTex: THREE.CanvasTexture | null = null;
function pipeTexture() {
  if (pipeTex || typeof document === "undefined") return pipeTex;
  const c = document.createElement("canvas");
  c.width = 8; c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#3a3c40"); gr.addColorStop(0.1, "#1e1f21"); gr.addColorStop(0.3, "#0b0b0c"); gr.addColorStop(1, "#030303");
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  pipeTex = new THREE.CanvasTexture(c);
  pipeTex.colorSpace = THREE.SRGBColorSpace;
  return pipeTex;
}

/** where a car's factory tips are, for files whose tips can't be found in the mesh (modelled as flat decals) */
const LAYOUTS: Record<string, "center-quad"> = { "2e8fa3f002974a689cacefbf341de651": "center-quad" }; // Corvette Z06
export const tipLayoutFor = (url: string) => Object.entries(LAYOUTS).find(([k]) => url.includes(k))?.[1];

type Spot = { x: number; y: number; z: number; rx: number; ry: number };

export function ExhaustTips({ fit, look, layout, height, body }: { fit: AeroFit; look: ExhaustLook; layout?: "center-quad"; height?: number; body?: THREE.Object3D }) {
  const gRef = useRef<THREE.Group>(null);
  const [snap, setSnap] = useState<(number | null)[]>([]);
  const spots = useMemo<Spot[]>(() => {
    let s: Spot[];
    // a measured per-model layout wins over the scan (it exists because the scan can't read that file)
    if (layout === "center-quad" && height) {
      const y = fit.diffY + 0.094, z = fit.rear - 0.045, r = 0.054; // Z06: quad tips sit in the diffuser, ~9 cm above its floor
      s = [-0.172, -0.057, 0.057, 0.172].map((x) => ({ x, y, z, rx: r, ry: r }));
    } else if (fit.tips?.length) s = fit.tips;
    else {
      const x = Math.max(0.28, fit.diffHalf * 0.72), y = fit.diffY + 0.07, z = fit.rear - 0.02;
      s = [-x, x].map((xx) => ({ x: xx, y, z, rx: 0.05, ry: 0.05 }));
    }
    // a quad system on a car whose openings read as one per side: two tips side by side in each
    if (look.count === 4 && s.length === 2) {
      s = s.flatMap((t) => { const r = Math.min(t.ry, t.rx / 2.3 > 0.03 ? t.rx / 2.3 : t.ry, 0.05); const off = r * 1.18; return [{ ...t, x: t.x - off, rx: r, ry: r }, { ...t, x: t.x + off, rx: r, ry: r }]; });
    }
    if (look.count === 2 && s.length === 4) {
      // a dual system: one bigger tip per side, centred on each pair
      const L = s.filter((t) => t.x < 0), R = s.filter((t) => t.x >= 0);
      s = [L, R].filter((g) => g.length).map((g) => ({ x: g.reduce((a, t) => a + t.x, 0) / g.length, y: g[0].y, z: Math.max(...g.map((t) => t.z)), rx: Math.max(...g.map((t) => t.rx)) * 1.3, ry: Math.max(...g.map((t) => t.ry)) * 1.2 }));
    }
    const sized = s.map((t, k) => {
      // the product's own tip size, but never smaller than the factory opening it has to cover,
      // and never so big it runs into its neighbour
      const gap = Math.min(9, ...s.filter((_, m) => m !== k).map((o) => Math.abs(o.x - t.x) * (Math.abs(o.y - t.y) < 0.05 ? 1 : 9)));
      const factory = Math.max(t.rx, t.ry);
      const want = look.dia ? Math.max(look.dia / 2, factory * 1.04) : Math.max(0.04, factory * 1.08);
      // the rolled lip reaches ~1.07 r: keep a real gap between neighbouring tips
      const r = Math.min(want, (gap - 0.012) / 2.16, 0.075);
      const oval = look.shape === "oval" || t.rx / Math.max(0.001, t.ry) > 1.5;
      return { ...t, rx: oval ? Math.max(r, t.rx * 1.06) : r, ry: oval ? Math.max(r * 0.62, t.ry * 1.06) : r };
    });
    // tips on the same side are one assembly: same height, same depth
    for (const sd of [-1, 1]) {
      const g = sized.filter((t) => Math.sign(t.x) === sd);
      if (g.length < 2) continue;
      const y = g.reduce((a, t) => a + t.y, 0) / g.length, z = Math.max(...g.map((t) => t.z));
      for (const t of g) { t.y = y; t.z = z; }
    }
    return sized;
  }, [fit, layout, height, look.count, look.dia, look.shape]);

  // seat each tip on the bumper surface actually there (decal tips, recessed valances), measured by a ray from behind
  useEffect(() => {
    const g = gRef.current;
    if (!g || !body) return;
    g.updateWorldMatrix(true, false);
    const rc = new THREE.Raycaster();
    const out = spots.map((t) => {
      // rays round the tip's rim (the centre looks down the pipe): the furthest-back hit is the factory tip's lip / bumper face
      let best: number | null = null;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, x = t.x + Math.cos(a) * t.rx * 0.95, y = t.y + Math.sin(a) * t.ry * 0.95;
        const from = g.localToWorld(new THREE.Vector3(x, y, fit.rear + 1.5));
        const to = g.localToWorld(new THREE.Vector3(x, y, fit.rear - 0.6));
        rc.set(from, to.clone().sub(from).normalize());
        rc.far = from.distanceTo(to);
        const hit = rc.intersectObject(body, true).find((h) => (h.object as THREE.Mesh).isMesh && h.object.visible);
        if (hit) { const z = g.worldToLocal(hit.point.clone()).z; if (z < fit.rear + 0.12) best = Math.max(best ?? -99, z); }
      }
      return best;
    });
    setSnap(out);
  }, [spots, body, fit.rear]);

  const zOf = (i: number) => {
    const t = spots[i];
    const own = (k: number) => Math.max(spots[k].z + look.protrude, Math.min((snap[k] ?? -99) + 0.015, spots[k].z + 0.07));
    const side = spots.map((o, k) => (Math.sign(o.x) === Math.sign(t.x) ? own(k) : -99));
    return Math.max(...side);
  };

  const geo = useMemo(() => {
    const L = 0.16;
    const lip = look.shape === "rolled" ? [[0.84, 0.0], [0.92, 0.014], [1.03, 0.012], [1.07, -0.002], [1.05, -0.018]] : look.shape === "akra" ? [[0.86, 0.0], [0.9, 0.004], [1.0, 0.004], [1.04, -0.004]] : [[0.86, 0.0], [0.95, 0.006], [1.02, 0.004], [1.04, -0.006]];
    const pts: [number, number][] = [...(lip as [number, number][]), [1.03, -L]]; // outer skin only: the inside is the dark pipe, not a chrome tube
    const outer = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 56);
    if (look.shape === "slash") {
      const p = outer.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -0.04) p.setY(i, y - 0.06 + (p.getZ(i) + 1) * 0.035); }
      outer.computeVertexNormals();
    }
    outer.rotateX(Math.PI / 2);
    // inner liner (Akrapovič / Capristo: titanium inner inside a carbon sleeve; others: double wall)
    // double wall: the rolled lip folds into an inner skin; past it you look down a dark, sooty pipe
    const inner = new THREE.LatheGeometry([[0.8, -0.03], [0.8, -0.012], [0.83, -0.002], [0.86, -0.004]].map(([r, y]) => new THREE.Vector2(r, y)), 56);
    inner.rotateX(Math.PI / 2);
    const pipe = new THREE.CylinderGeometry(0.79, 0.79, L, 48, 1, true);
    pipe.rotateX(Math.PI / 2);
    pipe.translate(0, 0, -L / 2 - 0.02);
    const soot = new THREE.CircleGeometry(0.8, 32);
    soot.translate(0, 0, -L);
    return { outer, inner, pipe, soot };
  }, [look.shape]);

  const mats = useMemo(() => ({
    outer: mat(look.finish),
    inner: mat(look.inner ?? (look.finish === "carbon" ? "titanium" : look.finish)),
    pipe: new THREE.MeshStandardMaterial({ color: "#ffffff", map: pipeTexture(), metalness: 0.3, roughness: 0.7, envMapIntensity: 0.05, side: THREE.BackSide }),
    bezel: new THREE.MeshStandardMaterial({ color: "#0a0a0b", metalness: 0.1, roughness: 0.62 }),
    soot: new THREE.MeshStandardMaterial({ color: "#030303", roughness: 1, side: THREE.DoubleSide }),
  }), [look.finish, look.inner]);

  // the aftermarket system replaces the factory tips: a black outlet surround hides the factory
  // tip bezels (part of the body mesh) behind the new tips, with a hole for each pipe
  const plates = useMemo(() => {
    if (!body) return [];
    return [-1, 1].map((sd) => {
      const g = spots.map((t, i) => ({ t, i })).filter(({ t }) => Math.sign(t.x) === sd);
      if (!g.length) return null;
      const r = Math.max(...g.map(({ t }) => Math.max(t.rx, t.ry)));
      const x0 = Math.min(...g.map(({ t }) => t.x - t.rx)) - r * 0.45, x1 = Math.max(...g.map(({ t }) => t.x + t.rx)) + r * 0.45;
      const y0 = Math.min(...g.map(({ t }) => t.y - t.ry)) - r * 0.4, y1 = Math.max(...g.map(({ t }) => t.y + t.ry)) + r * 0.4;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0, rr = Math.min(h, w) * 0.28;
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 + rr, -h / 2); sh.lineTo(w / 2 - rr, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr); sh.lineTo(w / 2, h / 2 - rr); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2); sh.lineTo(-w / 2 + rr, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr); sh.lineTo(-w / 2, -h / 2 + rr); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
      for (const { t } of g) { const hole = new THREE.Path(); hole.absellipse(t.x - cx, t.y - cy, t.rx * 0.84, t.ry * 0.84, 0, Math.PI * 2, true); sh.holes.push(hole); }
      const geom = new THREE.ExtrudeGeometry(sh, { depth: 0.02, curveSegments: 32, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
      const face = Math.max(...g.map(({ i }) => snap[i] ?? spots[i].z));
      const zTip = Math.min(...g.map(({ i }) => zOf(i)));
      return { geom, pos: [cx, cy, Math.min(face + 0.004, zTip - 0.012) - 0.02] as [number, number, number] };
    }).filter(Boolean) as { geom: THREE.ExtrudeGeometry; pos: [number, number, number] }[];
  }, [spots, snap, body]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <group ref={gRef}>
      {plates.map((p, k) => <mesh key={`b${k}`} geometry={p.geom} material={mats.bezel} position={p.pos} />)}
      {spots.map((t, i) => (
        <group key={i} position={[t.x, t.y, zOf(i)]} scale={[t.rx, t.ry, 1]}>
          <mesh geometry={geo.outer} material={mats.outer} castShadow />
          <mesh geometry={geo.inner} material={mats.inner} />
          <mesh geometry={geo.pipe} material={mats.pipe} />
          <mesh geometry={geo.soot} material={mats.soot} />
        </group>
      ))}
    </group>
  );
}
