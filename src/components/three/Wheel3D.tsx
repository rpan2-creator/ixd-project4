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

// polar helper: point at radius r and angle a (0 = up)
const P = (r: number, a: number) => new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);

function spokeShapes(design: RimDesign, r: number, hub: number): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  const quad = (a0: number, a1: number, b0: number, b1: number, rIn = hub, rOut = r) => {
    const s = new THREE.Shape();
    const p = [P(rIn, a0), P(rOut, b0), P(rOut, b1), P(rIn, a1)];
    s.moveTo(p[0].x, p[0].y);
    p.slice(1).forEach((q) => s.lineTo(q.x, q.y));
    s.closePath();
    shapes.push(s);
  };
  const ang = (w: number, rr: number) => w / rr; // width → angle
  const ring = (n: number, fn: (base: number) => void) => {
    for (let i = 0; i < n; i++) fn((i / n) * Math.PI * 2);
  };
  switch (design) {
    case "six":
      ring(6, (b) => quad(b - ang(0.026, hub), b + ang(0.026, hub), b - ang(0.042, r), b + ang(0.042, r)));
      break;
    case "five":
      ring(5, (b) => quad(b - ang(0.032, hub), b + ang(0.032, hub), b - ang(0.05, r), b + ang(0.05, r)));
      break;
    case "seven":
      ring(7, (b) => quad(b - ang(0.022, hub), b + ang(0.022, hub), b - ang(0.032, r), b + ang(0.032, r)));
      break;
    case "multi10":
      ring(10, (b) => quad(b - ang(0.011, hub), b + ang(0.011, hub), b - ang(0.016, r), b + ang(0.016, r)));
      break;
    case "twin5":
      ring(5, (b) => {
        quad(b - ang(0.028, hub), b - ang(0.006, hub), b - ang(0.05, r), b - ang(0.022, r));
        quad(b + ang(0.006, hub), b + ang(0.028, hub), b + ang(0.022, r), b + ang(0.05, r));
      });
      break;
    case "mesh":
      ring(10, (b) => {
        const t = 0.32;
        quad(b - ang(0.008, hub), b + ang(0.008, hub), b + t - ang(0.011, r), b + t + ang(0.011, r));
        quad(b - ang(0.008, hub), b + ang(0.008, hub), b - t - ang(0.011, r), b - t + ang(0.011, r));
      });
      break;
    case "split5":
      ring(5, (b) => {
        const mid = r * 0.55;
        quad(b - ang(0.02, hub), b + ang(0.02, hub), b - ang(0.02, mid), b + ang(0.02, mid), hub, mid + 0.004);
        quad(b - ang(0.018, mid), b, b - 0.26 - ang(0.014, r), b - 0.26 + ang(0.014, r), mid, r);
        quad(b, b + ang(0.018, mid), b + 0.26 - ang(0.014, r), b + 0.26 + ang(0.014, r), mid, r);
      });
      break;
    case "y5":
      ring(5, (b) => {
        const mid = r * 0.45;
        quad(b - ang(0.024, hub), b + ang(0.024, hub), b - ang(0.024, mid), b + ang(0.024, mid), hub, mid + 0.004);
        quad(b - ang(0.022, mid), b, b - 0.36 - ang(0.016, r), b - 0.36 + ang(0.016, r), mid, r);
        quad(b, b + ang(0.022, mid), b + 0.36 - ang(0.016, r), b + 0.36 + ang(0.016, r), mid, r);
      });
      break;
  }
  return shapes;
}

export function Wheel3D({
  dia,
  width = 0.255,
  design,
  finish,
  caliper,
  bbk,
  rimModel,
}: {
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
  }, [design, dia, finish.id]);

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
    const spokes = spokeShapes(design, rimR * 0.93, 0.07).map((s) => {
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 2, curveSegments: 2 });
      g.rotateY(Math.PI / 2);
      return g;
    });
    const lip = new THREE.TorusGeometry(rimR * 0.985, 0.011, 12, 96);
    lip.rotateY(Math.PI / 2);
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
    return { tire, barrel, spokes, lip, hub, cap, nut, disc, cal, discR };
  }, [rimR, W, design, bbk]);

  const mats = useMemo(() => {
    const face = new THREE.MeshPhysicalMaterial({ color: finish.hex, metalness: finish.metal, roughness: finish.rough, clearcoat: 0.6, clearcoatRoughness: 0.15 });
    const lip = finish.lip ? new THREE.MeshPhysicalMaterial({ color: finish.lip, metalness: 1, roughness: 0.12 }) : face;
    return {
      face,
      lip,
      barrel: new THREE.MeshStandardMaterial({ color: new THREE.Color(finish.hex).multiplyScalar(0.55), metalness: 0.7, roughness: 0.5 }),
      tire: new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.92, metalness: 0 }),
      disc: new THREE.MeshStandardMaterial({ color: "#7c7f86", metalness: 0.9, roughness: 0.38 }),
      cal: new THREE.MeshPhysicalMaterial({ color: caliper, metalness: 0.2, roughness: 0.3, clearcoat: 1 }),
      nut: new THREE.MeshStandardMaterial({ color: "#c9ccd1", metalness: 1, roughness: 0.2 }),
      cap: new THREE.MeshStandardMaterial({ color: "#111", metalness: 0.5, roughness: 0.3 }),
    };
  }, [finish, caliper]);

  const procRim = (
    <group>
      <mesh geometry={geo.barrel} material={mats.barrel} />
      <mesh geometry={geo.lip} material={mats.lip} position={[face + 0.012, 0, 0]} />
      {geo.spokes.map((g, i) => <mesh key={i} geometry={g} material={mats.face} position={[face - 0.02, 0, 0]} castShadow />)}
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
      {/* brake (static, doesn't spin) */}
      <mesh geometry={geo.disc} material={mats.disc} position={[-0.02, 0, 0]} />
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
