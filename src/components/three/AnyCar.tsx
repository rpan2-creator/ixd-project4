"use client";
import { specsFromConfig } from "@/lib/aeroSpec";
import { CARBON_PARTS } from "@/lib/power";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BuildConfig, caliperHex, heightDrop, paintFinish, paintHex, tintVlt } from "@/lib/build";
import { AERO_PRODUCTS, EXHAUST_TIPS, LEATHERS, TAILS, WHEELS } from "@/lib/catalog";
import type { ModelAnalysis } from "@/lib/models";
import { Aero } from "./Aero";
import { CarAnalysis, analyzeCar } from "./analyze";
import { Wheel3D } from "./Wheel3D";
import { ExhaustTips, tipLayoutFor } from "./ExhaustTips";
import { exhaustLook } from "@/lib/exhaustSpec";
import { useWheelLook, withNameHints, type WheelLook } from "@/lib/wheelPhoto";
import type { Finish } from "@/lib/catalog";

/** the photo's colour as a wheel finish: bright = machined / silver, dark = gloss black, warm = bronze / gold */
function lookFinish(l: WheelLook, base: Finish): Finish {
  const dark = l.lum < 0.22;
  return { ...base, id: `photo-${l.hex}`, name: base.name, hex: dark ? "#141416" : l.hex, metal: dark ? 0.35 : l.lum > 0.6 ? 0.9 : 0.75, rough: dark ? 0.32 : 0.28 };
}
import { useWheelModels } from "./WheelRim";
import { carbonMaterial, gloss } from "./materials";

const WHEEL3D_R = 0.356; // tyre radius Wheel3D is modelled at

export function tireDiameterM(tire?: string) {
  const m = tire?.match(/(\d{3})\/(\d{2})\s*Z?R\s*(\d{2})/i);
  if (!m) return 0.66;
  return (+m[3] * 25.4 + 2 * +m[1] * (+m[2] / 100)) / 1000;
}

