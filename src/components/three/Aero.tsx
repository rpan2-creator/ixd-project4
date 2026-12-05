"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AeroFit } from "./analyze";
import { carbonMaterial, gloss } from "./materials";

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

export function Aero({ lip, skirts, diffuser, wing, fit = FERRARI_FIT, finish = "carbon", paint, keys = {} }: { lip: boolean; skirts: boolean; diffuser: boolean; wing: WingStyle; fit?: AeroFit; finish?: AeroFinish; paint?: THREE.Material; keys?: Partial<Record<"lip" | "skirts" | "diffuser" | "wing", string>> }) {
  const mats = useMemo(() => {
    const carbon = carbonMaterial(14);
    const matte = carbonMaterial(14);
    matte.clearcoat = 0.15;
    matte.roughness = 0.65;
    return { carbon, matte, gloss: gloss("#070709") };
  }, []);
  const mat: THREE.Material = finish === "paint" && paint ? paint : finish === "gloss" ? mats.gloss : finish === "matte" ? mats.matte : mats.carbon;

  const f = fit;
  const geo = useMemo(() => {
    // front splitter, curved back toward the corners
    const half = f.lipHalf;
    const lipShape = new THREE.Shape();
    const N = 28;
    const curve = Math.min(0.3, half * 0.3);
    const zOf = (x: number, inset: number) => f.front + inset + curve * (x / half) ** 4;
    for (let i = 0; i <= N; i++) {
      const x = -half + (2 * half * i) / N;
      i === 0 ? lipShape.moveTo(x, zOf(x, 0.16)) : lipShape.lineTo(x, zOf(x, 0.16));
    }
    for (let i = N; i >= 0; i--) {
      const x = -half + (2 * half * i) / N;
      lipShape.lineTo(x * 0.985, zOf(x, -0.045));
    }
    const lipG = new THREE.ExtrudeGeometry(lipShape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003 });
    lipG.rotateX(Math.PI / 2);

    // side skirt blade (L profile) between the wheels
    const sk = new THREE.Shape();
    sk.moveTo(0, 0);
    sk.lineTo(0.065, -0.012);
    sk.lineTo(0.065, -0.024);
    sk.lineTo(0, -0.02);
    sk.lineTo(-0.012, 0.045);
    sk.lineTo(-0.02, 0.045);
    sk.closePath();
    const skLen = Math.max(0.6, f.sillZ1 - f.sillZ0);
    const skG = new THREE.ExtrudeGeometry(sk, { depth: skLen, bevelEnabled: false });

    // diffuser plate + strakes
    const dW = f.diffHalf * 2;
    const dif = new THREE.BoxGeometry(dW, 0.012, 0.32);
    const fin = new THREE.BoxGeometry(0.01, 0.1, 0.3);

    const span = Math.min(1.78, f.deckHalf * 2.02);
    // trunk lip spoiler
    const tl = new THREE.Shape();
    tl.moveTo(0, 0);
    tl.lineTo(0.07, 0.022);
    tl.lineTo(0.075, 0.014);
    tl.lineTo(0.01, -0.006);
    tl.closePath();
    const tlG = along(tl, span * 0.86);
    // ducktail wedge
    const dt = new THREE.Shape();
    dt.moveTo(0, 0);
    dt.lineTo(0.17, 0.055);
    dt.lineTo(0.18, 0.038);
    dt.lineTo(0.02, -0.012);
    dt.closePath();
    const dtG = along(dt, span * 0.82);

    // GT wing + end plates + struts
    const wingG = along(airfoil(0.3, 0.036), span);
    const plate = new THREE.Shape();
    plate.moveTo(-0.05, -0.08);
    plate.lineTo(0.35, -0.055);
    plate.lineTo(0.37, 0.1);
    plate.lineTo(0.02, 0.065);
    plate.closePath();
    const plateG = new THREE.ExtrudeGeometry(plate, { depth: 0.008, bevelEnabled: false });
    plateG.rotateY(-Math.PI / 2);
    const strut = new THREE.Shape();
    strut.moveTo(0, 0);
    strut.lineTo(0.1, 0);
    strut.lineTo(0.065, 0.22);
    strut.lineTo(0.02, 0.22);
    strut.closePath();
    const strutG = new THREE.ExtrudeGeometry(strut, { depth: 0.012, bevelEnabled: false });
    strutG.rotateY(-Math.PI / 2);
    // swan-neck strut: rises from the deck, hooks over and holds the wing from the top
    const sw = new THREE.Shape();
    sw.moveTo(0, 0);
    sw.lineTo(0.09, 0);
    sw.bezierCurveTo(0.1, 0.12, 0.2, 0.2, 0.25, 0.3);
    sw.lineTo(0.27, 0.36);
    sw.lineTo(0.2, 0.36);
    sw.bezierCurveTo(0.16, 0.28, 0.06, 0.16, 0, 0);
    const swG = new THREE.ExtrudeGeometry(sw, { depth: 0.014, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 });
    swG.rotateY(-Math.PI / 2);
    return { lipG, skG, skLen, dif, fin, tlG, dtG, wingG, plateG, strutG, swG, span };
  }, [f.front, f.lipHalf, f.sillZ0, f.sillZ1, f.diffHalf, f.deckHalf]);

  const strutX = Math.min(0.48, geo.span * 0.27);
  return (
    <group>
      {lip && <Flash key={`lip${keys.lip ?? ""}`}><mesh geometry={geo.lipG} material={mat} position={[0, f.lipY + 0.004, 0]} castShadow /></Flash>}
      {skirts && (
        <Flash key={`sk${keys.skirts ?? ""}`}>
          <mesh geometry={geo.skG} material={mat} position={[f.sillX - 0.005, f.sillY + 0.01, f.sillZ0]} castShadow />
          <mesh geometry={geo.skG} material={mat} position={[-f.sillX + 0.005, f.sillY + 0.01, f.sillZ0]} scale={[-1, 1, 1]} castShadow />
        </Flash>
      )}
      {diffuser && (
        <Flash key={`df${keys.diffuser ?? ""}`}><group position={[0, f.diffY - 0.01, f.rear - 0.17]}>
          <mesh geometry={geo.dif} material={mats.matte} />
          {[-0.6, -0.3, 0, 0.3, 0.6].map((t) => (
            <mesh key={t} geometry={geo.fin} material={mats.matte} position={[t * f.diffHalf, -0.05, 0.01]} />
          ))}
        </group></Flash>
      )}
      <Flash key={`w${wing}${keys.wing ?? ""}`}>
      {wing === "trunklip" && <mesh geometry={geo.tlG} material={mat} position={[0, f.deckY - 0.005, f.deckZ + 0.12]} castShadow />}
      {wing === "ducktail" && <mesh geometry={geo.dtG} material={mat} position={[0, f.deckY - 0.01, f.deckZ + 0.06]} castShadow />}
      {wing === "gtwing" && (
        <group position={[0, f.deckY - 0.01, f.deckZ - 0.05]}>
          <mesh geometry={geo.strutG} material={mat} position={[strutX, 0, 0]} />
          <mesh geometry={geo.strutG} material={mat} position={[-strutX, 0, 0]} />
          <mesh geometry={geo.wingG} material={mat} position={[0, 0.23, -0.02]} rotation={[-0.12, 0, 0]} castShadow />
          <mesh geometry={geo.plateG} material={mat} position={[geo.span / 2 + 0.006, 0.2, -0.02]} />
          <mesh geometry={geo.plateG} material={mat} position={[-geo.span / 2 - 0.002, 0.2, -0.02]} />
        </group>
      )}
      {wing === "swan" && (
        <group position={[0, f.deckY - 0.01, f.deckZ - 0.14]}>
          <mesh geometry={geo.swG} material={mat} position={[strutX, 0, 0]} />
          <mesh geometry={geo.swG} material={mat} position={[-strutX, 0, 0]} />
          <mesh geometry={geo.wingG} material={mat} position={[0, 0.31, 0.12]} rotation={[-0.1, 0, 0]} castShadow />
          <mesh geometry={geo.plateG} material={mat} position={[geo.span / 2 + 0.006, 0.28, 0.12]} />
          <mesh geometry={geo.plateG} material={mat} position={[-geo.span / 2 - 0.002, 0.28, 0.12]} />
        </group>
      )}
      </Flash>
    </group>
  );
}

/** A freshly fitted part glows orange for a moment, so the change is impossible to miss. */
function Flash({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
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
