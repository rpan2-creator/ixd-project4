"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { AeroFit } from "./analyze";
import type { WingSpec } from "@/lib/aeroSpec";

/* Verus Engineering V1X swan-neck rear wing for the C8 Corvette, built to the product rather than
   from a generic wing recipe: a long-chord, high-camber single element in 2x2 twill carbon,
   machined black-anodised swan-neck uprights that hang the wing from its top surface, deck mounts
   that sit on the engine cover, vented carbon end plates and a Gurney flap. Sizes in metres. */

const SPAN = 1.85;
const CHORD = 0.34;

/** inverted cambered section (NACA-style camber line, flipped for downforce), closed loop TE → top → LE → bottom → TE */
function section(c: number, m = 0.075, p = 0.42, t = 0.115, n = 64) {
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos((i / n) * Math.PI)) / 2;
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = x < p ? (m / (p * p)) * (2 * p * x - x * x) : (m / ((1 - p) ** 2)) * (1 - 2 * p + 2 * p * x - x * x);
    const dyc = x < p ? ((2 * m) / (p * p)) * (p - x) : ((2 * m) / ((1 - p) ** 2)) * (p - x);
    const th = Math.atan(dyc);
    // camber points downward (suction side underneath)
    top.push([(x + yt * Math.sin(th)) * c, (-yc + yt * Math.cos(th)) * c]);
    bot.push([(x - yt * Math.sin(th)) * c, (-yc - yt * Math.cos(th)) * c]);
  }
  // loop: TE (top) → LE along the top, LE → TE along the bottom
  const loop = [...top.slice().reverse(), ...bot.slice(1)];
  return { loop, top };
}

/** straight loft of a closed 2D section (z, y) across x ∈ [-half, half] with smooth section normals and metre UVs */
function loft(loop: [number, number][], half: number) {
  const n = loop.length;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const nrm = loop.map((_, j) => {
    const a = loop[Math.max(0, j - 1)], b = loop[Math.min(n - 1, j + 1)];
    const dz = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dz, dy) || 1;
    return [dy / l, -dz / l] as const; // outward for a TE→top→LE→bottom loop
  });
  let arc = 0;
  const arcs = loop.map((p, j) => (j ? (arc += Math.hypot(p[0] - loop[j - 1][0], p[1] - loop[j - 1][1])) : 0));
  for (const x of [-half, half]) {
    loop.forEach(([z, y], j) => {
      pos.push(x, y, z);
      nor.push(0, nrm[j][1] * -1 * -1, 0); // placeholder, replaced below
      uv.push((x + half) * 0.9, arcs[j] * 0.9);
    });
  }
  // proper normals (y, z components)
  for (let k = 0; k < 2; k++) for (let j = 0; j < n; j++) {
    const i = (k * n + j) * 3;
    nor[i] = 0; nor[i + 1] = -nrm[j][1] * -1; nor[i + 2] = nrm[j][0] * -1;
  }
  for (let j = 0; j < n - 1; j++) {
    const a = j, b = j + 1, c = n + j, d = n + j + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // let three decide orientation consistency: recompute from geometry, keeps the section smooth (no shared seams across TE)
  g.computeVertexNormals();
  return g;
}

/** a flat outline (z, y) extruded across x, centred on x = 0 */
function slab(sh: THREE.Shape, depth: number, bevel = 0.002) {
  const g = new THREE.ExtrudeGeometry(sh, { depth, curveSegments: 24, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  return g;
}

function slot(cz: number, cy: number, len: number, w: number, ang: number) {
  const p = new THREE.Path();
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const pt = (u: number, v: number): [number, number] => [cz + u * ca - v * sa, cy + u * sa + v * ca];
  const r = w / 2, L = len / 2 - r;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; pts.push(pt(L + r * Math.cos(a), r * Math.sin(a))); }
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + (i / 8) * Math.PI; pts.push(pt(-L + r * Math.cos(a), r * Math.sin(a))); }
  pts.reverse();
  p.moveTo(...pts[0]);
  pts.slice(1).forEach((q) => p.lineTo(...q));
  p.closePath();
  return p;
}