function toPhysical(src: THREE.Material) {
  if ((src as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
    const c = (src as THREE.MeshPhysicalMaterial).clone();
    c.clearcoat = Math.max(c.clearcoat, 1);
    return c;
  }
  const p = new THREE.MeshPhysicalMaterial();
  if ((src as THREE.MeshStandardMaterial).isMeshStandardMaterial) THREE.MeshStandardMaterial.prototype.copy.call(p, src as THREE.MeshStandardMaterial);
  else if ((src as THREE.MeshBasicMaterial).color) p.color.copy((src as THREE.MeshBasicMaterial).color);
  p.name = src.name;
  p.clearcoat = 1;
  p.clearcoatRoughness = 0.04;
  return p;
}

export function AnyCar({ url, hints, config, tire, onReady, baseColor, baseFinish }: { url: string; hints?: ModelAnalysis; config: BuildConfig; tire?: string; onReady?: (a: CarAnalysis) => void; baseColor?: string; baseFinish?: "gloss" | "metallic" | "matte" }) {
  const { scene } = useGLTF(url, "/draco/", true);
  const root = useMemo(() => {
    const r = scene.clone(true);
    r.userData.isCar = true;
    return r;
  }, [scene]);
  const tireDia = tireDiameterM(tire);
  const a = useMemo(() => analyzeCar(root, hints ?? {}, tireDia), [root, hints, tireDia]);

  // swap materials once: editable copies for paint / glass / lamps / interior
  const mats = useMemo(() => {
    const swap = new Map<THREE.Material, THREE.Material>();
    const paint = a.mats.paint.map((m) => {
      const p = toPhysical(m);
      swap.set(m, p);
      return { mat: p, map: p.map };
    });
    // glass: normalise to a dark, non-transmissive automotive glass (transmission is expensive and
    // renders white without a transmission pass on some exports)
    const glass = a.mats.glass.map((m) => {
      const g = toPhysical(m);
      const o = m as THREE.MeshPhysicalMaterial;
      g.transmission = 0;
      g.transparent = true;
      g.depthWrite = false;
      g.clearcoat = 0;
      g.metalness = 0.1;
      g.roughness = 0.02;
      const hsl = { h: 0, s: 0, l: 0 };
      g.color.getHSL(hsl);
      // dark, mirror-like automotive glass: the cabin reads as a shadow, the windows carry the reflections
      const baseOpacity = (o.transmission ?? 0) > 0.1 || o.opacity > 0.9 ? 0.78 : Math.max(0.6, o.opacity);
      if (hsl.l > 0.1) g.color.setHSL(hsl.h, hsl.s * 0.4, 0.05);
      g.envMapIntensity = 1.6;
      g.opacity = baseOpacity;
      swap.set(m, g);
      return { mat: g, opacity: baseOpacity, color: g.color.clone() };
    });
    const tails = a.mats.tails.map((m) => {
      const t = toPhysical(m);
      swap.set(m, t);
      t.userData.isTail = true;
      return { mat: t, color: t.color.clone(), emissive: t.emissiveIntensity, emissiveColor: t.emissive.clone() };
    });
    const heads = a.mats.heads.map((m) => {
      const t = toPhysical(m);
      swap.set(m, t);
      t.userData.isHead = true;
      return { mat: t, color: t.color.clone() };
    });
    const interior = a.mats.interior.map((m) => {
      const t = toPhysical(m);
      t.clearcoat = 0;
      // cabins exported with white / untextured trim glow through the glass — tone them down to real-cabin values
      const hl = { h: 0, s: 0, l: 0 };
      t.color.getHSL(hl);
      if (hl.l > 0.45) t.color.setHSL(hl.h, hl.s * 0.6, 0.18 + (hl.l - 0.45) * 0.2);
      else t.color.multiplyScalar(0.8);
      swap.set(m, t);
      return { mat: t, color: t.color.clone(), map: t.map };
    });
    const exhaust = a.mats.exhaust.map((m) => {
      const t = toPhysical(m);
      t.clearcoat = 0;
      swap.set(m, t);
      return { mat: t, color: t.color.clone(), metal: t.metalness, rough: t.roughness };
    });
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((x) => swap.get(x) ?? x) : swap.get(mesh.material) ?? mesh.material;
      // game-pack interiors often ship with a glowing atlas (screens + seats in one emissive map):
      // only real lamps may glow hard, or the cabin lights up like a lamp behind the windscreen
      for (const x of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[]) {
        if (!x?.emissive || x.userData.emCapped || (x.emissiveIntensity ?? 1) <= 1) continue;
        if (/light|lamp|led|drl|lens|glass|signal|tail|head|brake|neon|bulb/i.test(x.name)) continue;
        x.userData.emCapped = true;
        x.emissiveIntensity = 0.25;
      }
    });
    // Exports that collapse many source materials into one atlas keep the source name in the node name
    // ("roof_carbon_Carbon1_0" on a catch-all material): give those parts the right surface back.
    const carbon = carbonMaterial(10);
    const mirror = new THREE.MeshPhysicalMaterial({ color: "#cdd2d8", metalness: 1, roughness: 0.04 });
    const usage = new Map<THREE.Material, number>();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material)) usage.set(mesh.material, (usage.get(mesh.material) ?? 0) + 1);
    });
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const mt = mesh.material as THREE.MeshStandardMaterial;
      if ((usage.get(mt) ?? 0) < 12 || !mt.map) return;
      const nm = `${mesh.name} ${mesh.parent?.name ?? ""}`;
      if (/carbon/i.test(nm) && !/carbon/i.test(mt.name) && !/brake|disc|seat|steer|console|dash|door|int/i.test(nm)) mesh.material = carbon;
      else if (/mirror_[LR]?_?mirror|_mirror_\d/i.test(nm) && !/mirror/i.test(mt.name)) mesh.material = mirror;
    });
    // painted body panels that can be swapped to carbon (only when the model names them)
    const paintSet = new Set<THREE.Material>(paint.map((x) => x.mat));
    const panels: Record<string, { mesh: THREE.Mesh; orig: THREE.Material }[]> = {};
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material) || !paintSet.has(mesh.material)) return;
      const nm = `${mesh.name} ${mesh.parent?.name ?? ""}`;
      for (const c of CARBON_PARTS) if (c.re.test(nm)) { (panels[c.id] ??= []).push({ mesh, orig: mesh.material }); break; }
    });
    return { paint, glass, tails, heads, interior, exhaust, carbon, panels, black: gloss("#08080a") };
  }, [a, root]);

  // stock wheels live outside the body group so lowering moves the body only
  const bodyRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (!bodyRef.current || !wheelsRef.current) return;
    bodyRef.current.position.y = 0;
    bodyRef.current.updateMatrixWorld(true);
    for (const w of a.wheels) for (const m of w.meshes) wheelsRef.current.attach(m);
    if (typeof window !== "undefined") (window as unknown as { __offset: unknown }).__offset = { a, root, THREE };
    onReady?.(a);
  }, [a, onReady]);

  const carbonKey = (config.carbon ?? []).join(",");
  useEffect(() => {
    const on = new Set(carbonKey ? carbonKey.split(",") : []);
    for (const [id, list] of Object.entries(mats.panels)) for (const p of list) p.mesh.material = on.has(id) ? mats.carbon : p.orig;
    if (typeof window !== "undefined") (window as unknown as { __panels: string[] }).__panels = Object.keys(mats.panels);
  }, [mats, carbonKey]);

  const wheel = config.wheel ? WHEELS.find((w) => w.id === config.wheel!.id) : undefined;
  const wheelModels = useWheelModels();
  // a wheel picked from a product photo: read its spokes + colour from the photo, so every brand looks like itself
  const photoPick = config.partMeta?.["pick:wheels"] as { image?: string | null; name?: string } | undefined;
  const look = withNameHints(useWheelLook(photoPick?.image ?? null), photoPick?.name);
  const rimModel = wheel && !photoPick?.image ? wheelModels[wheel.id] : undefined;
  const swap = !!wheel && a.canSwap;

  // Paint "brush": a new colour sweeps from the nose to the tail with a glowing edge.
  const sweepU = useMemo(() => ({ uOld: { value: new THREE.Color() }, uT: { value: 1 }, uInv: { value: new THREE.Matrix4() } }), []);
  const sweepT = useRef(1);
  const lastPaint = useRef<string | null>(null);
  useEffect(() => {
    for (const p of mats.paint) {
      const m = p.mat as THREE.MeshPhysicalMaterial & { userData: { sweep?: boolean } };
      if (m.userData.sweep) continue;
      m.userData.sweep = true;
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, sweepU);
        sh.vertexShader = "uniform mat4 uInv;\nvarying float vSz;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vSz = (uInv * modelMatrix * vec4(transformed, 1.0)).z;");
        sh.fragmentShader = "uniform vec3 uOld;\nuniform float uT;\nvarying float vSz;\n" + sh.fragmentShader
          .replace("vec4 diffuseColor = vec4( diffuse, opacity );", "vec4 diffuseColor = vec4( diffuse, opacity );\n  float sOn = step(0.001, uT) * step(uT, 0.999);\n  float sF = mix(-3.0, 3.0, uT);\n  diffuseColor.rgb = mix(diffuseColor.rgb, uOld, smoothstep(sF - 0.12, sF + 0.12, vSz) * step(uT, 0.999));")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(1.0, 0.5, 0.2) * 1.2 * (1.0 - smoothstep(0.0, 0.1, abs(vSz - sF))) * sOn;");
      };
      m.customProgramCacheKey = () => "paint-sweep-1";
      m.needsUpdate = true;
    }
  }, [mats, sweepU]);

  useEffect(() => {
    const pf = paintFinish(config);
    const custom = config.paint.color !== "stock";
    const before = mats.paint[0]?.mat.color.clone();
    for (const p of mats.paint) {
      if (custom) {
        p.mat.color.set(paintHex(config, a.factoryHex));
        p.mat.map = null;
        p.mat.roughness = pf.rough;
        p.mat.metalness = pf.metal;
        p.mat.clearcoat = pf.clear;
        p.mat.clearcoatRoughness = 0.04;
      } else if (baseColor) {
        // the owner's own factory colour
        p.mat.color.set(baseColor);
        p.mat.map = null;
        // solid gloss = deep base coat under a sharp clear coat (no metal flake), so reds stay red
        p.mat.metalness = baseFinish === "metallic" ? 0.6 : 0.02;
        p.mat.roughness = baseFinish === "matte" ? 0.55 : baseFinish === "metallic" ? 0.3 : 0.32;
        p.mat.clearcoat = baseFinish === "matte" ? 0.1 : 1;
        p.mat.clearcoatRoughness = 0.04;
      } else {
        p.mat.color.set(a.factoryHex);
        p.mat.map = p.map;
        p.mat.clearcoat = 1;
      }
      // near-white paints read as a blown-out sheet under studio light: real white paint sits a few
      // stops under pure white, so keep the base coat out of the clipping range
      const hsl = { h: 0, s: 0, l: 0 };
      p.mat.color.getHSL(hsl);
      if (hsl.l > 0.82) p.mat.color.multiplyScalar(0.74);
      p.mat.needsUpdate = true;
    }
    const after = mats.paint[0]?.mat.color;
    const sig = after ? `#${after.getHexString()}` : null;
    if (before && after && lastPaint.current !== null && sig !== lastPaint.current) {
      sweepU.uOld.value.copy(before);
      sweepT.current = 0;
      sweepU.uT.value = 0.0011;
    }
    lastPaint.current = sig;
    const vlt = tintVlt(config);
    for (const g of mats.glass) {
      if (vlt === null) {
        g.mat.color.copy(g.color);
        g.mat.opacity = g.opacity;
      } else {
        g.mat.color.set("#050607");
        g.mat.opacity = Math.min(0.97, 0.5 + (1 - vlt / 100) * 0.47);
      }
    }
    const tail = TAILS.find((x) => x.id === config.lighting.tails);
    const L = config.lighting;
    const tailsLit = !!(L.on || L.tailOn);
    for (const t of mats.tails) {
      if (L.tails === "stock" || !tail) t.mat.color.copy(t.color);
      else t.mat.color.set(tail.hex);
      // lit tail lamps glow red through whatever lens is fitted (smoked lenses glow darker)
      t.mat.emissive.set(tailsLit ? (L.tails === "dark" ? "#7a0c0c" : L.tails === "smoked" ? "#c01414" : "#ff1a1a") : t.emissiveColor);
      t.mat.emissiveIntensity = tailsLit ? (L.tails === "dark" ? 1.1 : 1.8) : L.tails === "stock" ? t.emissive : 0.15;
    }
    for (const h of mats.heads) {
      h.mat.color.copy(L.heads === "tinted" ? new THREE.Color("#2a2c30") : L.heads === "yellow" ? new THREE.Color("#e8c21a") : L.heads === "led" ? new THREE.Color("#e9f1ff") : h.color);
      h.mat.emissive = new THREE.Color(L.on ? (L.heads === "yellow" ? "#ffd84a" : L.heads === "led" ? "#e4eeff" : "#fff3dc") : "#000000");
      h.mat.emissiveIntensity = L.on ? (L.heads === "led" ? 3.2 : 2.4) : 0;
    }
    const tip = EXHAUST_TIPS.find((x) => x.id === config.exhaust.tips);
    for (const e of mats.exhaust) {
      if (!tip || config.exhaust.tips === "stock") {
        e.mat.color.copy(e.color);
        e.mat.metalness = e.metal;
        e.mat.roughness = e.rough;
      } else {
        e.mat.color.set(tip.hex);
        e.mat.metalness = tip.metal;
        e.mat.roughness = tip.rough;
      }
    }
    for (const w of a.wheels) for (const m of w.meshes) m.visible = !swap && !m.userData.hidden;
  }, [config, mats, a, swap, baseColor, baseFinish]);

  // animated ride height
  const target = heightDrop(config);
  const cur = useRef(0);
  const vel = useRef(0);
  useFrame((_, dt) => {
    // a damped spring, so lowering the car settles with a small bounce
    const d = Math.min(dt, 1 / 30);
    vel.current += ((target - cur.current) * 90 - vel.current * 11) * d;
    cur.current += vel.current * d;
    if (bodyRef.current) bodyRef.current.position.y = -cur.current;
    if (sweepT.current < 1) {
      sweepT.current = Math.min(1, sweepT.current + d / 0.85);
      const e = 1 - Math.pow(1 - sweepT.current, 3);
      sweepU.uT.value = sweepT.current >= 1 ? 1 : Math.max(0.0011, e);
      if (bodyRef.current) sweepU.uInv.value.copy(bodyRef.current.matrixWorld).invert();
    }
  });

  const finish = wheel?.finishes.find((f) => f.id === config.wheel?.finish) ?? wheel?.finishes[0];
  const cal = caliperHex(config);
  const ae = config.aero;
  const exPick = config.partMeta?.["pick:exhaust"] as { name?: string; brand?: string } | undefined;
  const exLook = useMemo(() => exhaustLook(exPick?.name ?? `${config.exhaust.system} ${config.exhaust.tips} tips`, exPick?.brand ?? "", config.exhaust.tips), [exPick?.name, exPick?.brand, config.exhaust.system, config.exhaust.tips]);
  // factory calipers (when the factory wheels stay on) take the chosen caliper colour too
  const factoryCal = useMemo(() => {
    const out: { m: THREE.MeshStandardMaterial; c: THREE.Color }[] = [];
    const seen = new Set<THREE.Material>();
    root.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh) return;
      for (const mt of (Array.isArray(me.material) ? me.material : [me.material]) as THREE.MeshStandardMaterial[]) {
        if (!mt?.color || seen.has(mt) || !/calip|brembo/i.test(`${mt.name} ${me.name}`)) continue;
        seen.add(mt);
        out.push({ m: mt, c: mt.color.clone() });
      }
    });
    // unnamed calipers: the strongly coloured (red / yellow / blue…) part inside each wheel
    const hsl = { h: 0, s: 0, l: 0 };
    for (const w of a.wheels) {
      const wheelSize = Math.max(...w.meshes.map((x) => Math.max(...new THREE.Box3().setFromObject(x).getSize(new THREE.Vector3()).toArray())));
      for (const o of w.meshes) {
      const me = o as THREE.Mesh;
      if (!me.isMesh) continue;
      // a caliper is much smaller than the wheel (a coloured rim is not)
      const sz = new THREE.Box3().setFromObject(me).getSize(new THREE.Vector3());
      if (Math.max(sz.x, sz.y, sz.z) > wheelSize * 0.6) continue;
      for (const mt of (Array.isArray(me.material) ? me.material : [me.material]) as THREE.MeshStandardMaterial[]) {
        if (!mt?.color || seen.has(mt)) continue;
        mt.color.getHSL(hsl);
        if (hsl.s > 0.45 && hsl.l > 0.12 && hsl.l < 0.75) { seen.add(mt); out.push({ m: mt, c: mt.color.clone() }); }
      }
      }
    }
    // calipers merged into a bigger mesh (e.g. one red material shared with lamps): split the
    // triangles that sit inside a wheel into their own mesh so only they take the new colour
    root.updateWorldMatrix(true, true);
    const wheelMeshes = new Set(a.wheels.flatMap((w) => w.meshes));
    // generous region per corner: some files only expose part of the wheel as "the wheel"
    const wheelBoxes = a.wheels.map((w) => {
      const b = new THREE.Box3(); w.meshes.forEach((m) => b.expandByObject(m));
      const c = b.getCenter(new THREE.Vector3());
      const R = Math.max(w.radius, 0.3, (b.max.y - b.min.y) / 2);
      return new THREE.Box3(new THREE.Vector3(c.x - 0.32, -0.1, c.z - R * 1.15), new THREE.Vector3(c.x + 0.32, Math.max(b.max.y, R * 2.1), c.z + R * 1.15));
    });
    // body paint is never a caliper — it is strongly coloured and wraps the wheel arches, and the
    // meshes now carry our editable copies, not the file's originals
    const paintMats = new Set<THREE.Material>([...(a.mats.paint as THREE.Material[]), ...mats.paint.map((p) => p.mat), ...mats.tails.map((t) => t.mat), ...mats.heads.map((h) => h.mat), ...mats.glass.map((g) => g.mat)]);
    const v = new THREE.Vector3();
    const cands: THREE.Mesh[] = [];
    root.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh || wheelMeshes.has(me) || Array.isArray(me.material)) return;
      if (me.userData.calSplit) { const m0 = me.material as THREE.MeshStandardMaterial; if (!seen.has(m0)) { seen.add(m0); out.push({ m: m0, c: (me.userData.calColor as THREE.Color | undefined)?.clone() ?? m0.color.clone() }); } return; }
      cands.push(me);
    });
    for (const me of cands) {
      const mt = me.material as THREE.MeshStandardMaterial;
      if (!mt?.color || seen.has(mt) || paintMats.has(mt)) continue;
      mt.color.getHSL(hsl);
      if (!(hsl.s > 0.45 && hsl.l > 0.12 && hsl.l < 0.75)) continue;
      const bb = new THREE.Box3().setFromObject(me);
      if (!wheelBoxes.some((wb) => wb.intersectsBox(bb))) continue;
      const g = me.geometry, pos = g.attributes.position, idx = g.index;
      const nTri = (idx ? idx.count : pos.count) / 3;
      const vi = (t: number, k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
      const ins: number[] = [], outs: number[] = [];
      for (let t = 0; t < nTri; t++) {
        let cx = 0, cy = 0, cz = 0;
        for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, vi(t, k)).applyMatrix4(me.matrixWorld); cx += v.x / 3; cy += v.y / 3; cz += v.z / 3; }
        v.set(cx, cy, cz);
        (wheelBoxes.some((wb) => wb.containsPoint(v)) ? ins : outs).push(vi(t, 0), vi(t, 1), vi(t, 2));
      }
      if (!ins.length) continue;
      if (!outs.length) { seen.add(mt); out.push({ m: mt, c: mt.color.clone() }); continue; }
      const gIn = g.clone(); gIn.setIndex(ins);
      const gOut = g.clone(); gOut.setIndex(outs);
      me.geometry = gOut;
      const m2 = mt.clone();
      const sub = new THREE.Mesh(gIn, m2);
      sub.userData.calSplit = true;
      sub.userData.calColor = m2.color.clone();
      sub.castShadow = me.castShadow;
      me.add(sub);
      out.push({ m: m2 as THREE.MeshStandardMaterial, c: m2.color.clone() });
    }
    return out;
  }, [root, a, mats]);
  useEffect(() => {
    for (const { m, c } of factoryCal) {
      if (config.brakes.caliper === "stock") m.color.copy(c);
      else m.color.set(cal);
    }
  }, [factoryCal, config.brakes.caliper, cal]);
  // an aftermarket wing replaces the factory spoiler — never show both
  useEffect(() => {
    for (const m of a.spoiler ?? []) m.visible = ae.wing === "none";
    for (const w of a.wingCut ?? []) w.m.geometry.setIndex(ae.wing === "none" ? w.full : w.cut);
  }, [a, ae.wing]);
  // an aftermarket exhaust replaces the factory tips the file names — never show both
  useEffect(() => {
    for (const m of a.exhaustMeshes ?? []) m.visible = config.exhaust.system === "stock";
  }, [a, config.exhaust.system]);
  const aeroSpecs = useMemo(() => specsFromConfig(ae, config.partMeta as never, AERO_PRODUCTS), [ae, config.partMeta]);
  const aeroFinish = aeroSpecs.finish ?? (ae.trim === "black" ? "gloss" : "carbon");

  return (
    <group>
      {config.lighting.glow && (
        <group>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0.15]} scale={[1.45, 3.1, 1]}>
            <circleGeometry args={[1, 48]} />
            <meshBasicMaterial color={config.lighting.glow} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.014, 0.15]} scale={[1.05, 2.6, 1]}>
            <circleGeometry args={[1, 48]} />
            <meshBasicMaterial color={config.lighting.glow} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.12, 0.15]} color={config.lighting.glow} intensity={3} distance={4.5} />
        </group>
      )}
      <group ref={bodyRef}>
        <group rotation={a.rotation} scale={a.scale} position={a.offset}>
          <primitive object={root} />
        </group>
        {config.exhaust.system !== "stock" && (
          <ExhaustTips fit={a.fit} layout={tipLayoutFor(url)} height={a.size.height} look={exLook} body={root} />
        )}
        <Aero lip={ae.lip} skirts={ae.skirts} diffuser={ae.diffuser} wing={ae.wing} fit={a.fit} finish={aeroFinish} paint={mats.paint[0]?.mat} keys={{ lip: ae.picks?.lip, skirts: ae.picks?.skirts, diffuser: ae.picks?.diffuser, wing: ae.picks?.wing }} specs={aeroSpecs.specs} finishes={aeroSpecs.finishes} />
      </group>
      <group ref={wheelsRef} />
      {swap &&
        finish &&
        a.wheels.map((w, i) => {
          const s = w.radius / WHEEL3D_R;
          return (
            <group key={i} position={w.center} rotation={[0, w.side === 1 ? 0 : Math.PI, 0]} scale={s}>
              <SpinIn key={`${wheel!.id}|${finish.id}|${config.wheel!.dia}|${photoPick?.image ?? ""}|${look?.n ?? ""}`} delay={i * 0.06}>
              <Wheel3D
                dia={Math.min(config.wheel!.dia / s, 24)}
                width={Math.min(0.36, Math.max(0.2, w.width / s))}
                design={wheel!.design}
                custom={look && look.conf > 0.25 ? { n: look.n, style: look.style } : undefined}
                finish={look ? lookFinish(look, finish) : finish}
                caliper={cal}
                bbk={config.brakes.bbk}
                rimModel={rimModel ? { url: rimModel.glb_url, flip: !!rimModel.analysis?.flip } : undefined}
              />
              </SpinIn>
            </group>
          );
        })}
    </group>
  );
}

