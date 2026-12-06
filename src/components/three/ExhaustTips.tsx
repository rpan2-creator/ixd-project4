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
  const m =
    f === "black" ? new THREE.MeshPhysicalMaterial({ color: "#121316", metalness: 1, roughness: 0.18, clearcoat: 0.7 })
    : f === "titanium" ? new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: titaniumTexture(), metalness: 1, roughness: 0.2 })
    : f === "carbon" ? new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: carbonTexture(), metalness: 0.2, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 })
    : f === "chrome" ? new THREE.MeshPhysicalMaterial({ color: "#f6f7f9", metalness: 1, roughness: 0.03 })
    : new THREE.MeshPhysicalMaterial({ color: "#d9dce1", metalness: 1, roughness: 0.12 });
  m.side = THREE.DoubleSide;
  return m;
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
      s = s.flatMap((t) => { const r = Math.min(t.ry, 0.05); const off = r * 1.12; return [{ ...t, x: t.x - off, rx: r, ry: r }, { ...t, x: t.x + off, rx: r, ry: r }]; });
    }
    if (look.count === 2 && s.length === 4) {
      // a dual system: one bigger tip per side, centred on each pair
      const L = s.filter((t) => t.x < 0), R = s.filter((t) => t.x >= 0);
      s = [L, R].filter((g) => g.length).map((g) => ({ x: g.reduce((a, t) => a + t.x, 0) / g.length, y: g[0].y, z: Math.max(...g.map((t) => t.z)), rx: Math.max(...g.map((t) => t.rx)) * 1.3, ry: Math.max(...g.map((t) => t.ry)) * 1.2 }));
    }
    return s.map((t, k) => {
      // the product's own tip size, but never smaller than the factory opening it has to cover,
      // and never so big it runs into its neighbour
      const gap = Math.min(9, ...s.filter((_, m) => m !== k).map((o) => Math.abs(o.x - t.x) * (Math.abs(o.y - t.y) < 0.05 ? 1 : 9)));
      const factory = Math.max(t.rx, t.ry);
      const want = look.dia ? Math.max(look.dia / 2, factory * 1.04) : Math.max(0.04, factory * 1.08);
      const r = Math.min(want, gap * 0.49, 0.075);
      const oval = look.shape === "oval" || t.rx / Math.max(0.001, t.ry) > 1.5;
      return { ...t, rx: oval ? Math.max(r, t.rx * 1.06) : r, ry: oval ? Math.max(r * 0.62, t.ry * 1.06) : r };
    });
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

  const geo = useMemo(() => {
    const L = 0.13;
    const lip = look.shape === "rolled" ? [[0.84, 0.0], [0.92, 0.014], [1.03, 0.012], [1.07, -0.002], [1.05, -0.018]] : look.shape === "akra" ? [[0.86, 0.0], [0.9, 0.004], [1.0, 0.004], [1.04, -0.004]] : [[0.86, 0.0], [0.95, 0.006], [1.02, 0.004], [1.04, -0.006]];
    const pts: [number, number][] = [[0.84, -L], ...(lip as [number, number][]), [1.03, -L]];
    const outer = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 56);
    if (look.shape === "slash") {
      const p = outer.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -0.04) p.setY(i, y - 0.06 + (p.getZ(i) + 1) * 0.035); }
      outer.computeVertexNormals();
    }
    outer.rotateX(Math.PI / 2);
    // inner liner (Akrapovič / Capristo: titanium inner inside a carbon sleeve; others: double wall)
    const inner = new THREE.LatheGeometry([[0.7, -L], [0.7, -0.012], [0.76, -0.004], [0.8, -0.014], [0.8, -L]].map(([r, y]) => new THREE.Vector2(r, y)), 48);
    inner.rotateX(Math.PI / 2);
    const soot = new THREE.CircleGeometry(0.7, 32);
    soot.translate(0, 0, -0.06);
    return { outer, inner, soot };
  }, [look.shape]);

  const mats = useMemo(() => ({ outer: mat(look.finish), inner: mat(look.inner ?? (look.finish === "carbon" ? "titanium" : look.finish)), soot: new THREE.MeshStandardMaterial({ color: "#040404", roughness: 1, side: THREE.DoubleSide }) }), [look.finish, look.inner]);

  return (
    <group ref={gRef}>
      {spots.map((t, i) => (
        <group key={i} position={[t.x, t.y, Math.max(t.z + look.protrude, Math.min((snap[i] ?? -99) + 0.015, t.z + 0.07))]} scale={[t.rx, t.ry, 1]}>
          <mesh geometry={geo.outer} material={mats.outer} castShadow />
          <mesh geometry={geo.inner} material={mats.inner} />
          <mesh geometry={geo.soot} material={mats.soot} />
        </group>
      ))}
    </group>
  );
}
