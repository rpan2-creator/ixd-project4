"use client";
import { useMemo } from "react";
import * as THREE from "three";
import type { AeroFit } from "./analyze";

/* Aftermarket exhaust tips, drawn into this car's own tip openings (found by analyzeCar). */

let tiTex: THREE.CanvasTexture | null = null;
function titaniumTexture() {
  if (tiTex || typeof document === "undefined") return tiTex;
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  // heat-blued titanium: straw → gold → violet → blue toward the outlet
  gr.addColorStop(0, "#9da3ab"); gr.addColorStop(0.35, "#c9a86a"); gr.addColorStop(0.55, "#8a5bb0"); gr.addColorStop(0.75, "#3f5fc0"); gr.addColorStop(1, "#6fa0d8");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  tiTex = new THREE.CanvasTexture(c);
  tiTex.colorSpace = THREE.SRGBColorSpace;
  return tiTex;
}

export type TipStyle = "polished" | "black" | "titanium" | "carbon";

/** where a car's factory tips are, for files whose tips can't be found in the mesh (modelled as flat decals) */
const LAYOUTS: Record<string, "center-quad"> = { "2e8fa3f002974a689cacefbf341de651": "center-quad" }; // Corvette Z06
export const tipLayoutFor = (url: string) => Object.entries(LAYOUTS).find(([k]) => url.includes(k))?.[1];

export function ExhaustTips({ fit, style, slash, quad, layout, height }: { fit: AeroFit; style: TipStyle; slash?: boolean; quad?: boolean; layout?: "center-quad"; height?: number }) {
  const spots = useMemo(() => {
    if (fit.tips?.length) return fit.tips;
    if (layout === "center-quad" && height) {
      const y = height * 0.35, z = fit.rear - 0.045, r = 0.048;
      return [-0.17, -0.06, 0.06, 0.17].map((x) => ({ x, y, z, rx: r, ry: r }));
    }
    // no openings found (hidden or exotic tips): a pair of tips at the lower bumper corners
    const x = Math.max(0.28, fit.diffHalf * 0.72), y = fit.diffY + 0.07, z = fit.rear - 0.02;
    const r = 0.045;
    return quad
      ? [-x - 0.06, -x + 0.06, x - 0.06, x + 0.06].map((xx) => ({ x: xx, y, z, rx: r, ry: r }))
      : [-x, x].map((xx) => ({ x: xx, y, z, rx: r * 1.15, ry: r * 1.15 }));
  }, [fit, quad, layout, height]);

  const geo = useMemo(() => {
    // double-wall tip with a rolled lip (radius 1 → scaled per opening), outlet at +Y before rotation
    const L = 0.11;
    const pts: [number, number][] = [[0.8, -L], [0.8, -0.004], [0.84, 0.006], [0.94, 0.012], [1.02, 0.008], [1.06, -0.004], [1.04, -0.02], [1.0, -L]];
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 48);
    if (slash) {
      // slash-cut: the outlet face is angled (longer at the bottom)
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -0.03) p.setY(i, y + p.getZ(i) * -0.05); }
      g.computeVertexNormals();
    }
    g.rotateX(Math.PI / 2); // outlet → +Z (rear)
    const inner = new THREE.CylinderGeometry(0.78, 0.78, 0.004, 40);
    inner.rotateX(Math.PI / 2);
    inner.translate(0, 0, -0.05);
    return { g, inner };
  }, [slash]);

  const mats = useMemo(() => {
    const m =
      style === "black" ? new THREE.MeshPhysicalMaterial({ color: "#16171a", metalness: 1, roughness: 0.2, clearcoat: 0.6 })
      : style === "titanium" ? new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: titaniumTexture(), metalness: 1, roughness: 0.22 })
      : style === "carbon" ? new THREE.MeshPhysicalMaterial({ color: "#1d1e22", metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 })
      : new THREE.MeshPhysicalMaterial({ color: "#f2f3f5", metalness: 1, roughness: 0.06 });
    m.side = THREE.DoubleSide;
    return { tip: m, soot: new THREE.MeshStandardMaterial({ color: "#050505", roughness: 1 }) };
  }, [style]);

  return (
    <group>
      {spots.map((t, i) => (
        <group key={i} position={[t.x, t.y, t.z + 0.028]} scale={[Math.max(0.04, t.rx * 1.06), Math.max(0.04, t.ry * 1.06), 1]}>
          <mesh geometry={geo.g} material={mats.tip} castShadow />
          <mesh geometry={geo.inner} material={mats.soot} />
        </group>
      ))}
    </group>
  );
}
