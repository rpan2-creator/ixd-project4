"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { MutableRefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/* Cinematic reveal: a cloth draped over the car's real silhouette (raycast against the body),
   pulled off front-to-back as `progress` goes 0 → 1. Plus neon light tubes overhead. */

function findCar(scene: THREE.Scene) {
  let car: THREE.Object3D | null = null;
  scene.traverse((o) => {
    if (!car && o.userData?.isCar) car = o;
  });
  return car as THREE.Object3D | null;
}

const NX = 110; // along length (z)
const NZ = 60; // across width (x)

export function Cloth({ progress, onReady }: { progress: MutableRefObject<number>; onReady?: () => void }) {
  const { scene } = useThree();
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const base = useRef<Float32Array | null>(null);
  const meta = useRef({ zmin: 0, len: 1 });
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#3a3b40", roughness: 0.62, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color("#c9ccd6"), side: THREE.DoubleSide, transparent: true }),
    [],
  );
  const tries = useRef(0);

  useFrame((state) => {
    if (!geo) {
      if (tries.current++ % 15 !== 0) return;
      const car = findCar(scene);
      if (!car) return;
      car.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = [];
      car.traverseVisible((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
      if (meshes.length < 3) return;
      const box = new THREE.Box3();
      for (const m of meshes) box.expandByObject(m);
      if (box.isEmpty()) return;
      const pad = 0.55;
      const x0 = box.min.x - pad, x1 = box.max.x + pad, z0 = box.min.z - pad, z1 = box.max.z + pad;
      const top = box.max.y + 1;
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      const H = new Float32Array((NX + 1) * (NZ + 1)).fill(-1);
      for (let i = 0; i <= NX; i++)
        for (let j = 0; j <= NZ; j++) {
          const z = z0 + ((z1 - z0) * i) / NX;
          const x = x0 + ((x1 - x0) * j) / NZ;
          ray.set(new THREE.Vector3(x, top, z), down);
          const hit = ray.intersectObjects(meshes, false)[0];
          if (hit && hit.point.y > 0.08) H[i * (NZ + 1) + j] = hit.point.y + 0.04;
        }
      // drape: off the body the cloth falls away to the floor
      const step = (x1 - x0) / NZ;
      const filled = H.map((v) => (v < 0 ? 0 : v));
      for (let pass = 0; pass < 60; pass++)
        for (let i = 0; i <= NX; i++)
          for (let j = 0; j <= NZ; j++) {
            const k = i * (NZ + 1) + j;
            if (H[k] >= 0) continue;
            let mx = 0;
            for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const a = i + di, b = j + dj;
              if (a < 0 || b < 0 || a > NX || b > NZ) continue;
              mx = Math.max(mx, filled[a * (NZ + 1) + b]);
            }
            filled[k] = Math.max(0.01, mx - step * 1.35);
          }
      // soften: cloth bridges small gaps (wheel arches, mirrors)
      for (let pass = 0; pass < 2; pass++)
        for (let i = 1; i < NX; i++)
          for (let j = 1; j < NZ; j++) {
            const k = i * (NZ + 1) + j;
            const avg = (filled[k - 1] + filled[k + 1] + filled[k - NZ - 1] + filled[k + NZ + 1]) / 4;
            filled[k] = Math.max(filled[k], avg * 0.98);
          }
      const g = new THREE.PlaneGeometry(1, 1, NZ, NX);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= NX; i++)
        for (let j = 0; j <= NZ; j++) {
          const k = i * (NZ + 1) + j;
          const x = x0 + ((x1 - x0) * j) / NZ;
          const z = z0 + ((z1 - z0) * i) / NX;
          const wrinkle = Math.sin(x * 9 + z * 3) * 0.006 + Math.sin(z * 13) * 0.004;
          pos.setXYZ(k, x, filled[k] + wrinkle, z);
        }
      g.computeVertexNormals();
      base.current = new Float32Array(pos.array as Float32Array);
      meta.current = { zmin: z0, len: z1 - z0 };
      setGeo(g);
      onReady?.();
      return;
    }
    const p = progress.current;
    const t = state.clock.elapsedTime;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const b = base.current!;
    const { zmin, len } = meta.current;
    for (let k = 0; k < pos.count; k++) {
      const x = b[k * 3], y = b[k * 3 + 1], z = b[k * 3 + 2];
      const d = ((z - zmin) / len) * 0.4;
      const l = Math.min(1, Math.max(0, (p - d) / 0.6));
      const e = l * l * (3 - 2 * l);
      const flutter = Math.sin(t * 7 + x * 4 + z * 2.5) * 0.06 * e;
      const breathe = p === 0 ? Math.sin(t * 1.3 + x * 2 + z) * 0.003 : 0;
      pos.setXYZ(k, x + (Math.sin(z * 2 + t) * 0.3 + 0.9) * e, y + e * (3.4 + Math.sin(x * 3 + t * 2) * 0.5) * (1 - e * 0.25) + flutter + breathe, z + e * e * 4.6 + flutter);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    mat.opacity = 1 - Math.min(1, Math.max(0, (p - 0.78) / 0.22));
  });

  if (!geo) return null;
  return <mesh geometry={geo} material={mat} castShadow receiveShadow visible={progress.current < 0.999} />;
}

