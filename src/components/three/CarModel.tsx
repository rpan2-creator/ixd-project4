"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { BuildConfig, caliperHex, heightDrop, paintFinish, paintHex, tintVlt } from "@/lib/build";
import { EXHAUST_TIPS, LEATHERS, TAILS, WHEELS } from "@/lib/catalog";
import { Aero } from "./Aero";
import { Wheel3D } from "./Wheel3D";
import { useWheelModels } from "./WheelRim";
import { carbonMaterial, gloss } from "./materials";

export const MODEL_URL = "/models/ferrari.glb";
const WHEEL_KEYS = ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"] as const;

type WheelSlot = { key: string; pos: THREE.Vector3; side: 1 | -1; front: boolean };

export function CarModel({ config, factoryHex = "#1e2a44" }: { config: BuildConfig; factoryHex?: string }) {
  const { scene } = useGLTF(MODEL_URL, "/draco/");
  const root = useMemo(() => {
    const r = scene.clone(true);
    r.userData.isCar = true;
    return r;
  }, [scene]);
  const wheelModels = useWheelModels();

  // ── one-time material setup
  const m = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({ color: factoryHex, metalness: 0.85, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#0b0d10", metalness: 0.2, roughness: 0, transparent: true, opacity: 0.45 });
    const chrome = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.08 });
    const dark = new THREE.MeshStandardMaterial({ color: "#1a1b1e", metalness: 0.3, roughness: 0.6 });
    const carbon = carbonMaterial(6);
    const black = gloss("#08080a");
    const badge = new THREE.MeshStandardMaterial({ color: "#2a2b2f", metalness: 0.8, roughness: 0.3 });
    const tails = new THREE.MeshPhysicalMaterial({ color: "#ff2a2a", metalness: 0.1, roughness: 0.1, transmission: 0, clearcoat: 1, emissive: "#550000", emissiveIntensity: 0.6 });
    const heads = new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0.2, roughness: 0, transparent: true, opacity: 0.35 });
    const leather = new THREE.MeshStandardMaterial({ color: "#8e1a16", roughness: 0.6, metalness: 0 });
    return { body, glass, chrome, dark, carbon, black, badge, tails, heads, leather };
  }, [factoryHex]);

  const [slots, setSlots] = useState<WheelSlot[]>([]);
  const aeroRef = useRef<THREE.Group>(null);
  const mainRef = useRef<THREE.Object3D | null>(null);
  const steerRef = useRef<THREE.Object3D | null>(null);
  const baseY = useRef({ main: 0, steer: 0 });
  const carbonMeshes = useRef<THREE.Mesh[]>([]);
  const stockWheelParts = useRef<THREE.Object3D[]>([]);
  const leatherMeshes = useRef<{ mesh: THREE.Mesh; orig: THREE.Material }[]>([]);

  useLayoutEffect(() => {
    root.updateMatrixWorld(true);
    carbonMeshes.current = [];
    leatherMeshes.current = [];
    stockWheelParts.current = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mn = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material)?.name ?? "";
        if (o.name === "body") mesh.material = m.body;
        else if (o.name === "glass") mesh.material = m.glass;
        else if (o.name === "chrome") mesh.material = m.chrome;
        else if (o.name === "lights_red") mesh.material = m.tails;
        else if (o.name === "lights") mesh.material = m.heads;
        else if (o.name === "leather" || o.name === "trim") {
          leatherMeshes.current.push({ mesh, orig: mesh.material as THREE.Material });
        }
        else if (o.name === "yellow_trim" || mn === "Ferrari_Yellow") mesh.material = m.badge; // de-brand badges
        else if (mn === "Carbon_Fiber" && !o.parent?.name.startsWith("steering")) carbonMeshes.current.push(mesh);
      }
    });
    mainRef.current = root.getObjectByName("main") ?? null;
    steerRef.current = root.getObjectByName("steering_wheel") ?? null;
    baseY.current = { main: mainRef.current?.position.y ?? 0, steer: steerRef.current?.position.y ?? 0 };
    setSlots(WHEEL_KEYS.map((k) => {
      const g = root.getObjectByName(k)!;
      g.children.forEach((c) => stockWheelParts.current.push(c));
      const p = new THREE.Vector3();
      g.getWorldPosition(p);
      return { key: k, pos: p, side: p.x > 0 ? 1 : -1, front: k.startsWith("wheel_f") } as WheelSlot;
    }));
  }, [root, m]);

  // ── apply config
  const wheel = config.wheel ? WHEELS.find((w) => w.id === config.wheel!.id) : undefined;
  useEffect(() => {
    const pf = paintFinish(config);
    m.body.color.set(paintHex(config, factoryHex));
    m.body.roughness = pf.rough;
    m.body.metalness = pf.metal;
    m.body.clearcoat = pf.clear;
    m.body.needsUpdate = true;
    const vlt = tintVlt(config);
    m.glass.opacity = vlt === null ? 0.45 : 0.55 + (1 - vlt / 100) * 0.42;
    m.glass.color.set(vlt === null ? "#1a1f26" : "#050607");
    const trimMat = config.aero.trim === "carbon" ? m.carbon : config.aero.trim === "black" ? m.black : m.dark;
    carbonMeshes.current.forEach((mesh) => (mesh.material = trimMat));
    stockWheelParts.current.forEach((o) => (o.visible = !wheel));
    const tip = EXHAUST_TIPS.find((x) => x.id === config.exhaust.tips) ?? EXHAUST_TIPS[0];
    m.chrome.color.set(tip.hex);
    m.chrome.metalness = tip.metal;
    m.chrome.roughness = tip.rough;
    m.tails.color.set(TAILS.find((x) => x.id === config.lighting.tails)?.hex ?? "#ff2a2a");
    m.tails.emissiveIntensity = config.lighting.tails === "stock" ? 0.6 : config.lighting.tails === "smoked" ? 0.25 : 0.08;
    m.heads.color.set(config.lighting.heads === "tinted" ? "#1a1c20" : "#ffffff");
    m.heads.opacity = config.lighting.heads === "tinted" ? 0.75 : 0.35;
    const lh = LEATHERS.find((x) => x.id === config.interior.leather)?.hex;
    if (lh) m.leather.color.set(lh);
    leatherMeshes.current.forEach(({ mesh, orig }) => (mesh.material = lh ? m.leather : orig));
  }, [config, m, factoryHex, wheel]);

  // ── animated ride height
  const target = heightDrop(config);
  const cur = useRef(0);
  useFrame((_, dt) => {
    cur.current += (target - cur.current) * Math.min(1, dt * 5);
    if (mainRef.current) mainRef.current.position.y = baseY.current.main - cur.current;
    if (steerRef.current) steerRef.current.position.y = baseY.current.steer - cur.current;
    if (aeroRef.current) aeroRef.current.position.y = -cur.current;
  });

  const finish = wheel?.finishes.find((f) => f.id === config.wheel?.finish) ?? wheel?.finishes[0];
  const cal = caliperHex(config);

  return (
    <group>
      <primitive object={root} />
      {wheel &&
        finish &&
        slots.map((s) => (
          <group key={s.key} position={s.pos} rotation={[0, s.side === 1 ? 0 : Math.PI, 0]}>
            <Wheel3D dia={config.wheel!.dia} width={s.key.startsWith("wheel_r") ? 0.29 : 0.255} design={wheel.design} finish={finish} caliper={cal} bbk={config.brakes.bbk} rimModel={wheelModels[wheel.id] ? { url: wheelModels[wheel.id].glb_url, flip: !!wheelModels[wheel.id].analysis?.flip } : undefined} />
          </group>
        ))}
      <group ref={aeroRef}>
        <Aero lip={config.aero.lip} skirts={config.aero.skirts} diffuser={config.aero.diffuser} wing={config.aero.wing} />
      </group>
    </group>
  );
}

useGLTF.preload(MODEL_URL, "/draco/");