export function VerusV1X({ s, f, mat }: { s: WingSpec; f: AeroFit; mat: THREE.Material }) {
  const aoa = s.aoa ?? 0.12;
  const half = Math.min(SPAN / 2, (f.deckHalf ?? 0.9) * 1.08);
  const zLE = f.deckZ - 0.16; // leading edge over the deck: the trailing edge lines up with the rear fascia
  const yW = f.deckY + (s.height ?? 0.3);
  const strutX = Math.min(0.42, half * 0.46);
  const zBase = zLE - 0.24;

  const ref = useRef<THREE.Group>(null);
  const scene = useThree((st) => st.scene);
  const [baseY, setBaseY] = useState<[number, number]>([f.deckY, f.deckY]);
  // stand the uprights on the engine cover actually under them (ray straight down onto the body)
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.updateWorldMatrix(true, false);
    const rc = new THREE.Raycaster();
    const mine = new Set<THREE.Object3D>();
    g.traverse((o) => mine.add(o));
    const ys = [strutX, -strutX].map((x) => {
      const from = g.localToWorld(new THREE.Vector3(x, f.deckY + 0.8, zBase));
      const to = g.localToWorld(new THREE.Vector3(x, f.deckY - 0.4, zBase));
      rc.set(from, to.clone().sub(from).normalize());
      rc.far = from.distanceTo(to);
      const hit = rc.intersectObject(scene, true).find((h) => (h.object as THREE.Mesh).isMesh && h.object.visible && !mine.has(h.object) && !(h.object.userData?.floor) && (h.object as THREE.Mesh).material && !((h.object as THREE.Mesh).material as THREE.Material).transparent);
      if (!hit) return f.deckY;
      const y = g.worldToLocal(hit.point.clone()).y;
      return y > f.deckY - 0.25 && y < f.deckY + 0.2 ? y : f.deckY;
    }) as [number, number];
    setBaseY(ys);
  }, [scene, strutX, zBase, f.deckY]);

  const mats = useMemo(() => ({
    alu: new THREE.MeshPhysicalMaterial({ color: "#16171a", metalness: 0.78, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.25 }),
    bolt: new THREE.MeshPhysicalMaterial({ color: "#aeb2b8", metalness: 1, roughness: 0.26 }),
  }), []);

  const geo = useMemo(() => {
    const { loop, top } = section(CHORD);
    const wing = loft(loop, half);
    // section caps (hidden behind the end plates, but keep the solid closed)
    const capShape = new THREE.Shape(loop.map(([z, y]) => new THREE.Vector2(z, y)));
    const cap = new THREE.ShapeGeometry(capShape, 1);
    cap.rotateY(-Math.PI / 2);
    // Gurney flap: 15 mm lip standing up off the trailing edge
    const gur = new THREE.Shape();
    gur.moveTo(-0.004, 0); gur.lineTo(0.0025, 0); gur.lineTo(0.0025, 0.016); gur.lineTo(-0.0005, 0.016); gur.lineTo(-0.004, 0.004); gur.closePath();
    const gurney = slab(gur, half * 2 - 0.01, 0.0006);
    // vented end plate (wing-local z, y): tall, rounded front, deep below the element
    const L = CHORD;
    const ep = new THREE.Shape();
    ep.moveTo(-0.03, -0.075);
    ep.lineTo(-0.045, 0.045);
    ep.quadraticCurveTo(-0.044, 0.062, -0.025, 0.064);
    ep.lineTo(L + 0.035, 0.1);
    ep.quadraticCurveTo(L + 0.05, 0.1, L + 0.05, 0.085);
    ep.lineTo(L + 0.04, -0.06);
    ep.quadraticCurveTo(L + 0.038, -0.078, L + 0.02, -0.08);
    ep.lineTo(-0.012, -0.09);
    ep.quadraticCurveTo(-0.028, -0.09, -0.03, -0.075);
    for (let k = 0; k < 3; k++) ep.holes.push(slot(L * 0.62 + k * 0.04, -0.045, 0.05, 0.009, 1.2));
    const plate = slab(ep, 0.006, 0.0015);
    // where the swan necks bolt to the wing's top skin
    const at = 0.3;
    const tp = top.reduce((b, q) => (Math.abs(q[0] - at * CHORD) < Math.abs(b[0] - at * CHORD) ? q : b), top[0]);
    return { wing, cap, gurney, plate, attach: tp as [number, number] };
  }, [half]);

  // wing-local (z, y) → deck-group (z, y), wing rotated nose-down by -aoa about its leading edge
  const toGroup = (z: number, y: number): [number, number] => [zLE + z * Math.cos(aoa) - y * Math.sin(aoa), yW + y * Math.cos(aoa) + z * Math.sin(aoa)];

  const necks = useMemo(() => {
    const [az, ay] = toGroup(geo.attach[0], geo.attach[1] + 0.006);
    return baseY.map((by) => {
      // machined upright, as Verus cut it: a pocketed triangular foot on the deck mount, then a
      // slim swan neck that leans back, arcs over the leading edge and comes down onto the top skin
      const n0 = new THREE.Vector2(zBase + 0.02, by + 0.14);
      const ctrl = [
        n0,
        new THREE.Vector2(zBase + 0.045, ay - 0.02),
        new THREE.Vector2(zBase + 0.1, ay + 0.07),
        new THREE.Vector2(az - 0.03, ay + 0.088),
        new THREE.Vector2(az + 0.005, ay + 0.052),
        new THREE.Vector2(az + 0.012, ay + 0.004),
      ];
      const curve = new THREE.SplineCurve(ctrl);
      const N = 90;
      const pts = curve.getSpacedPoints(N);
      const width = (t: number) => (t < 0.85 ? 0.046 : 0.046 + ((t - 0.85) / 0.15) * 0.014);
      const left: THREE.Vector2[] = [], right: THREE.Vector2[] = [];
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)];
        const t = new THREE.Vector2().subVectors(b, a).normalize();
        const nrm = new THREE.Vector2(-t.y, t.x);
        const w = width(i / N) / 2;
        left.push(p.clone().addScaledVector(nrm, w)); // front side at the root
        right.push(p.clone().addScaledVector(nrm, -w)); // rear side at the root
      });
      const footF = new THREE.Vector2(zBase - 0.11, by - 0.004), footR = new THREE.Vector2(zBase + 0.11, by - 0.004);
      const sh = new THREE.Shape([footR, ...right, ...left.reverse(), footF]);
      const tri = (q: [number, number][]) => { const h = new THREE.Path(); h.moveTo(zBase + q[0][0], by + q[0][1]); q.slice(1).forEach(([z, y]) => h.lineTo(zBase + z, by + y)); h.closePath(); return h; };
      sh.holes.push(tri([[-0.07, 0.024], [-0.02, 0.09], [-0.006, 0.024]]), tri([[0.008, 0.024], [0.004, 0.097], [0.074, 0.024]]));
      return slab(sh, 0.016, 0.003);
    });
  }, [baseY, geo.attach, zBase, aoa, yW, zLE]); // eslint-disable-line react-hooks/exhaustive-deps

  const [az, ay] = toGroup(geo.attach[0], geo.attach[1]);
  const flange = useMemo(() => new THREE.BoxGeometry(0.03, 0.007, 0.11), []);
  const foot = useMemo(() => new THREE.BoxGeometry(0.06, 0.014, 0.24), []);
  const boltG = useMemo(() => new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 6), []);

  return (
    <group ref={ref}>
      {/* wing element, end plates and Gurney flap, pitched to its angle of attack */}
      <group position={[0, yW, zLE]} rotation={[-aoa, 0, 0]}>
        <mesh geometry={geo.wing} material={mat} castShadow receiveShadow />
        <mesh geometry={geo.cap} material={mat} position={[half, 0, 0]} />
        <mesh geometry={geo.cap} material={mat} position={[-half, 0, 0]} />
        <mesh geometry={geo.gurney} material={mats.alu} position={[0, 0, CHORD - 0.002]} />
        <mesh geometry={geo.plate} material={mat} position={[half + 0.004, 0, 0]} castShadow />
        <mesh geometry={geo.plate} material={mat} position={[-half - 0.004, 0, 0]} castShadow />
        {/* end-plate fasteners */}
        {[-1, 1].map((sd) => [0.06, 0.16, 0.26].map((z) => (
          <mesh key={`${sd}${z}`} geometry={boltG} material={mats.bolt} position={[sd * (half + 0.009), -0.012 - z * 0.06, z]} rotation={[0, 0, Math.PI / 2]} />
        )))}
      </group>
      {/* swan-neck uprights, deck mounts and top flanges */}
      {[strutX, -strutX].map((x, i) => (
        <group key={x}>
          <mesh geometry={necks[i]} material={mats.alu} position={[x, 0, 0]} castShadow />
          <mesh geometry={foot} material={mats.alu} position={[x, baseY[i] + 0.002, zBase]} castShadow />
          {[-0.07, 0, 0.07].map((dz) => <mesh key={dz} geometry={boltG} material={mats.bolt} position={[x, baseY[i] + 0.012, zBase + dz * 1.4]} />)}
          <group position={[x, ay, az]} rotation={[-aoa, 0, 0]}>
            <mesh geometry={flange} material={mats.alu} position={[0, 0.004, 0]} />
            {[-0.035, 0, 0.035].map((dz) => <mesh key={dz} geometry={boltG} material={mats.bolt} position={[0, 0.009, dz]} />)}
          </group>
        </group>
      ))}
    </group>
  );
}
