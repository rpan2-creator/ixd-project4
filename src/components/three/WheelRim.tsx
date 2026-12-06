"use client";
import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import type { Finish } from "@/lib/catalog";

/* A real, scanned/modelled rim (GLB) fitted into Wheel3D's frame:
   axle = +X, outer face at +X, rim diameter = `dia` inches. Tyres and brakes inside the
   source model are removed — Wheel3D draws its own so every wheel shares one tyre/brake look. */

export type WheelModelRow = { wheel_id: string; glb_url: string; analysis?: { flip?: boolean; keepTire?: boolean; scale?: number } | null; title?: string; author?: string; license?: string };

const TIRE_RE = /(tire|tyre|rubber|reifen|pneu|tread|sidewall|gomma|michelin|pirelli|toyo|nankang|yokohama|bridgestone|continental|falken|nitto|hankook)/i;
const BRAKE_RE = /(brake|disc\b|disk|rotor|caliper|pad\b|bremse|hub_?carrier)/i;
const JUNK_RE = /(ground|plane\b|floor|shadow|backdrop)/i;

let cache: Promise<Record<string, WheelModelRow>> | null = null;
export function useWheelModels() {
  const [m, setM] = useState<Record<string, WheelModelRow>>({});
  useEffect(() => {
    cache ??= fetch("/api/wheel-models").then((r) => r.json()).then((j) => j.models ?? {}).catch(() => ({}));
    cache.then(setM);
  }, []);
  return m;
}

const matsOf = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material : [m.material]);
const tris = (m: THREE.Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position?.count ?? 0) / 3;

