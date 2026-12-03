import * as THREE from "three";

let carbonTex: THREE.CanvasTexture | null = null;

/** Procedural 2x2 twill carbon-fibre weave (no external texture needed). */
export function carbonTexture() {
  if (carbonTex || typeof document === "undefined") return carbonTex!;
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0b0c";
  g.fillRect(0, 0, s, s);
  const n = 8;
  const cell = s / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const horiz = (x + y) % 4 < 2;
      const grd = horiz ? g.createLinearGradient(x * cell, 0, (x + 1) * cell, 0) : g.createLinearGradient(0, y * cell, 0, (y + 1) * cell);
      grd.addColorStop(0, "#151517");
      grd.addColorStop(0.5, horiz ? "#3a3b40" : "#2a2b2f");
      grd.addColorStop(1, "#121214");
      g.fillStyle = grd;
      g.fillRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
    }
  carbonTex = new THREE.CanvasTexture(c);
  carbonTex.wrapS = carbonTex.wrapT = THREE.RepeatWrapping;
  carbonTex.colorSpace = THREE.SRGBColorSpace;
  carbonTex.anisotropy = 8;
  return carbonTex;
}

export function carbonMaterial(repeat = 6) {
  const t = carbonTexture().clone();
  t.needsUpdate = true;
  t.repeat.set(repeat, repeat);
  return new THREE.MeshPhysicalMaterial({ map: t, color: "#ffffff", metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
}

export const gloss = (hex: string) => new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0.3, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
