"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { AeroFit } from "./analyze";
import { carbonMaterial, gloss } from "./materials";
import { VerusV1X } from "./VerusV1X";
import { specFor, type AeroSpecs, type DiffSpec, type LipSpec, type SkirtSpec, type WingSpec } from "@/lib/aeroSpec";

/* Bolt-on aero fitted to the measured body (front = -Z, rear = +Z, up = +Y, metres).
   `fit` comes from analyzeCar(); FERRARI_FIT matches the reference body. */

export const FERRARI_FIT: AeroFit = {
  front: -2.2, rear: 2.2, lipY: 0.115, lipHalf: 0.86,
  sillY: 0.14, sillX: 0.93, sillZ0: -0.76, sillZ1: 1.1,
  diffY: 0.25, diffHalf: 0.65, deckY: 0.96, deckZ: 1.8, deckHalf: 0.86,
};

export type WingStyle = "none" | "trunklip" | "ducktail" | "gtwing" | "swan";
export type AeroFinish = "carbon" | "gloss" | "matte" | "paint";

function airfoil(chord: number, thick: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(chord * 0.15, thick, chord * 0.55, thick * 1.1, chord, thick * 0.15);
  s.lineTo(chord, 0);
  s.bezierCurveTo(chord * 0.6, -thick * 0.15, chord * 0.2, -thick * 0.2, 0, 0);
  return s;
}

const along = (s: THREE.Shape, depth: number, center = true) => {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
  g.rotateY(-Math.PI / 2); // extrude along -X
  if (center) g.translate(depth / 2, 0, 0);
  return g;
};

export function Aero({ lip, skirts, diffuser, wing, fit = FERRARI_FIT, finish = "carbon", paint, keys = {}, specs = {}, finishes = {} }: { finishes?: Partial<Record<"lip" | "skirts" | "diffuser" | "wing", AeroFinish>>; lip: boolean; skirts: boolean; diffuser: boolean; wing: WingStyle; fit?: AeroFit; finish?: AeroFinish; paint?: THREE.Material; keys?: Partial<Record<"lip" | "skirts" | "diffuser" | "wing", string>>; specs?: AeroSpecs }) {
  const mats = useMemo(() => {
    const carbon = carbonMaterial(9);
    // carbon reads dark with a sharp clear-coat highlight; without this, upward faces mirror the softbox and look grey
    // a dark weave under a sharp, glossy clear coat: crisp highlights, no grey haze
    carbon.color.set("#8a8c93");
    carbon.metalness = 0;
    carbon.roughness = 0.55;
    carbon.clearcoat = 1;
    carbon.clearcoatRoughness = 0.06;
    const matte = carbonMaterial(14);
    matte.map = null;
    matte.color.set("#0d0d0f");
    matte.metalness = 0.05;
    matte.clearcoat = 0;
    matte.roughness = 0.78;
    const lamp = new THREE.MeshStandardMaterial({ color: "#ff1a1a", emissive: "#ff1a1a", emissiveIntensity: 2.2, toneMapped: false });
    const metal = new THREE.MeshStandardMaterial({ color: "#9a9ca3", metalness: 0.9, roughness: 0.3 });
    const gl = gloss("#070709");
    for (const m of [carbon, matte, gl]) m.side = THREE.DoubleSide;
    return { carbon, matte, gloss: gl, lamp, metal };
  }, []);
  // The studio HDRI has very bright softboxes; flat bolt-on faces mirror them and read white.
  // Give aero its own (dimmer) copy of the environment so envMapIntensity actually applies.
  const scene = useThree((st) => st.scene);
  useFrame(() => {
    const env = scene.environment;
    if (!env || mats.carbon.envMap === env) return;
    const set: [THREE.MeshStandardMaterial, number][] = [[mats.carbon, 0.35], [mats.matte, 0.05], [mats.gloss as THREE.MeshStandardMaterial, 0.14], [mats.metal, 0.5]];
    for (const [m, k] of set) { m.envMap = env; m.envMapIntensity = k; m.needsUpdate = true; }
  });
  const paintDS = useMemo(() => { if (!paint) return undefined; const c = paint.clone(); c.side = THREE.DoubleSide; return c; }, [paint]);
  const pick = (fk: AeroFinish): THREE.Material => (fk === "paint" && paintDS ? paintDS : fk === "gloss" ? mats.gloss : fk === "matte" ? mats.matte : mats.carbon);
  const mat = pick(finish);
  const matOf = (slot: "lip" | "skirts" | "diffuser" | "wing") => pick(finishes[slot] ?? finish);
  const f = fit;
  // legacy configs (no spec) still get a sensible shape
  const wSpec = wing === "none" ? undefined : specs.wing ?? specFor("wing", wing, "", wing);
  const born = useRef(typeof performance !== "undefined" ? performance.now() : 0);
  const quiet = typeof performance !== "undefined" && performance.now() - born.current < 2500;
  const lSpec = lip ? specs.lip ?? specFor("lip", "front lip") : undefined;
  const sSpec = skirts ? specs.skirts ?? specFor("skirts", "side skirts") : undefined;
  const dSpec = diffuser ? specs.diffuser ?? specFor("diffuser", "rear diffuser") : undefined;
  return (
    <group>
      {lSpec && <Flash quiet={quiet} key={`lip${keys.lip ?? ""}${JSON.stringify(lSpec)}`}><LipPart s={lSpec} f={f} mat={matOf("lip")} metal={mats.metal} /></Flash>}
      {sSpec && <Flash quiet={quiet} key={`sk${keys.skirts ?? ""}${JSON.stringify(sSpec)}`}><SkirtPart s={sSpec} f={f} mat={matOf("skirts")} /></Flash>}
      {dSpec && <Flash quiet={quiet} key={`df${keys.diffuser ?? ""}${JSON.stringify(dSpec)}`}><DiffPart s={dSpec} f={f} mat={(finishes.diffuser ?? finish) === "paint" ? mats.matte : matOf("diffuser")} lamp={mats.lamp} /></Flash>}
      {wSpec && <Flash quiet={quiet} key={`w${keys.wing ?? ""}${JSON.stringify(wSpec)}`}><WingPart s={wSpec} f={f} mat={matOf("wing")} /></Flash>}
    </group>
  );
}