/** New wheels arrive spinning about the axle and grow into place. */
function SpinIn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(-delay);
  useFrame((_, dt) => {
    if (!g.current || t.current >= 1) return;
    t.current = Math.min(1, t.current + Math.min(dt, 1 / 30) / 0.7);
    const k = Math.max(0, t.current);
    const e = 1 - Math.pow(1 - k, 3);
    g.current.rotation.x = -(1 - e) * Math.PI * 3;
    g.current.scale.setScalar(0.55 + 0.45 * e);
  });
  return <group ref={g} scale={0.55}>{children}</group>;
}

// Debug/QA helper: window.__offsetAnalyze(url) → summary of what the analyzer finds in any GLB.
if (typeof window !== "undefined") {
  (window as unknown as { __offsetAnalyze: unknown }).__offsetAnalyze = async (url: string, hints: ModelAnalysis = {}, tire?: string) => {
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    const { DRACOLoader } = await import("three/examples/jsm/loaders/DRACOLoader.js");
    const l = new GLTFLoader();
    const d = new DRACOLoader();
    d.setDecoderPath("/draco/");
    l.setDRACOLoader(d);
    const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
    l.setMeshoptDecoder(MeshoptDecoder);
    const g = await l.loadAsync(url);
    const a = analyzeCar(g.scene, hints, tireDiameterM(tire));
    const r = (v: THREE.Vector3) => v.toArray().map((x) => +x.toFixed(2));
    return {
      canSwap: a.canSwap, front: a.frontGuess, scale: +a.scale.toFixed(4), size: a.size, factory: a.factoryHex,
      tailZ: a.mats.tails.length ? 'see tails' : null,
      wheels: a.wheels.map((w) => ({ c: r(w.center), r: +w.radius.toFixed(3), w: +w.width.toFixed(3), front: w.front, side: w.side, meshes: w.meshes.map((m) => m.name).slice(0, 8) })),
      paint: a.mats.paint.map((m) => m.name), glass: a.mats.glass.map((m) => m.name), tails: a.mats.tails.map((m) => m.name), heads: a.mats.heads.map((m) => m.name), interior: a.mats.interior.map((m) => m.name),
      fit: Object.fromEntries(Object.entries(a.fit).map(([k, v]) => [k, +(+v).toFixed(2)])),
      meshes: (() => {
        const out: { n: string; mat: string; size: number[]; v: number; vis: boolean; op: number }[] = [];
        g.scene.updateMatrixWorld(true);
        g.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const b = new THREE.Box3().setFromObject(m);
          const mt = Array.isArray(m.material) ? m.material[0] : m.material;
          let vis = true; for (let p: THREE.Object3D | null = m; p; p = p.parent) if (!p.visible) vis = false;
          out.push({ n: m.name, mat: mt?.name ?? "", size: r(b.getSize(new THREE.Vector3())), v: m.geometry.attributes.position?.count ?? 0, vis, op: +(mt as THREE.MeshStandardMaterial).opacity.toFixed(2) });
        });
        return out.sort((x, y) => y.v - x.v).slice(0, 120);
      })(),
    };
  };
}