export function WheelRim({ url, dia, width, finish, flip = false, onKeepTire }: { url: string; dia: number; width: number; finish: Finish; flip?: boolean; onKeepTire?: (keep: boolean) => void }) {
  const { scene } = useGLTF(url, "/draco/", true);

  const prepared = useMemo(() => {
    const root = scene.clone(true);
    root.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry) meshes.push(m);
    });
    const boxOf = (list: THREE.Mesh[]) => {
      const b = new THREE.Box3();
      for (const m of list) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        b.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld));
      }
      return b;
    };
    // drop junk and brakes (by name)
    for (const m of meshes) {
      const nm = `${m.name} ${m.parent?.name ?? ""} ${matsOf(m).map((x) => x?.name).join(" ")}`;
      if (JUNK_RE.test(nm) || BRAKE_RE.test(nm)) m.visible = false;
    }
    let vis = meshes.filter((m) => m.visible);
    let all = boxOf(vis);
    let S = all.getSize(new THREE.Vector3());
    const axis = S.x <= S.y && S.x <= S.z ? "x" : S.y <= S.z ? "y" : "z";
    const radAxes = (["x", "y", "z"] as const).filter((k) => k !== axis);
    // two wheels side by side in one file → keep the first
    const [ra, rb] = radAxes;
    const long = S[ra] / S[rb] > 1.35 ? ra : S[rb] / S[ra] > 1.35 ? rb : null;
    if (long) {
      const mid = (all.min[long] + all.max[long]) / 2;
      for (const m of vis) if (boxOf([m]).getCenter(new THREE.Vector3())[long] > mid) m.visible = false;
      vis = meshes.filter((m) => m.visible);
      all = boxOf(vis);
      S = all.getSize(new THREE.Vector3());
    }
    const radial = (b: THREE.Box3) => {
      const s = b.getSize(new THREE.Vector3());
      return Math.max(s[ra], s[rb]);
    };
    // tyre: named so by its material, or the outermost ring clearly bigger than everything else
    let tyreFound = false;
    for (const m of vis) {
      if (TIRE_RE.test(matsOf(m).map((x) => x?.name).join(" ")) || /(^|_)(tyre|tire|tread|rubber)/i.test(m.name.replace(/^.*?_/, ""))) {
        m.visible = false;
        tyreFound = true;
      }
    }
    vis = meshes.filter((m) => m.visible);
    if (vis.length > 1) {
      const sized = vis.map((m) => ({ m, r: radial(boxOf([m])) })).sort((p, q) => q.r - p.r);
      const rest = sized.filter((x) => x.r < sized[0].r * 0.995);
      if (rest.length && sized[0].r > rest[0].r * 1.08) {
        for (const x of sized) if (x.r > rest[0].r * 1.08) x.m.visible = false;
        tyreFound = true;
      }
    }
    vis = meshes.filter((m) => m.visible);
    if (!vis.length) vis = meshes.filter((m) => !BRAKE_RE.test(m.name));
    // a single fused mesh with a texture usually includes its own tyre → keep it and size to the tyre
    const keepTire = !tyreFound && vis.length <= 2 && vis.every((m) => !!(matsOf(m)[0] as THREE.MeshStandardMaterial)?.map);
    const box = boxOf(vis);
    const C = box.getCenter(new THREE.Vector3());
    const D = radial(box);

    // which side is the face? spokes put more geometry toward the outer face
    let acc = 0;
    let n = 0;
    const v = new THREE.Vector3();
    for (const m of vis) {
      const p = m.geometry.attributes.position;
      const step = Math.max(1, Math.floor(p.count / 4000));
      for (let i = 0; i < p.count; i += step) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        acc += v[axis] - C[axis];
        n++;
      }
    }
    let sign = acc / Math.max(1, n) >= 0 ? 1 : -1;
    if (flip) sign = -sign;
    const from = new THREE.Vector3(axis === "x" ? sign : 0, axis === "y" ? sign : 0, axis === "z" ? sign : 0);
    const q = new THREE.Quaternion().setFromUnitVectors(from, new THREE.Vector3(1, 0, 0));

    // finish: recolour the dominant rim materials (keep small parts like caps, nuts, logos)
    const share = new Map<THREE.Material, number>();
    let total = 0;
    for (const m of vis) for (const mt of matsOf(m)) {
      share.set(mt, (share.get(mt) ?? 0) + tris(m));
      total += tris(m);
    }
    const recolor = new Map<THREE.Material, THREE.Material>();
    for (const [mt, t] of share) {
      if (keepTire || t / total < 0.12) continue;
      const src = mt as THREE.MeshStandardMaterial;
      const hsl = { h: 0, s: 0, l: 0 };
      src.color?.getHSL(hsl);
      if (hsl.l < 0.06 && (src.metalness ?? 0) < 0.3 && (src.roughness ?? 1) >= 0.45) continue; // black rubber-ish bits (glossy black is the rim's own paint: it takes the finish)
      const c = new THREE.MeshPhysicalMaterial();
      if (src.isMeshStandardMaterial) THREE.MeshStandardMaterial.prototype.copy.call(c, src);
      c.map = null;
      c.transparent = false;
      c.opacity = 1;
      c.clearcoat = 0.6;
      c.clearcoatRoughness = 0.12;
      recolor.set(mt, c);
    }
    for (const m of vis) {
      m.castShadow = true;
      m.material = Array.isArray(m.material) ? m.material.map((x) => recolor.get(x) ?? x) : recolor.get(m.material) ?? m.material;
    }
    // detach from source transforms into a clean group
    const holder = new THREE.Group();
    for (const m of vis) {
      const clone = new THREE.Mesh(m.geometry, m.material);
      clone.applyMatrix4(m.matrixWorld);
      clone.castShadow = true;
      holder.add(clone);
    }
    const halfW = (axis === "x" ? box.max.x - box.min.x : axis === "y" ? box.max.y - box.min.y : box.max.z - box.min.z) / 2;
    return { holder, C, D, q, halfW, keepTire, mats: [...recolor.values()] as THREE.MeshPhysicalMaterial[] };
  }, [scene, flip]);

  useEffect(() => onKeepTire?.(prepared.keepTire), [prepared.keepTire, onKeepTire]);
  useEffect(() => {
    for (const m of prepared.mats) {
      m.color.set(finish.hex);
      m.metalness = finish.metal;
      m.roughness = finish.rough;
      m.needsUpdate = true;
    }
  }, [prepared, finish]);

  // rim diameter: the outer lip is ~1 inch over nominal (or the whole tyre when the model keeps its own)
  const s = prepared.keepTire ? (0.356 * 2) / prepared.D : ((dia + 1) * 0.0254) / prepared.D;
  // put the rim's outer face just inside the tyre sidewall plane
  const x = width / 2 - prepared.halfW * s + 0.004;
  return (
    <group position={[x, 0, 0]} quaternion={prepared.q} scale={s}>
      <primitive object={prepared.holder} position={[-prepared.C.x, -prepared.C.y, -prepared.C.z]} />
    </group>
  );
}