/** Crossed neon tubes, haze and headlight beams — the dark-garage look of the reference.
 *  `lit` drives each tube 0→1 (with an ignition flicker); undefined = all on. */
export function NeonTubes({ lit }: { lit?: MutableRefObject<number[]> }) {
  const tubes: { p: [number, number, number]; r: [number, number, number]; l: number }[] = [
    { p: [2.6, 2.7, 3.6], r: [0.15, 0.7, Math.PI / 2 - 0.42], l: 7.5 },
    { p: [3.1, 2.9, 3.2], r: [-0.1, 0.75, Math.PI / 2 + 0.62], l: 5.2 },
    { p: [-3.4, 3.4, 4.6], r: [0.05, -0.6, Math.PI / 2 + 0.18], l: 6.4 },
  ];
  const mats = useMemo(() => tubes.map(() => ({ core: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true }), glows: [0.07, 0.16, 0.34].map((r, i) => ({ r, base: [0.22, 0.09, 0.04][i], m: new THREE.MeshBasicMaterial({ color: "#dfeaff", transparent: true, opacity: [0.22, 0.09, 0.04][i], blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }) })) })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const haze = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(220,230,255,0.55)");
    gr.addColorStop(1, "rgba(220,230,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useFrame(({ clock }) => {
    tubes.forEach((_, i) => {
      let v = lit ? lit.current[i] ?? 0 : 1;
      if (v > 0 && v < 1) v = Math.random() < 0.35 ? v * 0.2 : v; // ignition flicker
      mats[i].core.opacity = v;
      for (const g of mats[i].glows) g.m.opacity = g.base * v * (0.95 + Math.sin(clock.elapsedTime * 3 + i) * 0.05);
      if (lights.current[i]) lights.current[i]!.intensity = 9 * v;
    });
  });
  const on = lit ? Math.max(...lit.current) : 1;
  return (
    <group>
      {tubes.map((t, i) => (
        <group key={i} position={t.p} rotation={t.r}>
          <mesh material={mats[i].core}><cylinderGeometry args={[0.028, 0.028, t.l, 12]} /></mesh>
          {mats[i].glows.map((g) => (
            <mesh key={g.r} material={g.m}><cylinderGeometry args={[g.r, g.r, t.l * 1.01, 16]} /></mesh>
          ))}
          <pointLight ref={(el) => { lights.current[i] = el; }} intensity={9 * on} distance={11} decay={1.6} color="#e8f0ff" />
          <sprite scale={[5, 5, 1]}><spriteMaterial map={haze} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
        </group>
      ))}
      {/* low haze band across the floor */}
      <sprite position={[0, 0.6, 1.5]} scale={[16, 3, 1]}><spriteMaterial map={haze} transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <pointLight position={[3.4, 0.5, 0.5]} intensity={5} distance={7} color="#ff8a3c" />
      <spotLight position={[-5, 3.2, -6]} angle={0.5} penumbra={1} intensity={14} distance={16} color="#cfdcff" />
    </group>
  );
}

/** Headlight beams thrown on the floor ahead of the car. */
export function HeadBeams({ on = true }: { on?: boolean }) {
  const [a, b] = useMemo(() => { const x = new THREE.Object3D(); x.position.set(-1.3, 0, -9); const y = new THREE.Object3D(); y.position.set(1.3, 0, -9); return [x, y]; }, []);
  return (
    <group visible={on}>
      <primitive object={a} />
      <primitive object={b} />
      <spotLight position={[-0.72, 0.72, -2.15]} angle={0.42} penumbra={0.65} intensity={on ? 22 : 0} distance={14} color="#eef3ff" target={a} />
      <spotLight position={[0.72, 0.72, -2.15]} angle={0.42} penumbra={0.65} intensity={on ? 22 : 0} distance={14} color="#eef3ff" target={b} />
    </group>
  );
}

/** Switch the car's own headlights on while mounted. */
export function HeadlightsOn({ on = true }: { on?: boolean }) {
  const { scene } = useThree();
  const done = useRef<{ m: THREE.MeshStandardMaterial; e: THREE.Color; i: number }[]>([]);
  const tries = useRef(0);
  useFrame(() => {
    if (!on || done.current.length || tries.current++ % 20 !== 0) return;
    const car = findCar(scene);
    if (!car) return;
    const seen = new Set<THREE.Material>();
    car.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const sm = m as THREE.MeshStandardMaterial;
        if (sm?.userData?.isHead && !seen.has(sm)) {
          seen.add(sm);
          done.current.push({ m: sm, e: sm.emissive.clone(), i: sm.emissiveIntensity });
          sm.emissive = new THREE.Color("#eaf2ff");
          sm.emissiveIntensity = 2.6;
        }
      }
    });
  });
  useEffect(() => () => { for (const d of done.current) { d.m.emissive = d.e; d.m.emissiveIntensity = d.i; } }, []);
  return null;
}
