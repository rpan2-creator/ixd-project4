"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { carbonMaterial } from "./materials";

/* Bolt-on aero for the reference body. Coordinates: front = -Z, rear = +Z, up = +Y.
   Positions are tuned to the reference model; production uses per-platform meshes. */

const Z_FRONT = -2.2;
const Z_REAR = 2.2;

function airfoil(chord: number, thick: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(chord * 0.15, thick, chord * 0.55, thick * 1.1, chord, thick * 0.15);
  s.lineTo(chord, 0);
  s.bezierCurveTo(chord * 0.6, -thick * 0.15, chord * 0.2, -thick * 0.2, 0, 0);
  return s;
}

export function Aero({ lip, skirts, diffuser, wing, lift = 0 }: { lip: boolean; skirts: boolean; diffuser: boolean; wing: "none" | "ducktail" | "gtwing"; lift?: number }) {
  const mat = useMemo(() => carbonMaterial(14), []);
  const matte = useMemo(() => { const m = carbonMaterial(14); m.clearcoat = 0.2; m.roughness = 0.6; return m; }, []);
  const geo = useMemo(() => {
    // front splitter: a plate following the bumper curve in plan view
    const lipShape = new THREE.Shape();
    const N = 24;
    const half = 0.86;
    for (let i = 0; i <= N; i++) {
      const x = -half + (2 * half * i) / N;
      const z = Z_FRONT + 0.12 + 0.26 * (x / half) ** 2;
      i === 0 ? lipShape.moveTo(x, z) : lipShape.lineTo(x, z);
    }
    for (let i = N; i >= 0; i--) {
      const x = -half + (2 * half * i) / N;
      const z = Z_FRONT + 0.03 + 0.26 * (x / half) ** 2;
      lipShape.lineTo(x * 0.98, z);
    }
    const lipG = new THREE.ExtrudeGeometry(lipShape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003 });
    lipG.rotateX(Math.PI / 2);

    // side skirt blade: L profile extruded along Z
    const sk = new THREE.Shape();
    sk.moveTo(0, 0);
    sk.lineTo(0.06, -0.01);
    sk.lineTo(0.06, -0.022);
    sk.lineTo(0, -0.018);
    sk.lineTo(-0.012, 0.05);
    sk.lineTo(-0.02, 0.05);
    sk.closePath();
    const skG = new THREE.ExtrudeGeometry(sk, { depth: 1.86, bevelEnabled: false });

    // diffuser: plate + fins
    const dif = new THREE.BoxGeometry(1.3, 0.012, 0.3);
    const fin = new THREE.BoxGeometry(0.01, 0.09, 0.28);

    // ducktail wedge
    const dt = new THREE.Shape();
    dt.moveTo(0, 0);
    dt.lineTo(0.16, 0.05);
    dt.lineTo(0.17, 0.035);
    dt.lineTo(0.02, -0.012);
    dt.closePath();
    const dtG = new THREE.ExtrudeGeometry(dt, { depth: 1.3, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004 });
    dtG.rotateY(-Math.PI / 2);
    dtG.translate(0.65, 0, 0);

    // GT wing
    const wingG = new THREE.ExtrudeGeometry(airfoil(0.3, 0.035), { depth: 1.72, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003 });
    wingG.rotateY(-Math.PI / 2);
    wingG.translate(0.86, 0, 0);
    const plate = new THREE.Shape();
    plate.moveTo(-0.04, -0.07);
    plate.lineTo(0.34, -0.05);
    plate.lineTo(0.36, 0.09);
    plate.lineTo(0.02, 0.06);
    plate.closePath();
    const plateG = new THREE.ExtrudeGeometry(plate, { depth: 0.008, bevelEnabled: false });
    plateG.rotateY(-Math.PI / 2);
    const strut = new THREE.Shape();
    strut.moveTo(0, 0);
    strut.lineTo(0.09, 0);
    strut.lineTo(0.06, 0.2);
    strut.lineTo(0.02, 0.2);
    strut.closePath();
    const strutG = new THREE.ExtrudeGeometry(strut, { depth: 0.012, bevelEnabled: false });
    strutG.rotateY(-Math.PI / 2);
    return { lipG, skG, dif, fin, dtG, wingG, plateG, strutG };
  }, []);

  return (
    <group position={[0, -lift, 0]}>
      {lip && <mesh geometry={geo.lipG} material={mat} position={[0, 0.115, 0]} castShadow />}
      {skirts && (
        <>
          <mesh geometry={geo.skG} material={mat} position={[0.93, 0.14, -0.76]} castShadow />
          <mesh geometry={geo.skG} material={mat} position={[-0.93, 0.14, -0.76]} scale={[-1, 1, 1]} castShadow />
        </>
      )}
      {diffuser && (
        <group position={[0, 0.25, Z_REAR - 0.32]}>
          <mesh geometry={geo.dif} material={matte} />
          {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
            <mesh key={x} geometry={geo.fin} material={matte} position={[x, 0.05, 0.01]} />
          ))}
        </group>
      )}
      {wing === "ducktail" && <mesh geometry={geo.dtG} material={mat} position={[0, 0.965, Z_REAR - 0.3]} castShadow />}
      {wing === "gtwing" && (
        <group position={[0, 0.96, Z_REAR - 0.4]}>
          <mesh geometry={geo.strutG} material={mat} position={[0.42, 0, 0]} />
          <mesh geometry={geo.strutG} material={mat} position={[-0.42, 0, 0]} />
          <mesh geometry={geo.wingG} material={mat} position={[0, 0.21, 0]} rotation={[-0.12, 0, 0]} castShadow />
          <mesh geometry={geo.plateG} material={mat} position={[0.87, 0.18, 0]} />
          <mesh geometry={geo.plateG} material={mat} position={[-0.86, 0.18, 0]} />
        </group>
      )}
    </group>
  );
}