/** Sweep a 2D cross-section (u = outward, v = up) along a measured body contour.
    path: points with an outward direction in the XZ plane; the section is placed at each point. */
type PathPt = { p: THREE.Vector3; out: THREE.Vector3; scale?: number };
function sweep(section: [number, number][], path: PathPt[], closeEnds = true) {
  const pos: number[] = [];
  const idx: number[] = [];
  const n = section.length;
  path.forEach(({ p, out, scale = 1 }) => {
    for (const [u, v] of section) pos.push(p.x + out.x * u * scale, p.y + v, p.z + out.z * u * scale);
  });
  for (let i = 0; i < path.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + ((j + 1) % n), c = (i + 1) * n + j, d = (i + 1) * n + ((j + 1) % n);
      idx.push(a, c, b, b, c, d);
    }
  }
  if (closeEnds && path.length > 1) {
    const last = (path.length - 1) * n;
    for (let j = 1; j < n - 1; j++) { idx.push(0, j + 1, j); idx.push(last, last + j, last + j + 1); }
  }
  // make the faces point outward whatever the section/path winding: a closed solid has positive volume
  if (closeEnds) {
    let vol = 0;
    for (let k = 0; k < idx.length; k += 3) {
      const [i0, i1, i2] = [idx[k] * 3, idx[k + 1] * 3, idx[k + 2] * 3];
      vol += pos[i0] * (pos[i1 + 1] * pos[i2 + 2] - pos[i1 + 2] * pos[i2 + 1]) - pos[i0 + 1] * (pos[i1] * pos[i2 + 2] - pos[i1 + 2] * pos[i2]) + pos[i0 + 2] * (pos[i1] * pos[i2 + 1] - pos[i1 + 1] * pos[i2]);
    }
    if (vol < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  }
  // UVs in metres (u along the part, v around the section) so the carbon weave has a real scale
  const uv: number[] = [];
  let along = 0;
  path.forEach((pp, i) => {
    if (i) along += pp.p.distanceTo(path[i - 1].p);
    let around = 0;
    section.forEach(([u, v], j) => {
      if (j) around += Math.hypot(u - section[j - 1][0], v - section[j - 1][1]);
      uv.push(along * 0.9, around * 0.9);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Smooth a sampled contour and give each point its outward (plan-view) normal. */
function contour(pts: [number, number, number][], outward: (t: THREE.Vector3, p: THREE.Vector3) => THREE.Vector3, dy = 0): PathPt[] {
  const sm = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
    return new THREE.Vector3(p[0], (a[2] + p[2] * 2 + c[2]) / 4 + dy, (a[1] + p[1] * 2 + c[1]) / 4);
  });
  return sm.map((p, i) => {
    const a = sm[Math.max(0, i - 1)], c = sm[Math.min(sm.length - 1, i + 1)];
    const t = c.clone().sub(a).setY(0).normalize();
    return { p, out: outward(t, p).normalize() };
  });
}

/* ───────── wing / spoiler ───────── */
/** bend a span-wise geometry (x = span) so the blade bows, raises its tips and sweeps back */
function bend(g: THREE.BufferGeometry, half: number, bow = 0, tipRise = 0, sweepBack = 0) {
  if (!bow && !tipRise && !sweepBack) return g;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(-1, Math.min(1, p.getX(i) / half));
    p.setY(i, p.getY(i) + tipRise * t ** 4);
    p.setZ(i, p.getZ(i) + bow * (1 - t * t) + sweepBack * t * t);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
const bendAt = (x: number, half: number, s: WingSpec) => {
  const t = Math.max(-1, Math.min(1, x / half));
  return { dy: (s.tipRise ?? 0) * t ** 4, dz: (s.bow ?? 0) * (1 - t * t) + (s.sweepBack ?? 0) * t * t };
};
const spanGeo = (sh: THREE.Shape, span: number) => {
  const g = new THREE.ExtrudeGeometry(sh, { depth: span, steps: 28, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
  g.rotateY(-Math.PI / 2);
  g.translate(span / 2, 0, 0);
  return g;
};

function WingPart({ s, f, mat }: { s: WingSpec; f: AeroFit; mat: THREE.Material }) {
  if (s.model === "verus-v1x") return <VerusV1X s={s} f={f} mat={mat} />;
  return <WingGeneric s={s} f={f} mat={mat} />;
}

function WingGeneric({ s, f, mat }: { s: WingSpec; f: AeroFit; mat: THREE.Material }) {
  // raised spoilers stay inside the deck; only GT / swan-neck wings may reach the body's edges
  const span = Math.min(1.9, f.deckHalf * 2 * Math.min(s.span, s.kind === "gt" || s.kind === "swan" ? 1.04 : 0.94));
  const half = span / 2;
  const g = useMemo(() => {
    if (s.kind === "lip" || s.kind === "ducktail") {
      const p = new THREE.Shape();
      const c = s.chord;
      p.moveTo(0, 0);
      p.bezierCurveTo(c * 0.35, s.kick * 0.2, c * 0.7, s.kick * 0.7, c, s.kick);
      p.lineTo(c + 0.006, s.kick - 0.012);
      p.bezierCurveTo(c * 0.6, s.kick * 0.25, c * 0.3, -0.01, 0.01, -0.012);
      p.closePath();
      return { body: bend(spanGeo(p, span), half, s.bow ?? 0) };
    }
    const main = bend(spanGeo(airfoil(s.chord, s.chord * (s.kind === "highdeck" ? 0.1 : 0.12)), span), half, s.bow, s.tipRise, s.sweepBack);
    const second = s.elements === 2 ? bend(spanGeo(airfoil(s.chord * 0.42, s.chord * 0.07), span * 0.985), half, s.bow, s.tipRise, s.sweepBack) : null;
    // trailing-edge wickerbill / gurney flap, bent with the blade
    const wk = s.wicker ? s.wicker : s.gurney ? 0.012 : 0;
    let wicker: THREE.BufferGeometry | null = null;
    if (wk) {
      const r = new THREE.Shape();
      r.moveTo(-0.002, 0); r.lineTo(0.004, 0); r.lineTo(0.006, wk); r.lineTo(0, wk); r.closePath();
      wicker = bend(spanGeo(r, span * 0.99), half, s.bow, s.tipRise, s.sweepBack);
    }
    // end plates
    let plate: THREE.ExtrudeGeometry | null = null;
    if (s.plate !== "none") {
      const pl = new THREE.Shape();
      const L = s.chord * 1.1, H = s.plate === "tall" ? 0.17 : s.plate === "shark" ? 0.19 : 0.07;
      if (s.plate === "shark") {
        pl.moveTo(-0.03, -0.07); pl.lineTo(L * 0.7, -0.08); pl.bezierCurveTo(L * 0.95, -0.02, L * 1.15, H * 0.6, L * 1.25, H); pl.lineTo(L * 0.85, H * 0.78); pl.bezierCurveTo(L * 0.4, H * 0.5, 0.02, H * 0.3, -0.03, 0.04); pl.closePath();
      } else if (s.plate === "tall") {
        pl.moveTo(-0.02, -H * 0.5); pl.lineTo(L + 0.02, -H * 0.42); pl.lineTo(L + 0.04, H * 0.5); pl.quadraticCurveTo(L * 0.5, H * 0.62, -0.02, H * 0.4); pl.closePath();
      } else {
        pl.moveTo(-0.01, -H * 0.4); pl.lineTo(L * 0.95, -H * 0.4); pl.quadraticCurveTo(L * 1.05, H * 0.1, L * 0.9, H * 0.55); pl.lineTo(0.0, H * 0.45); pl.closePath();
      }
      plate = new THREE.ExtrudeGeometry(pl, { depth: 0.007, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1 });
      plate.rotateY(-Math.PI / 2);
    }
    // uprights
    const h = s.height;
    let strut: THREE.BufferGeometry;
    const post = s.post ?? (s.kind === "swan" ? "swan" : "blade");
    if (post === "swan") {
      const up = new THREE.Shape();
      up.moveTo(0, 0); up.lineTo(0.09, 0);
      up.bezierCurveTo(0.1, h * 0.35, 0.2, h * 0.6, 0.25, h * 0.86); up.lineTo(0.27, h + 0.04); up.lineTo(0.2, h + 0.04);
      up.bezierCurveTo(0.16, h * 0.8, 0.06, h * 0.45, 0, 0);
      strut = new THREE.ExtrudeGeometry(up, { depth: 0.012, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 });
      strut.rotateY(-Math.PI / 2);
    } else if (post === "round") {
      strut = new THREE.CylinderGeometry(0.011, 0.014, h, 14);
      strut.translate(0.0, h / 2, s.chord * 0.35);
    } else if (post === "fairing") {
      // short streamlined pods like a factory Z51 spoiler
      const up = new THREE.Shape();
      const L = Math.max(0.12, s.chord * 0.8);
      up.moveTo(0, 0); up.lineTo(L, 0); up.quadraticCurveTo(L * 0.92, h * 0.9, L * 0.7, h + 0.008); up.lineTo(L * 0.12, h + 0.008); up.quadraticCurveTo(-0.01, h * 0.6, 0, 0);
      strut = new THREE.ExtrudeGeometry(up, { depth: 0.034, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 });
      strut.rotateY(-Math.PI / 2);
      strut.translate(0.017, 0, 0);
    } else if (post === "plate") {
      const up = new THREE.Shape();
      up.moveTo(-0.02, 0); up.lineTo(0.2, 0); up.lineTo(0.17, h * 0.35); up.quadraticCurveTo(0.14, h * 0.8, 0.16, h + 0.02); up.lineTo(0.04, h + 0.02); up.quadraticCurveTo(0.02, h * 0.6, -0.02, 0);
      strut = new THREE.ExtrudeGeometry(up, { depth: 0.009, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 });
      strut.rotateY(-Math.PI / 2);
    } else {
      const up = new THREE.Shape();
      const base = s.kind === "highdeck" ? 0.08 : 0.11;
      up.moveTo(0, 0); up.lineTo(base, 0); up.lineTo(base * 0.7, h); up.lineTo(base * 0.2, h); up.closePath();
      strut = new THREE.ExtrudeGeometry(up, { depth: s.kind === "highdeck" ? 0.016 : 0.012, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 });
      strut.rotateY(-Math.PI / 2);
    }
    return { main, second, wicker, plate, strut };
  }, [s, span, half]);
  if ("body" in g) {
    const dp = f.deckProfile;
    if (dp && dp.length >= 6) return <DucktailFitted s={s} dp={dp} mat={mat} />;
    const z = s.kind === "lip" ? f.deckZ + 0.12 : f.deckZ + 0.06;
    return <mesh geometry={g.body} material={mat} position={[0, f.deckY - 0.005, z]} castShadow />;
  }
  const deckAt = (x: number) => {
    const dp = f.deckProfile;
    if (!dp?.length) return f.deckY;
    const near = dp.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b), dp[0]);
    return near[2];
  };
  const strutX = Math.min(0.55, half * (s.postX ?? (s.kind === "highdeck" ? 0.68 : 0.54)));
  const top = s.height;
  const zw = s.kind === "swan" ? 0.12 : -0.02;
  const z0 = s.kind === "swan" ? f.deckZ - 0.14 : f.deckZ - (s.kind === "highdeck" ? 0.0 : 0.05);
  // each upright starts on the deck surface under it and reaches the blade (which may bow / rise there)
  const baseL = deckAt(-strutX) - f.deckY, baseR = deckAt(strutX) - f.deckY;
  const bAt = bendAt(strutX, half, s);
  const sy = (b: number) => Math.max(0.25, (s.height + bAt.dy - b) / s.height);
  const tip = bendAt(half, half, s);
  return (
    <group position={[0, f.deckY - 0.01, z0]}>
      <mesh geometry={g.strut} material={mat} position={[strutX, baseR, bAt.dz]} scale={[1, sy(baseR), 1]} castShadow />
      <mesh geometry={g.strut} material={mat} position={[-strutX, baseL, bAt.dz]} scale={[1, sy(baseL), 1]} castShadow />
      {s.centre && <mesh geometry={g.strut} material={mat} position={[0, deckAt(0) - f.deckY, (s.bow ?? 0)]} scale={[1, Math.max(0.25, (s.height - (deckAt(0) - f.deckY)) / s.height), 1]} />}
      <group position={[0, top, zw]} rotation={[-s.aoa, 0, 0]}>
        <mesh geometry={g.main} material={mat} castShadow />
        {g.second && <mesh geometry={g.second} material={mat} position={[0, s.chord * 0.16, s.chord * 0.82]} rotation={[-0.35, 0, 0]} castShadow />}
        {g.wicker && <mesh geometry={g.wicker} material={mat} position={[0, s.chord * 0.02, s.chord - 0.004]} />}
        {g.plate && <mesh geometry={g.plate} material={mat} position={[half + 0.006, tip.dy - 0.01, tip.dz - 0.02]} />}
        {g.plate && <mesh geometry={g.plate} material={mat} position={[-half - 0.002, tip.dy - 0.01, tip.dz - 0.02]} />}
      </group>
    </group>
  );
}

/** Ducktail / trunk lip swept along this car's measured deck trailing edge. */
function DucktailFitted({ s, dp, mat }: { s: WingSpec; dp: [number, number, number][]; mat: THREE.Material }) {
  const geo = useMemo(() => {
    // only the boot lid itself: where the deck edge stays near its crown. Past that the body
    // falls away to the quarters / tail lamps, and no trunk spoiler goes there.
    const top = Math.max(...dp.map((p) => p[2]));
    const zTop = Math.max(...dp.map((p) => p[1]));
    // the lid's trailing edge: near the crown in height, and not yet curling forward round the lamps
    const lid = dp.filter((p) => p[2] > top - (s.kind === "lip" ? 0.045 : 0.06) && p[1] > zTop - 0.065);
    const lidHalf = Math.max(...lid.map((p) => Math.abs(p[0])));
    const keep = lid.filter((p) => Math.abs(p[0]) <= lidHalf * Math.min(1, (s.span ?? 0.9) + 0.08));
    // resample the measured edge smoothly (the scan is ~7 cm apart)
    const curve = new THREE.CatmullRomCurve3(keep.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const fine = curve.getPoints(64).map((v) => [v.x, v.y, v.z] as [number, number, number]);
    const path = contour(fine, (t) => new THREE.Vector3(-t.z, 0, t.x), 0.002);
    for (const pp of path) { if (pp.out.z < 0) pp.out.multiplyScalar(-1); pp.p.z -= 0.05; }
    const c = s.chord, k = s.kick, wk = s.wicker ?? 0;
    const xs = path.map((pp) => pp.p.x), hx = Math.max(...xs.map(Math.abs)) || 1;
    // a duckbill pokes out further in the middle; a plain ducktail keeps its chord; the ends roll
    // off like a moulded part instead of stopping square
    const bowed = path.map((pp) => {
      const e = Math.abs(pp.p.x) / hx, taper = e > 0.9 ? 1 - ((e - 0.9) / 0.1) * 0.55 : 1;
      return { ...pp, scale: (1 + ((s.bow ?? 0) / Math.max(0.05, c)) * (1 - e ** 2)) * taper };
    });
    const sec: [number, number][] = wk
      ? [[-0.05, 0.004], [c * 0.5, k * 0.45], [c - 0.004, k], [c - 0.002, k + wk], [c + 0.004, k + wk], [c + 0.006, k - 0.012], [c * 0.55, k * 0.2 - 0.008], [-0.05, -0.006]]
      : [[-0.05, 0.004], [c * 0.5, k * 0.45], [c, k], [c + 0.006, k - 0.012], [c * 0.55, k * 0.2 - 0.008], [-0.05, -0.006]];
    return sweep(sec, bowed);
  }, [s, dp]);
  return <mesh geometry={geo} material={mat} castShadow />;
}

/* ───────── front lip / splitter ───────── */
function LipPart(props: { s: LipSpec; f: AeroFit; mat: THREE.Material; metal: THREE.Material }) {
  return (props.f.lipProfile?.length ?? 0) >= 6 ? <LipFitted {...props} /> : <LipGeneric {...props} />;
}

/** Splitter swept along this car's measured bumper edge. */
function LipFitted({ s, f, mat, metal }: { s: LipSpec; f: AeroFit; mat: THREE.Material; metal: THREE.Material }) {
  const g = useMemo(() => {
    const prof = f.lipProfile!;
    const half = Math.max(...prof.map((p) => Math.abs(p[0])));
    const path = contour(prof, (t) => new THREE.Vector3(t.z, 0, -t.x), -0.003);
    const d = s.depth, th = Math.max(0.008, s.thick);
    // section: tucks 10 cm under the bumper, sticks out `d`; a blade gets an upturned leading edge
    const sec: [number, number][] = s.kind === "splitter"
      ? [[-0.1, 0.004], [d - 0.012, 0.004], [d, -th * 0.35], [d - 0.006, -th], [-0.1, -th]]
      : [[-0.1, 0.004], [d * 0.7, 0.002], [d, 0.016], [d + 0.006, 0.008], [d * 0.75, -th], [-0.1, -th]];
    const scaled = path.map((pp) => ({ ...pp, scale: s.kind === "splitter" ? 1 - 0.3 * (pp.p.x / half) ** 2 : 1 }));
    const pieces = s.kind === "3piece"
      ? [scaled.filter((pp) => pp.p.x < -half * 0.36), scaled.filter((pp) => Math.abs(pp.p.x) <= half * 0.33), scaled.filter((pp) => pp.p.x > half * 0.36)].filter((x) => x.length > 1)
      : [scaled];
    const geos = pieces.map((pc) => sweep(sec, pc));
    const can = new THREE.Shape();
    can.moveTo(-0.02, 0); can.lineTo(0.13, -0.02); can.lineTo(0.01, -0.06); can.closePath();
    const canG = new THREE.ExtrudeGeometry(can, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 });
    canG.rotateX(-Math.PI / 2);
    const rod = new THREE.CylinderGeometry(0.005, 0.005, 0.1, 8);
    const fin = new THREE.BoxGeometry(0.006, 0.045, Math.max(0.06, d * 0.8));
    const at = (x: number) => path.reduce((b, pp) => (Math.abs(pp.p.x - x) < Math.abs(b.p.x - x) ? pp : b), path[0]);
    return { geos, canG, rod, fin, at, half };
  }, [s, f.lipProfile]);
  return (
    <group>
      {g.geos.map((ge, i) => <mesh key={i} geometry={ge} material={mat} castShadow />)}
      {s.rods && [0.45, -0.45].map((t) => { const pp = g.at(t * g.half); return <mesh key={t} geometry={g.rod} material={metal} position={[pp.p.x, pp.p.y + 0.05, pp.p.z + pp.out.z * s.depth * 0.6]} rotation={[0.45, 0, 0]} />; })}
      {s.fins && [1, -1].map((sd) => { const pp = g.at(sd * g.half * 0.94); return <mesh key={sd} geometry={g.fin} material={mat} position={[pp.p.x, pp.p.y + 0.022, pp.p.z + pp.out.z * s.depth * 0.45]} />; })}
      {s.canards > 0 && (f.canard ?? []).slice(0, s.canards).flatMap((c, i) => [1, -1].map((sd) => (
        <mesh key={`${i}${sd}`} geometry={g.canG} material={mat} position={[sd * (c[0] - 0.01), c[2], c[1]]} scale={[sd, 1, 1]} rotation={[0, sd * 0.2, sd * 0.1]} castShadow />
      )))}
    </group>
  );
}

function LipGeneric({ s, f, mat, metal }: { s: LipSpec; f: AeroFit; mat: THREE.Material; metal: THREE.Material }) {
  const g = useMemo(() => {
    const half = f.lipHalf;
    const curve = Math.min(0.32, half * s.wrap);
    const zOf = (x: number, inset: number) => f.front + inset + curve * (x / half) ** 4;
    const piece = (x0: number, x1: number) => {
      const sh = new THREE.Shape();
      const N = 18;
      for (let i = 0; i <= N; i++) {
        const x = x0 + ((x1 - x0) * i) / N;
        i === 0 ? sh.moveTo(x, zOf(x, 0.14)) : sh.lineTo(x, zOf(x, 0.14));
      }
      for (let i = N; i >= 0; i--) {
        const x = x0 + ((x1 - x0) * i) / N;
        // a splitter sticks out further in the middle; a blade follows the bumper
        const out = s.kind === "splitter" ? s.depth * (1 - 0.35 * (x / half) ** 2) : s.depth;
        sh.lineTo(x * 0.99, zOf(x, 0.14 - out - 0.03));
      }
      const ge = new THREE.ExtrudeGeometry(sh, { depth: s.thick, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003 });
      ge.rotateX(Math.PI / 2);
      return ge;
    };
    const parts = s.kind === "3piece" ? [piece(-half, -half * 0.36), piece(-half * 0.33, half * 0.33), piece(half * 0.36, half)] : [piece(-half, half)];
    const can = new THREE.Shape();
    can.moveTo(0, 0); can.lineTo(0.16, 0.0); can.lineTo(0.02, 0.045); can.closePath();
    const canG = new THREE.ExtrudeGeometry(can, { depth: 0.006, bevelEnabled: false });
    canG.rotateX(-Math.PI / 2);
    const fin = new THREE.BoxGeometry(0.006, 0.05, Math.max(0.06, s.depth * 0.8));
    const rod = new THREE.CylinderGeometry(0.005, 0.005, 0.11, 8);
    return { parts, canG, fin, rod, zOf, half };
  }, [s, f.front, f.lipHalf]);
  const y = f.lipY + 0.004;
  const zc = g.zOf(0, 0.14 - s.depth - 0.03);
  return (
    <group>
      {g.parts.map((p, i) => <mesh key={i} geometry={p} material={mat} position={[0, y, 0]} castShadow />)}
      {s.fins && [1, -1].map((sd) => <mesh key={sd} geometry={g.fin} material={mat} position={[sd * g.half * 0.93, y + 0.025, g.zOf(g.half * 0.93, 0.1 - s.depth * 0.4)]} />)}
      {s.rods && [0.45, -0.45].map((t) => <mesh key={t} geometry={g.rod} material={metal} position={[t * g.half, y + 0.055, zc + 0.04]} rotation={[0.35, 0, 0]} />)}
      {s.canards > 0 && [1, -1].map((sd) => (
        <group key={sd} position={[sd * (g.half * 0.98), y + 0.11, g.zOf(g.half, 0.2)]} scale={[sd, 1, 1]}>
          {Array.from({ length: s.canards }).map((_, i) => <mesh key={i} geometry={g.canG} material={mat} position={[0, i * 0.075, i * 0.03]} rotation={[0, -0.25, 0.12]} />)}
        </group>
      ))}
    </group>
  );
}

/* ───────── side skirts ───────── */
function SkirtPart(props: { s: SkirtSpec; f: AeroFit; mat: THREE.Material }) {
  return (props.f.sillProfile?.length ?? 0) >= 5 ? <SkirtFitted {...props} /> : <SkirtGeneric {...props} />;
}

/** Skirt blade swept along this car's measured rocker line (right side measured, left mirrored). */
function SkirtFitted({ s, f, mat }: { s: SkirtSpec; f: AeroFit; mat: THREE.Material }) {
  const g = useMemo(() => {
    // The rocker is almost a straight line. Raw ray hits jump between the sill, the door bottom and the
    // floor pan, which turns a swept blade into spikes — so fit it robustly before sweeping:
    // sort front→back, median-filter x, use one floor height (a gentle linear fit), then resample evenly.
    const raw = [...f.sillProfile!].sort((a, b) => a[1] - b[1]);
    const med = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
    const xs = raw.map((p, i) => med(raw.slice(Math.max(0, i - 2), i + 3).map((q) => q[0])));
    const ys = raw.map((p) => p[2]);
    const yMed = med(ys);
    const keep = raw.map((p, i) => i).filter((i) => Math.abs(ys[i] - yMed) < 0.03);
    const zs = keep.map((i) => raw[i][1]), yk = keep.map((i) => ys[i]);
    const zm = zs.reduce((a, b) => a + b, 0) / zs.length, ym = yk.reduce((a, b) => a + b, 0) / yk.length;
    let num = 0, den = 0; zs.forEach((z, k) => { num += (z - zm) * (yk[k] - ym); den += (z - zm) ** 2; });
    const slope = den > 1e-6 ? Math.max(-0.05, Math.min(0.05, num / den)) : 0;
    const xCurve = new THREE.CatmullRomCurve3(raw.map((p, i) => new THREE.Vector3(xs[i], 0, p[1])));
    const N = 24;
    const fitted: [number, number, number][] = Array.from({ length: N + 1 }, (_, i) => { const q = xCurve.getPoint(i / N); return [q.x, q.z, ym + slope * (q.z - zm)]; });
    const path = contour(fitted, (t) => new THREE.Vector3(t.z, 0, -t.x).multiplyScalar(-1), 0.02);
    // outward must point to +X on the measured (right) side
    for (const pp of path) if (pp.out.x < 0) pp.out.multiplyScalar(-1);
    const d = s.depth, dr = s.drop;
    const sec: [number, number][] = s.kind === "extension"
      ? [[-0.03, 0.03], [0.004, 0.03], [d * 0.7, -dr * 0.6], [d * 0.55, -dr], [-0.03, -dr * 0.8]]
      : [[-0.03, 0.03], [0.006, 0.03], [d, -dr * 0.45], [d, -dr * 0.7], [-0.03, -dr * 0.65]];
    const body = sweep(sec, path);
    const wl = new THREE.Shape();
    wl.moveTo(0, 0); wl.lineTo(0.09, 0); wl.lineTo(0.09, 0.075); wl.lineTo(0.02, 0.02); wl.closePath();
    const wing = new THREE.ExtrudeGeometry(wl, { depth: 0.006, bevelEnabled: false });
    wing.rotateY(Math.PI / 2);
    return { body, wing, end: path[path.length - 1], start: path[0] };
  }, [s, f.sillProfile]);
  return (
    <group>
      {[1, -1].map((sd) => (
        <group key={sd} scale={[sd, 1, 1]}>
          <mesh geometry={g.body} material={mat} castShadow />
          {s.winglet !== "none" && <mesh geometry={g.wing} material={mat} position={[g.end.p.x + s.depth * 0.5, g.end.p.y - s.drop * 0.5, g.end.p.z - 0.03]} />}
        </group>
      ))}
    </group>
  );
}

function SkirtGeneric({ s, f, mat }: { s: SkirtSpec; f: AeroFit; mat: THREE.Material }) {
  const g = useMemo(() => {
    const sk = new THREE.Shape();
    if (s.kind === "extension") {
      sk.moveTo(0, 0.05); sk.lineTo(0.012, 0.05); sk.lineTo(s.depth * 0.7, -s.drop * 0.6); sk.lineTo(s.depth * 0.55, -s.drop); sk.lineTo(-0.01, -s.drop * 0.8); sk.closePath();
    } else {
      sk.moveTo(0, 0); sk.lineTo(s.depth, -s.drop * 0.4); sk.lineTo(s.depth, -s.drop * 0.7); sk.lineTo(0, -s.drop * 0.6); sk.lineTo(-0.012, 0.045); sk.lineTo(-0.02, 0.045); sk.closePath();
    }
    const len = Math.max(0.6, f.sillZ1 - f.sillZ0);
    const body = new THREE.ExtrudeGeometry(sk, { depth: len, bevelEnabled: false });
    const wl = new THREE.Shape();
    wl.moveTo(0, 0); wl.lineTo(0.09, 0); wl.lineTo(0.09, 0.075); wl.lineTo(0.02, 0.02); wl.closePath();
    const wing = new THREE.ExtrudeGeometry(wl, { depth: 0.006, bevelEnabled: false });
    wing.rotateY(Math.PI / 2);
    return { body, wing, len };
  }, [s, f.sillZ0, f.sillZ1]);
  const y = f.sillY + 0.01;
  return (
    <group>
      {[1, -1].map((sd) => (
        <group key={sd} position={[sd * (f.sillX - 0.005), y, f.sillZ0]} scale={[sd, 1, 1]}>
          <mesh geometry={g.body} material={mat} castShadow />
          {s.winglet !== "none" && <mesh geometry={g.wing} material={mat} position={[s.depth * 0.6, -s.drop * 0.5, g.len - 0.03]} rotation={[0, 0, 0]} />}
          {s.winglet === "both" && <mesh geometry={g.wing} material={mat} position={[s.depth * 0.6, -s.drop * 0.5, 0.06]} rotation={[0, Math.PI, 0]} />}
        </group>
      ))}
    </group>
  );
}

/* ───────── rear diffuser ───────── */
function DiffPart(props: { s: DiffSpec; f: AeroFit; mat: THREE.Material; lamp: THREE.Material }) {
  return (props.f.rearProfile?.length ?? 0) >= 6 ? <DiffFitted {...props} /> : <DiffGeneric {...props} />;
}

/** Diffuser plate swept along this car's measured rear-bumper bottom edge, with strakes hanging below. */
function DiffFitted({ s, f, mat, lamp }: { s: DiffSpec; f: AeroFit; mat: THREE.Material; lamp: THREE.Material }) {
  const g = useMemo(() => {
    const all = f.rearProfile!;
    const half = Math.max(...all.map((p) => Math.abs(p[0])));
    const prof = all.filter((p) => Math.abs(p[0]) <= half * s.wide + 1e-3);
    const path = contour(prof.length >= 3 ? prof : all, (t) => new THREE.Vector3(-t.z, 0, t.x), -0.004);
    for (const pp of path) if (pp.out.z < 0) pp.out.multiplyScalar(-1);
    const d = s.depth;
    const sec: [number, number][] = [[-d, 0.004], [0.0, 0.004], [0.035, 0.03 + s.ramp * 0.08], [0.042, 0.02 + s.ramp * 0.08], [0.0, -0.012], [-d, -0.012]];
    const plate = sweep(sec, path);
    const fh = Math.min(0.065, s.finH * 0.5);
    const fin = new THREE.Shape();
    fin.moveTo(0, 0); fin.lineTo(d + 0.03, 0); fin.lineTo(d + 0.02, -fh); fin.lineTo(d * 0.3, -0.008); fin.closePath();
    const finG = new THREE.ExtrudeGeometry(fin, { depth: 0.007, bevelEnabled: false });
    finG.rotateY(-Math.PI / 2);
    // strakes never run through a tailpipe
    const clearOfTips = (x: number) => !(f.tips ?? []).some((t) => Math.abs(t.x - x) < t.rx + 0.035);
    const xs = Array.from({ length: s.fins }, (_, i) => {
      const x0 = path[0].p.x + 0.05, x1 = path[path.length - 1].p.x - 0.05;
      return s.fins === 1 ? 0 : x0 + ((x1 - x0) * i) / (s.fins - 1);
    }).filter(clearOfTips);
    const at = (x: number) => path.reduce((b, pp) => (Math.abs(pp.p.x - x) < Math.abs(b.p.x - x) ? pp : b), path[0]);
    return { plate, finG, xs, at, light: new THREE.BoxGeometry(0.06, 0.035, 0.012) };
  }, [s, f.rearProfile, f.tips]);
  return (
    <group>
      <mesh geometry={g.plate} material={mat} castShadow />
      {g.xs.map((x) => { const pp = g.at(x); return <mesh key={x} geometry={g.finG} material={mat} position={[x + 0.0035, pp.p.y - 0.01, pp.p.z - s.depth]} />; })}
    </group>
  );
}

function DiffGeneric({ s, f, mat, lamp }: { s: DiffSpec; f: AeroFit; mat: THREE.Material; lamp: THREE.Material }) {
  const W = f.diffHalf * 2 * s.wide;
  const g = useMemo(() => {
    const plate = new THREE.BoxGeometry(W, 0.012, s.depth);
    const fin = new THREE.Shape();
    const fh = s.finH * 0.55;
    fin.moveTo(0, fh); fin.lineTo(s.depth, fh); fin.lineTo(s.depth * 0.96, 0); fin.lineTo(s.depth * 0.3, fh - 0.01); fin.closePath();
    const finG = new THREE.ExtrudeGeometry(fin, { depth: 0.008, bevelEnabled: false });
    finG.rotateY(-Math.PI / 2);
    return { plate, finG, light: new THREE.BoxGeometry(0.06, 0.035, 0.012) };
  }, [W, s.depth, s.finH]);
  const xs = Array.from({ length: s.fins }, (_, i) => (s.fins === 1 ? 0 : -W / 2 + 0.06 + ((W - 0.12) * i) / (s.fins - 1)));
  return (
    <group position={[0, f.diffY - 0.005, f.rear - s.depth / 2 - 0.07]} rotation={[-s.ramp * 0.6, 0, 0]}>
      <mesh geometry={g.plate} material={mat} castShadow />
      {xs.map((x) => <mesh key={x} geometry={g.finG} material={mat} position={[x + 0.004, -s.finH * 0.55 + 0.004, -s.depth / 2]} />)}
    </group>
  );
}

/** A freshly fitted part glows orange for a moment, so the change is impossible to miss. */
function Flash({ children, quiet = false }: { children: React.ReactNode; quiet?: boolean }) {
  const g = useRef<THREE.Group>(null);
  // parts already on the car when the scene opens don't flash — only ones the user just added
  const t = useRef(quiet ? 99 : 0);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff6a1f", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), []);
  const overlays = useRef<THREE.Mesh[]>([]);
  useEffect(() => {
    const grp = g.current;
    if (!grp) return;
    const made: THREE.Mesh[] = [];
    grp.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.flash) return;
      const ov = new THREE.Mesh(m.geometry, glow);
      ov.userData.flash = true;
      ov.scale.setScalar(1.015);
      m.add(ov);
      made.push(ov);
    });
    overlays.current = made;
    return () => { for (const o of made) o.parent?.remove(o); };
  }, [glow]);
  useFrame((_, dt) => {
    if (t.current > 1.6) return;
    t.current += Math.min(dt, 1 / 30);
    const k = t.current < 0.25 ? t.current / 0.25 : Math.max(0, 1 - (t.current - 0.25) / 1.35);
    glow.opacity = 0.85 * k * (0.75 + 0.25 * Math.sin(t.current * 18));
  });
  return <group ref={g}>{children}</group>;
}
