import * as THREE from "three";
import { acceleratedRaycast, computeBoundsTree } from "three-mesh-bvh";
import type { ModelAnalysis } from "@/lib/models";

/* Turns an arbitrary car GLB into a configurable car.
   Output convention (same as the rest of the studio): metres, +Y up, front = -Z, ground at y = 0,
   centred on x = 0 / z = 0. */

export type WheelInfo = { center: THREE.Vector3; radius: number; width: number; front: boolean; side: 1 | -1; meshes: THREE.Object3D[] };
export type AeroFit = {
  front: number; rear: number;
  lipY: number; lipHalf: number;
  sillY: number; sillX: number; sillZ0: number; sillZ1: number;
  diffY: number; diffHalf: number;
  deckY: number; deckZ: number; deckHalf: number;
  /** measured body contours ([x, z, y] in metres) so bolt-on parts follow this exact car's surfaces */
  lipProfile?: [number, number, number][];
  sillProfile?: [number, number, number][];
  rearProfile?: [number, number, number][];
  deckProfile?: [number, number, number][];
  canard?: [number, number, number][];
  /** factory exhaust tip openings found in the rear bumper (car space, metres) */
  tips?: { x: number; y: number; z: number; rx: number; ry: number }[];
};
export type CarAnalysis = {
  rotation: THREE.Euler; // applied to the raw scene
  scale: number;
  offset: THREE.Vector3; // applied after rotation+scale
  wheels: WheelInfo[];
  canSwap: boolean;
  frontGuess: "names" | "lights" | "exhaust" | "default" | "manual";
  mats: { paint: THREE.Material[]; glass: THREE.Material[]; tails: THREE.Material[]; heads: THREE.Material[]; interior: THREE.Material[]; exhaust: THREE.Material[]; trim: THREE.Material[] };
  factoryHex: string;
  fit: AeroFit;
  /** factory rear spoiler meshes: hidden when an aftermarket wing replaces them */
  spoiler: THREE.Mesh[];
  /** factory tailpipe meshes (named in the file): hidden when an aftermarket exhaust is fitted */
  exhaustMeshes: THREE.Mesh[];
  /** factory wing triangles merged into larger meshes: swap index to `cut` to remove them */
  wingCut: { m: THREE.Mesh; full: THREE.BufferAttribute | null; cut: THREE.BufferAttribute }[];
  size: { length: number; width: number; height: number; wheelbase: number };
};

let SHARED_PREFIX = "";
const cn = (m: THREE.Material) => (SHARED_PREFIX && m.name.startsWith(SHARED_PREFIX) ? m.name.slice(SHARED_PREFIX.length) : m.name);
function setSharedPrefix(names: string[]) {
  SHARED_PREFIX = "";
  const list = names.filter(Boolean);
  if (list.length < 4) return;
  let p = list[0];
  for (const n of list) while (p && !n.startsWith(p)) p = p.slice(0, -1);
  if (p.length >= 8) SHARED_PREFIX = p;
}
const WHEEL_RE = /(wheel|tire|tyre|rim\b|rims|reifen|felge|\brad\b|_rad_|brake|disc\b|disk|caliper|bremse|hub\b|lug|spoke|wheels|pneu|roue)/i;
const NOT_WHEEL_RE = /(steering|spare|lenkrad|wheel_?arch|wheelarch|wheel_?well|fender|liner|housing|mudflap)/i;
const JUNK_RE = /(ground|floor|plane\b|shadow|backdrop|studio|platform|turntable|podium|stage|environment|background|sky)/i;
const GLASS_RE = /(glass|window|windshield|windscreen|scheibe|\bglas\b|vitre|cristal|vidrio|visor)/i;
const PAINT_RE = /(paint|carpaint|car_paint|body|lack|exterior|coat|karosserie|shell|main_?colou?r|colou?r_?main|bodywork|carroserie|carrosserie)/i;
const PAINT_NEG = /(glass|window|chrome|tire|tyre|rubber|interior|seat|light|lamp|grill|mirror_?glass|plastic|black|trim|carbon|rim|wheel|brake|logo|badge|emblem|plate|license|engine|chassis|under|leather|dash|emiss|caliper|disc|exhaust|metal_?dark|matte_?black|reflector|bulb|\bled\b|_led|led_)/i;
const OPAQUE_RE = /(paint|body|chrome|tire|tyre|rim|wheel|black|plastic|interior|seat|plate|lic|metal|rubber|brake|disk|disc|carbon|trim|grill|logo|badge|leather|chassis|engine|mechanical|white|silver|grey|gray)/i;
const TAIL_RE = /(glass_?red|red_?glass|redglass|tail|rear_?light|taillight|brake_?light|\bstop|rücklicht|rucklicht|backlight|lamp_?r|light_?r\b|red_?light|light_?red|redglass|red_glass)/i;
const HEAD_RE = /(head|front_?light|headlight|scheinwerfer|lamp_?f|light_?f\b|projector)/i;
const INT_RE = /(seat|leather|interior|upholster|leder|cabin|carpet|stitch)/i;
const LAMP_ALL = /(light|lamp|\bled\b|drl|lens|signal|indicator|blinker|turn|reflector|headl|taill|projector|bulb|red_?glass|glass_?red)/i;
const EXH_RE = /(exhaust|muffler|tailpipe|auspuff|\btips?\b)/i;
const TRIM_RE = /(splitter|lip\b|diffuser|mirror_?cap|spoiler|side_?skirt)/i;
const FRONT_RE = /(front|head|\bfl\b|\bfr\b|_fl|_fr|bonnet|hood|grille|grill|bumper_?f|vorne)/i;
const REAR_RE = /(rear|tail|back|trunk|boot|\brl\b|\brr\b|_rl|_rr|exhaust|muffler|bumper_?r|hinten|diffuser)/i;

const hide = (o: THREE.Object3D) => {
  o.visible = false;
  o.userData.hidden = true;
};
const matsOf = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material : [m.material]);

function visibleMeshes(root: THREE.Object3D) {
  const out: THREE.Mesh[] = [];
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry) out.push(m);
  });
  return out;
}

function meshBox(m: THREE.Mesh) {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
}

function boxOf(meshes: THREE.Mesh[]) {
  const b = new THREE.Box3();
  meshes.forEach((m) => b.union(meshBox(m)));
  return b;
}

const triCount = (m: THREE.Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position?.count ?? 0) / 3;

/** Split one mesh that contains several wheels into one mesh per corner (by triangle centroid). */
function splitByCorner(mesh: THREE.Mesh, cx: number, cz: number) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const pos = g.attributes.position;
  const mw = mesh.matrixWorld;
  const buckets = new Map<string, number[]>();
  const v = new THREE.Vector3();
  for (let t = 0; t < pos.count; t += 3) {
    let sx = 0, sz = 0;
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, t + k).applyMatrix4(mw);
      sx += v.x; sz += v.z;
    }
    const key = `${sx / 3 > cx ? "R" : "L"}${sz / 3 > cz ? "B" : "F"}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(t);
  }
  const parts: THREE.Mesh[] = [];
  for (const [key, tris] of buckets) {
    const ng = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) {
      const a = g.attributes[name] as THREE.BufferAttribute;
      const arr = new (a.array.constructor as Float32ArrayConstructor)(tris.length * 3 * a.itemSize);
      tris.forEach((t, i) => {
        for (let k = 0; k < 3; k++) for (let c = 0; c < a.itemSize; c++) arr[(i * 3 + k) * a.itemSize + c] = a.array[(t + k) * a.itemSize + c];
      });
      ng.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
    }
    if (Array.isArray(mesh.material)) ng.addGroup(0, tris.length * 3, 0);
    const p = new THREE.Mesh(ng, mesh.material);
    p.name = `${mesh.name}__${key}`;
    p.castShadow = p.receiveShadow = true;
    p.position.copy(mesh.position);
    p.quaternion.copy(mesh.quaternion);
    p.scale.copy(mesh.scale);
    mesh.parent?.add(p);
    p.updateMatrixWorld(true);
    parts.push(p);
  }
  hide(mesh);
  mesh.userData.splitInto = parts;
  return parts;
}

export function analyzeCar(raw: THREE.Object3D, hints: ModelAnalysis = {}, tireDiaM = 0.66): CarAnalysis {
  const T0 = performance.now();
  const timing: Record<string, number> = {};
  const mark = (k: string) => { timing[k] = Math.round(performance.now() - T0); };
  // ── 0. drop studio junk
  raw.updateMatrixWorld(true);
  {
    const names = new Set<string>();
    raw.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) names.add(x.name); });
    setSharedPrefix([...names]);
  }
  let meshes = visibleMeshes(raw);
  const all = boxOf(meshes);
  const allSize = all.getSize(new THREE.Vector3());
  const maxDim = Math.max(allSize.x, allSize.y, allSize.z);
  for (const m of meshes) {
    const b = meshBox(m).getSize(new THREE.Vector3());
    const flat = [b.x, b.y, b.z].sort((a, c) => a - c);
    const isPlane = flat[0] < maxDim * 0.004 && flat[1] > maxDim * 0.9;
    if (isPlane || (JUNK_RE.test(m.name) && !WHEEL_RE.test(m.name) && flat[0] < maxDim * 0.05)) hide(m);
  }

  // ── 0b. "tuning pack" files ship every kit variant switched on at once (stock + carbon + gold trim,
  // three bumpers, two sets of fenders...). Keep one variant of each part — the factory one — so the
  // car looks like the real car, and so our parts are not drawn on top of someone else's kit.
  {
    const vis = visibleMeshes(raw);
    const TUNER = /^(keyvany|manhart|mansory|liberty|lbwk|lb_|wb_|widebody|rocket_?bunny|pandem|novitec|hamann|schnitzer|prior_|zacoe|rowen|varis|vorsteiner|hycade|adro|robot_|darwin)/i;
    const FIN = ["", "blk", "black", "p", "paint", "alu", "chrome", "comp", "cs", "sport", "dark", "wide", "cf", "carbon", "gold"];
    const ADDON = /(spoiler|wing|lip|splitter|diffuser|canard|skirt)/i;
    const partOf = (m: THREE.Mesh) => {
      let n = m.name.replace(/_\d+$/, "");
      for (const x of matsOf(m)) if (x?.name && n.endsWith(`_${x.name}`)) { n = n.slice(0, -(x.name.length + 1)); break; }
      return n.replace(/\d+$/, "").replace(/_+$/, "");
    };
    const parts = vis.map((m) => ({ m, n: partOf(m) }));
    const tunerN = parts.filter((p) => TUNER.test(p.n)).length;
    const hiddenNames: string[] = [];
    const drop = (m: THREE.Mesh, why: string) => { hide(m); hiddenNames.push(`${why}:${m.name}`); };
    if (tunerN && tunerN < parts.length * 0.4) {
      // a kit part goes, unless the file has no factory part for that role (some packs model the
      // stock diffuser / tailpipes only as kit pieces) — then keep one brand's pieces for it
      const first = new Map<string, number>();
      for (const p of parts) if (!TUNER.test(p.n)) { const t = p.n.split("_")[0]; first.set(t, (first.get(t) ?? 0) + 1); }
      const top = [...first.entries()].sort((a2, b2) => b2[1] - a2[1])[0];
      const pre = top && top[1] > (parts.length - tunerN) * 0.5 ? `${top[0]}_` : "";
      const coreOf = (n: string) => (pre && n.startsWith(pre) ? n.slice(pre.length) : n).replace(TUNER, "").replace(/^_+/, "").split("_")[0].toLowerCase();
      const stock = new Set(parts.filter((p) => !TUNER.test(p.n)).map((p) => coreOf(p.n)));
      const ROLE = /^(diffuser|muffler|exhaust|bumper|skirt|sideskirt|lip|splitter|fender|hood|bonnet|grille|grill|valance)$/;
      const brandOf = (n: string) => (n.match(TUNER)?.[1] ?? "").toLowerCase();
      const missing = parts.filter((p) => TUNER.test(p.n) && ROLE.test(coreOf(p.n)) && !stock.has(coreOf(p.n)));
      const cover = new Map<string, Set<string>>();
      for (const p of missing) { const b = brandOf(p.n); const set = cover.get(b) ?? new Set<string>(); set.add(coreOf(p.n)); cover.set(b, set); }
      const best = [...cover.entries()].sort((a2, b2) => b2[1].size - a2[1].size || a2[0].localeCompare(b2[0]))[0]?.[0];
      for (const p of parts) {
        if (!TUNER.test(p.n)) continue;
        const keep = best && brandOf(p.n) === best && ROLE.test(coreOf(p.n)) && !stock.has(coreOf(p.n));
        if (!keep) drop(p.m, "kit");
      }
    }
    const groups = new Map<string, { m: THREE.Mesh; fin: string }[]>();
    const finRe = new RegExp(`^(.*?)_(${FIN.filter(Boolean).join("|")})$`, "i");
    for (const p of parts) {
      if (p.m.userData.hidden) continue;
      const mt = p.n.match(finRe);
      const base = (mt ? mt[1] : p.n).toLowerCase(), fin = mt ? mt[2].toLowerCase() : "";
      const g = groups.get(base) ?? [];
      g.push({ m: p.m, fin });
      groups.set(base, g);
    }
    for (const [base, g] of groups) {
      const fins = [...new Set(g.map((x) => x.fin))];
      if (fins.length >= 2) {
        const keep = fins.sort((a2, b2) => FIN.indexOf(a2) - FIN.indexOf(b2))[0];
        for (const x of g) if (x.fin !== keep) drop(x.m, "variant");
      } else if ((fins[0] === "cf" || fins[0] === "carbon" || fins[0] === "wide") && ADDON.test(base) && g.length <= 4) {
        for (const x of g) drop(x.m, "addon");
      }
    }
    if (typeof window !== "undefined") (window as unknown as { __variantsHidden?: string[] }).__variantsHidden = hiddenNames;
  }

  // stray parts far from the car (logos, lights, cameras left in the scene)
  {
    const vis = visibleMeshes(raw);
    const cs = vis.map((m) => meshBox(m).getCenter(new THREE.Vector3()));
    const big = vis.map((m) => { const z = meshBox(m).getSize(new THREE.Vector3()); return Math.max(z.x, z.y, z.z) > maxDim * 0.3; });
    const q = (arr: number[], p: number) => [...arr].sort((a, b) => a - b)[Math.floor((arr.length - 1) * p)];
    for (const ax of ["x", "y", "z"] as const) {
      const v = cs.map((c) => c[ax]);
      const lo = q(v, 0.08), hi = q(v, 0.92), E = Math.max(hi - lo, 1e-6);
      vis.forEach((m, i) => {
        if (big[i]) return; // a body panel is never a stray: strays are logos, lights, cameras
        if (cs[i][ax] < lo - 0.7 * E || cs[i][ax] > hi + 0.7 * E) hide(m);
      });
    }
  }

  // ── 1. orientation (up axis + length along Z)
  const rot = new THREE.Euler(0, 0, 0, "YXZ");
  const wrap = new THREE.Group();
  const holder = raw.parent;
  wrap.add(raw);
  const apply = () => {
    wrap.rotation.copy(rot);
    wrap.updateMatrixWorld(true);
  };
  apply();
  meshes = visibleMeshes(raw);
  let size = boxOf(meshes).getSize(new THREE.Vector3());
  if (hints.upFix === "x") rot.z = Math.PI / 2;
  else if (hints.upFix === "-x") rot.z = -Math.PI / 2;
  else if (hints.upFix === "z") rot.x = -Math.PI / 2;
  else if (hints.upFix === "-z") rot.x = Math.PI / 2;
  else if (size.y > Math.max(size.x, size.z) * 0.98) rot.x = -Math.PI / 2; // Z-up export
  apply();
  size = boxOf(meshes).getSize(new THREE.Vector3());
  if (size.x > size.z) rot.y += Math.PI / 2;
  apply();

  // ── 2. wheels
  const detect = () => {
    const box = boxOf(meshes.filter((m) => m.visible));
    const S = box.getSize(new THREE.Vector3());
    const C = box.getCenter(new THREE.Vector3());
    const cands: { m: THREE.Mesh; b: THREE.Box3 }[] = [];
    for (const m of [...meshes]) {
      if (!m.visible) continue;
      const nm = `${m.name} ${m.parent?.name ?? ""} ${matsOf(m).map((x) => x?.name).join(" ")}`;
      if (NOT_WHEEL_RE.test(nm)) continue;
      const b = meshBox(m);
      const s = b.getSize(new THREE.Vector3());
      const c = b.getCenter(new THREE.Vector3());
      const named = WHEEL_RE.test(nm);
      if (named && (s.x > S.x * 0.5 || s.z > S.z * 0.45)) {
        // several wheels merged in one mesh → split per corner
        for (const p of splitByCorner(m, C.x, C.z)) {
          meshes.push(p);
          cands.push({ m: p, b: meshBox(p) });
        }
        continue;
      }
      const low = c.y - box.min.y < S.y * (named ? 0.55 : 0.45);
      const round = s.y > 0 && s.z / s.y > 0.7 && s.z / s.y < 1.4;
      const thin = s.x < s.y * 0.9;
      const outer = Math.abs(c.x - C.x) > S.x * 0.12;
      const sized = s.y > S.y * 0.12 && s.y < S.y * 0.65;
      if ((named && low && outer && s.y < S.y * 0.7) || (low && round && thin && outer && sized && triCount(m) > 200)) cands.push({ m, b });
    }
    const corners = new Map<string, { m: THREE.Mesh; b: THREE.Box3 }[]>();
    for (const c of cands) {
      const cc = c.b.getCenter(new THREE.Vector3());
      const k = `${cc.x > C.x ? "R" : "L"}${cc.z > C.z ? "B" : "F"}`;
      if (!corners.has(k)) corners.set(k, []);
      corners.get(k)!.push(c);
    }
    const wheels: WheelInfo[] = [];
    for (const [k, list] of corners) {
      // the tyre: biggest roughly-round item in the corner
      const big = list.filter((x) => x.b.getSize(new THREE.Vector3()).y > S.y * 0.15);
      if (!big.length) continue;
      // anchor on the biggest round piece, then union only pieces concentric with it — a stray
      // fender liner or arch trim in the same corner must not inflate the wheel
      const sz = (x: { b: THREE.Box3 }) => x.b.getSize(new THREE.Vector3());
      const roundish = big.filter((x) => { const s = sz(x); return s.z / s.y > 0.7 && s.z / s.y < 1.4; });
      const anchor = [...(roundish.length ? roundish : big)].sort((p, q) => sz(q).y - sz(p).y)[0];
      const ac = anchor.b.getCenter(new THREE.Vector3());
      const ar = Math.max(sz(anchor).y, sz(anchor).z) / 2;
      const u = new THREE.Box3();
      big.filter((x) => {
        const c = x.b.getCenter(new THREE.Vector3());
        const s = sz(x);
        return Math.hypot(c.y - ac.y, c.z - ac.z) < ar * 0.35 && Math.max(s.y, s.z) / 2 < ar * 1.15;
      }).forEach((x) => u.union(x.b));
      u.union(anchor.b);
      const us = u.getSize(new THREE.Vector3());
      const center = u.getCenter(new THREE.Vector3());
      const radius = Math.max(us.y, us.z) / 2;
      // everything inside that cylinder belongs to the wheel (rim, brake, nuts…)
      const inside = list.filter((x) => {
        const c = x.b.getCenter(new THREE.Vector3());
        return Math.hypot(c.y - center.y, c.z - center.z) < radius * 1.05 && Math.abs(c.x - center.x) < Math.max(us.x, radius * 0.7);
      });
      const tyre = [...big].sort((p, q) => q.b.getSize(new THREE.Vector3()).y - p.b.getSize(new THREE.Vector3()).y)[0];
      const tw = Math.min(us.x, tyre.b.getSize(new THREE.Vector3()).x);
      wheels.push({ center, radius, width: tw, front: k.endsWith("F"), side: k.startsWith("R") ? 1 : -1, meshes: inside.map((x) => x.m) });
    }
    // steered front wheels give an inflated width; borrow the rear width
    const rw = wheels.filter((w) => !w.front).map((w) => w.width);
    if (rw.length) for (const w of wheels) if (w.front && w.width > Math.min(...rw) * 1.35) w.width = Math.min(...rw);
    return { wheels, box, S, C };
  };
  let { wheels, box, S, C } = detect();
  const radii = wheels.map((w) => w.radius).sort((a, b) => a - b);
  let canSwap =
    !hints.noSwap &&
    wheels.length === 4 &&
    radii[3] / radii[0] < 1.3 &&
    wheels.every((w) => w.center.y - w.radius < box.min.y + S.y * 0.12) &&
    new Set(wheels.map((w) => `${w.side}${w.front}`)).size === 4;

  // ── 3. which end is the front?
  let frontGuess: CarAnalysis["frontGuess"] = "default";
  let vote = 0; // >0 → front is at +Z in current space
  if (hints.rotY !== undefined) frontGuess = "manual";
  else {
    for (const m of meshes) {
      if (!m.visible) continue;
      const nm = `${m.name} ${m.parent?.name ?? ""} ${matsOf(m).map((x) => x?.name).join(" ")}`;
      const c = meshBox(m).getCenter(new THREE.Vector3());
      const dz = Math.sign(c.z - C.z);
      if (Math.abs(c.z - C.z) < S.z * 0.25) continue;
      if (FRONT_RE.test(nm) && !REAR_RE.test(nm)) vote += dz;
      if (REAR_RE.test(nm) && !FRONT_RE.test(nm)) vote -= dz;
      // red emissive lamps are at the back
      for (const mt of matsOf(m)) {
        const s = mt as THREE.MeshStandardMaterial;
        if (s?.color && s.color.r > 0.5 && s.color.g < 0.25 && s.color.b < 0.25 && (s.transparent || (s.emissive && s.emissive.r > 0.2))) vote -= dz * 2;
      }
    }
    if (vote !== 0) frontGuess = "names";
  }
  let frontAtPlusZ = hints.rotY !== undefined ? false : vote !== 0 ? vote > 0 : true; // glTF default: +Z forward
  if (hints.flip) frontAtPlusZ = !frontAtPlusZ; // checked by hand: auto-detection picked the wrong end
  if (frontAtPlusZ) rot.y += Math.PI; // our convention: front = -Z
  if (hints.rotY) rot.y += hints.rotY;
  apply();
  ({ wheels, box, S, C } = detect());

  // ── 4. scale to metres from tyre size, then put on the ground
  const detDia = wheels.length ? (wheels.reduce((a, w) => a + w.radius, 0) / wheels.length) * 2 : 0;
  let scale = detDia > 0 ? tireDiaM / detDia : 0;
  if (!(S.z * scale > 3.2 && S.z * scale < 6.4)) scale = 4.6 / S.z;
  const groundY = canSwap ? Math.min(...wheels.map((w) => w.center.y - w.radius)) : box.min.y;
  const offset = new THREE.Vector3(-C.x * scale, -groundY * scale, -C.z * scale);
  wrap.scale.setScalar(scale);
  wrap.position.copy(offset);
  wrap.updateMatrixWorld(true);
  ({ wheels, box, S, C } = detect());
  canSwap = canSwap && wheels.length === 4;

  // ── 4b. configurator exports stack variants in the same place (two roofs, two tyre brands…):
  //        keep one per spot, preferring a real material over an untextured white placeholder
  {
    const isPlaceholder = (m: THREE.Mesh) => matsOf(m).every((mt) => {
      const st = mt as THREE.MeshStandardMaterial;
      if (!st?.color || st.map || PAINT_RE.test(cn(mt)) || /white|chrome|silver/i.test(cn(mt))) return false;
      const hsl = { h: 0, s: 0, l: 0 };
      st.color.getHSL(hsl);
      return hsl.l > 0.85 && hsl.s < 0.1 && (st.metalness ?? 0) < 0.5;
    });
    const tol = Math.max(S.x, S.y, S.z) * 0.004;
    const groups = new Map<string, THREE.Mesh[]>();
    for (const m of meshes) {
      if (!m.visible) continue;
      const b = meshBox(m);
      const sz = b.getSize(new THREE.Vector3());
      if (Math.max(sz.x, sz.y, sz.z) < Math.max(S.x, S.z) * 0.08) continue; // only sizeable parts
      const k = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v / tol)).join(",");
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(m);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const real = list.filter((m) => !isPlaceholder(m));
      const keep = real[0] ?? list[0];
      // only drop untextured placeholders that sit on top of a real part
      if (real.length) for (const m of list) if (m !== keep && isPlaceholder(m)) hide(m);
    }
  }

  // ── 4c. tyres that came out white/light (missing texture) → rubber
  {
    const rubber = new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.92, metalness: 0, name: "offset_rubber" });
    for (const w of wheels) {
      const tyre = [...w.meshes].sort((p, q) => meshBox(q as THREE.Mesh).getSize(new THREE.Vector3()).y - meshBox(p as THREE.Mesh).getSize(new THREE.Vector3()).y)[0] as THREE.Mesh | undefined;
      for (const o of w.meshes) {
        const m = o as THREE.Mesh;
        if (!m.isMesh) continue;
        const nm = `${m.name} ${matsOf(m).map((x) => x?.name).join(" ")}`;
        if (!/tire|tyre|rubber|reifen|pneu|michelin|pirelli|pzero|toyo|bridgestone|continental/i.test(nm) && m !== tyre) continue;
        const st = matsOf(m)[0] as THREE.MeshStandardMaterial;
        const hsl = { h: 0, s: 0, l: 0 };
        st?.color?.getHSL(hsl);
        if (hsl.l > 0.4 && (st?.metalness ?? 0) < 0.5 && (/tire|tyre|rubber|reifen|pneu|michelin|pirelli|pzero/i.test(nm) || !st?.map)) m.material = rubber;
      }
    }
  }

  mark("m5");
  // ── 5. materials
  const usage = new Map<THREE.Material, { tris: number; box: THREE.Box3; names: string }>();
  const wheelSet = new Set(wheels.flatMap((w) => w.meshes));
  for (const m of meshes) {
    if (!m.visible || wheelSet.has(m)) continue;
    const b = meshBox(m);
    for (const mt of matsOf(m)) {
      if (!mt) continue;
      const u = usage.get(mt) ?? { tris: 0, box: new THREE.Box3(), names: "" };
      u.tris += triCount(m);
      u.box.union(b);
      u.names += ` ${m.name} ${m.parent?.name ?? ""}`;
      usage.set(mt, u);
    }
  }
  const mats: CarAnalysis["mats"] = { paint: [], glass: [], tails: [], heads: [], interior: [], exhaust: [], trim: [] };
  const by = (names?: string[]) => (mt: THREE.Material) => !!names?.includes(mt.name);
  // some exports mark EVERY material as alpha-blended/transmissive; when most of the car is like that,
  // everything that isn't named glass/lamp is really opaque
  const seeThrough = (mt: THREE.Material) => { const x = mt as THREE.MeshPhysicalMaterial; return (x.transparent && x.opacity < 0.9) || (x.transmission ?? 0) > 0; };
  let blendTris = 0, allTris = 0;
  for (const [mt, u] of usage) { allTris += u.tris; if (seeThrough(mt) && !GLASS_RE.test(cn(mt))) blendTris += u.tris; }
  const allBlend = allTris > 0 && blendTris / allTris > 0.6;
  if (allBlend) for (const m of meshes) for (const mt of matsOf(m)) {
    // wheels aren't in `usage`; fix their tyres/rims too
    const x = mt as THREE.MeshPhysicalMaterial;
    if (!usage.has(mt) && seeThrough(mt) && !GLASS_RE.test(cn(mt))) { x.transparent = false; x.opacity = 1; x.transmission = 0; x.depthWrite = true; x.needsUpdate = true; }
  }
  for (const [mt, u] of usage) {
    const s = mt as THREE.MeshPhysicalMaterial;
    if (allBlend && seeThrough(mt) && !GLASS_RE.test(cn(mt)) && !TAIL_RE.test(cn(mt)) && !HEAD_RE.test(cn(mt))) {
      s.transparent = false;
      s.opacity = 1;
      s.transmission = 0;
      s.depthWrite = true;
      s.needsUpdate = true;
    }
    // broken exports: everything alpha-blended. Opaque-named materials become opaque again.
    if ((s.transparent || (s.transmission ?? 0) > 0) && !GLASS_RE.test(cn(mt)) && OPAQUE_RE.test(cn(mt)) && !TAIL_RE.test(cn(mt))) {
      s.transparent = false;
      s.opacity = 1;
      if (s.transmission) s.transmission = 0;
      s.depthWrite = true;
      s.needsUpdate = true;
    }
    const meshNames = u.names.trim().split(/\s+/);
    // untextured white placeholders on cabin parts → dark trim instead of glowing white
    if (s.color && !s.map && !PAINT_RE.test(cn(mt)) && !GLASS_RE.test(cn(mt)) && !/white|chrome|light|lamp|led|silver/i.test(cn(mt))) {
      const hsl = { h: 0, s: 0, l: 0 };
      s.color.getHSL(hsl);
      const cabin = meshNames.filter((x) => /interior|dash|seat|door_?panel|console|roof|headliner|carbon|plastic|alcantara|trim|pillar|cabin|carpet/i.test(x)).length / Math.max(1, meshNames.length);
      if (hsl.l > 0.85 && hsl.s < 0.1 && (s.metalness ?? 0) < 0.5 && cabin > 0.5) {
        s.color.set("#1c1c1e");
        s.roughness = Math.max(s.roughness ?? 0.6, 0.6);
        s.needsUpdate = true;
      }
    }
    const intShare = meshNames.filter((x) => INT_RE.test(x)).length / Math.max(1, meshNames.length);
    const isGlass = by(hints.glass)(mt) || GLASS_RE.test(cn(mt)) || (!OPAQUE_RE.test(cn(mt)) && ((s.transmission ?? 0) > 0.1 || (s.transparent && s.opacity < 0.9)));
    if (TAIL_RE.test(cn(mt))) mats.tails.push(mt);
    else if (HEAD_RE.test(cn(mt))) mats.heads.push(mt);
    else if (isGlass) mats.glass.push(mt);
    else if (INT_RE.test(cn(mt)) || intShare > 0.7) mats.interior.push(mt);
    else if (EXH_RE.test(cn(mt))) mats.exhaust.push(mt);
    else if (TRIM_RE.test(cn(mt))) mats.trim.push(mt);
  }
  if (hints.paint?.length) mats.paint = [...usage.keys()].filter(by(hints.paint));
  if (!mats.paint.length) mats.paint = [...usage.keys()].filter((mt) => PAINT_RE.test(cn(mt)) && !PAINT_NEG.test(cn(mt)));
  if (!mats.paint.length) {
    // largest opaque, non-black material that wraps most of the car
    const scored = [...usage.entries()]
      .filter(([mt]) => !mats.glass.includes(mt) && !PAINT_NEG.test(cn(mt)))
      .map(([mt, u]) => {
        const s = mt as THREE.MeshStandardMaterial;
        const hsl = { h: 0, s: 0, l: 0 };
        s.color?.getHSL(hsl);
        const cover = u.box.getSize(new THREE.Vector3()).z / S.z;
        const score = u.tris * (cover > 0.6 ? 1 : 0.1) * (hsl.l > 0.06 || s.map ? 1 : 0.2) * ((s.metalness ?? 0) > 0.2 || (s as THREE.MeshPhysicalMaterial).clearcoat ? 1.5 : 1);
        return { mt, score };
      })
      .sort((a, b) => b.score - a.score);
    if (scored[0]) mats.paint = [scored[0].mt];
  }
  // Optimised files often dedupe every plain-black material into one, so "paint" can be shared by
  // tyres, wheel faces, grilles… Split it: only body meshes keep the paint material, the rest get a
  // frozen copy that the paint picker never touches.
  {
    const paintSet = new Set(mats.paint);
    const want = hints.paintMesh?.map((x) => x.toLowerCase());
    const isBody = (m: THREE.Mesh) => !wheelSet.has(m) && (!want?.length || want.some((w) => m.name.toLowerCase().includes(w)));
    const frozen = new Map<THREE.Material, THREE.Material>();
    const freeze = (mt: THREE.Material) => {
      let c = frozen.get(mt);
      if (!c) { c = mt.clone(); c.name = `${mt.name}__trim`; frozen.set(mt, c); }
      return c;
    };
    for (const m of meshes) {
      if (isBody(m)) continue;
      if (Array.isArray(m.material)) m.material = m.material.map((x) => (paintSet.has(x) ? freeze(x) : x));
      else if (paintSet.has(m.material)) m.material = freeze(m.material);
    }
  }
  mark("m5a");
  // ── 5a. lamps by position. Exports name lamps every which way (or share one "light" material front and
  // back), so: every lamp-ish material is split by where its triangles sit — nose = headlamps, tail = tail lamps —
  // into its own copy that the lighting picker can tint, smoke or switch on.
  {
    const LAMP_RE = LAMP_ALL;
    const NOT_LAMP = /(window|windshield|windscreen|interior|dash|cabin|seat|roof|tyre|tire|rim|brake|caliper)/i;
    const hslT = { h: 0, s: 0, l: 0 };
    const lampish = (mt: THREE.Material) => {
      const x = mt as THREE.MeshPhysicalMaterial;
      if (mats.paint.includes(mt) || NOT_LAMP.test(cn(mt))) return false;
      if (LAMP_RE.test(cn(mt)) || mats.tails.includes(mt) || mats.heads.includes(mt)) return true;
      x.color?.getHSL(hslT);
      const red = hslT.s > 0.55 && (hslT.h < 0.04 || hslT.h > 0.94);
      const see = (x.transparent && x.opacity < 0.95) || (x.transmission ?? 0) > 0.05 || mats.glass.includes(mt);
      const glow = x.emissive && (x.emissive.r + x.emissive.g + x.emissive.b) > 0.3;
      return red || see || !!glow;
    };
    const zHead = box.min.z + S.z * 0.17, zTail = box.max.z - S.z * 0.15;
    const headClone = new Map<THREE.Material, THREE.Material>(), tailClone = new Map<THREE.Material, THREE.Material>();
    const cloneOf = (map: Map<THREE.Material, THREE.Material>, mt: THREE.Material, tag: string) => { let c = map.get(mt); if (!c) { c = mt.clone(); c.name = `${mt.name}__${tag}`; map.set(mt, c); } return c; };
    const v = new THREE.Vector3();
    for (const m of [...meshes]) {
      // already split on an earlier analysis of this same scene
      if (m.userData.lamp && !Array.isArray(m.material)) { (m.userData.lamp === "head" ? headClone : tailClone).set(m.material, m.material); continue; }
      if (!m.visible || wheelSet.has(m) || Array.isArray(m.material) || !lampish(m.material)) continue;
      const mt = m.material;
      const g = m.geometry, pos = g.attributes.position, idx = g.index;
      const nTri = (idx ? idx.count : pos.count) / 3;
      const vi = (t: number, k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
      const head: number[] = [], tail: number[] = [], rest: number[] = [];
      const isGlassish = mats.glass.includes(mt) && !LAMP_RE.test(cn(mt));
      for (let t = 0; t < nTri; t++) {
        let cx = 0, cy = 0, cz = 0;
        for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, vi(t, k)).applyMatrix4(m.matrixWorld); cx += v.x / 3; cy += v.y / 3; cz += v.z / 3; }
        const yf = (cy - box.min.y) / S.y;
        const tri = [vi(t, 0), vi(t, 1), vi(t, 2)];
        // plain glass only counts at the very nose (headlamp covers), never the windscreen
        if (cz < (isGlassish ? box.min.z + S.z * 0.12 : zHead) && yf > 0.18 && yf < (isGlassish ? 0.62 : 0.78)) head.push(...tri);
        else if (!isGlassish && cz > zTail && yf > 0.2 && yf < 0.9) tail.push(...tri);
        else rest.push(...tri);
      }
      if (!head.length && !tail.length) continue;
      const big = pos.count > 65535;
      const mk = (arr: number[]) => new THREE.BufferAttribute(big ? new Uint32Array(arr) : new Uint16Array(arr), 1);
      const addPart = (arr: number[], mat: THREE.Material, tag: string) => {
        const g2 = g.clone(); g2.setIndex(mk(arr));
        const sub = new THREE.Mesh(g2, mat);
        sub.name = `${m.name}__${tag}`;
        sub.userData.lamp = tag;
        m.add(sub);
        meshes.push(sub);
      };
      if (head.length) addPart(head, cloneOf(headClone, mt, "head"), "head");
      if (tail.length) addPart(tail, cloneOf(tailClone, mt, "tail"), "tail");
      m.geometry = g.clone();
      m.geometry.setIndex(mk(rest));
    }
    if (headClone.size) mats.heads = [...headClone.values()];
    if (tailClone.size) mats.tails = [...tailClone.values()];
  }
  const p0 = mats.paint[0] as THREE.MeshStandardMaterial | undefined;
  const factoryHex = p0?.color ? `#${p0.color.getHexString()}` : "#1e2a44";

  mark("m5b");
  // ── 5b. factory rear wing / spoiler. Find the paint deck height at the tail, then anything
  // (not paint, not glass) that rises clear of it across most of the width is the factory wing.
  // Whole meshes are hidden; wings merged into bigger meshes get those triangles cut (toggleable).
  const glassSet = new Set(mats.glass);
  const paintSet0 = new Set(mats.paint);
  const hsl = { h: 0, s: 0, l: 0 };
  const reddish = (m: THREE.Mesh) => matsOf(m).some((x) => { const c = (x as THREE.MeshStandardMaterial).color; if (!c || paintSet0.has(x)) return false; c.getHSL(hsl); return hsl.s > 0.55 && hsl.l > 0.08 && (hsl.h < 0.04 || hsl.h > 0.94); });
  // a small, wide, flat separate piece on top of the rear deck (painted lip spoilers included)
  const spoilerCand: THREE.Mesh[] = meshes.filter((m) => {
    if (!m.visible || wheelSet.has(m) || reddish(m) || matsOf(m).some((x) => glassSet.has(x) || mats.tails.includes(x))) return false;
    const b = meshBox(m);
    const sz = b.getSize(new THREE.Vector3());
    return b.min.z > box.max.z - S.z * 0.17 && b.max.y > box.min.y + S.y * 0.68 && sz.x > S.x * 0.5 && sz.y < S.y * 0.16 && sz.z < S.z * 0.12 && triCount(m) < 4000;
  });
  const paintMeshes = meshes.filter((m) => m.visible && !wheelSet.has(m) && !spoilerCand.includes(m) && matsOf(m).some((x) => paintSet0.has(x)));
  const spoiler: THREE.Mesh[] = [];
  const wingCut: { m: THREE.Mesh; full: THREE.BufferAttribute | null; cut: THREE.BufferAttribute }[] = [];
  {
    const r0 = new THREE.Raycaster();
    const dn = new THREE.Vector3(0, -1, 0);
    let deckTop = -Infinity;
    const zA = box.max.z - S.z * 0.24;
    for (const fx of [-0.55, -0.3, 0, 0.3, 0.55])
      for (let k = 0; k <= 8; k++) {
        r0.set(new THREE.Vector3(S.x * 0.5 * fx + (box.min.x + box.max.x) / 2, box.max.y + 2, zA + (box.max.z - zA) * (k / 8)), dn);
        const y = r0.intersectObjects(paintMeshes, false)[0]?.point.y;
        if (y !== undefined) deckTop = Math.max(deckTop, y);
      }
    // a factory spoiler sits on the deck; tail-lamp strips and badges below it are not spoilers
    for (const m of spoilerCand) {
      const b = meshBox(m);
      if (!Number.isFinite(deckTop) || (b.max.y > deckTop + 0.01 && b.min.y > deckTop - 0.09)) spoiler.push(m);
    }
    if (paintMeshes.length && deckTop > box.min.y + S.y * 0.45) {
      const yCut = deckTop + 0.035;
      const v = new THREE.Vector3();
      for (const m of meshes) {
        if (!m.visible || wheelSet.has(m) || spoiler.includes(m) || paintMeshes.includes(m) || reddish(m) || matsOf(m).some((x) => glassSet.has(x) || mats.tails.includes(x))) continue;
        const bb = meshBox(m);
        if (bb.max.y < yCut || bb.max.z < zA) continue;
        const pos = m.geometry.attributes.position;
        const idx = m.geometry.index;
        const nTri = idx ? idx.count / 3 : pos.count / 3;
        const keep: number[] = [];
        let cut = 0, minX = Infinity, maxX = -Infinity;
        const vi = (t: number, k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
        for (let t = 0; t < nTri; t++) {
          // any corner up in the wing zone removes the whole triangle — no leftover spikes from uprights
          let hitZone = false, cx = 0;
          for (let k = 0; k < 3; k++) {
            v.fromBufferAttribute(pos, vi(t, k)).applyMatrix4(m.matrixWorld);
            cx += v.x / 3;
            if (v.y > yCut && v.z > zA - 0.05) hitZone = true;
          }
          if (hitZone) { cut++; minX = Math.min(minX, cx); maxX = Math.max(maxX, cx); }
          else keep.push(vi(t, 0), vi(t, 1), vi(t, 2));
        }
        if (cut < 12 || maxX - minX < S.x * 0.45) continue;
        if (keep.length / 3 < nTri * 0.15) spoiler.push(m);
        else {
          m.geometry = m.geometry.clone();
          const full = m.geometry.index;
          const arr = pos.count > 65535 ? new Uint32Array(keep) : new Uint16Array(keep);
          wingCut.push({ m, full, cut: new THREE.BufferAttribute(arr, 1) });
        }
      }
    }
  }
  const spoilerSet = new Set(spoiler);
  // raycast the deck under the factory wing, not the wing itself
  for (const w of wingCut) w.m.geometry.setIndex(w.cut);

  mark("m6");
  // ── 6. anchors for bolt-on aero (raycast the body, without the factory spoiler)
  const body = meshes.filter((m) => m.visible && !wheelSet.has(m) && !spoilerSet.has(m) && !matsOf(m).some((x) => mats.glass.includes(x)));
  // BVH-accelerated raycasts (free, three-mesh-bvh): thousands of rays stay fast on 1M-triangle cars
  const cutSet = new Set(wingCut.map((w) => w.m));
  for (const m of body) {
    if (triCount(m) < 1500) continue;
    const g = m.geometry as THREE.BufferGeometry & { boundsTree?: unknown; computeBoundsTree?: typeof computeBoundsTree };
    if (!g.boundsTree) { g.computeBoundsTree = computeBoundsTree; try { g.computeBoundsTree(); } catch { continue; } }
    m.raycast = acceleratedRaycast;
  }
  const ray = new THREE.Raycaster();
  const hit = (o: THREE.Vector3, d: THREE.Vector3) => {
    ray.set(o, d);
    ray.far = 20;
    return ray.intersectObjects(body, false)[0]?.point;
  };
  const front = box.min.z;
  const rear = box.max.z;
  const halfW = S.x / 2;
  const H = S.y;
  const fw = wheels.filter((w) => w.front);
  const rw = wheels.filter((w) => !w.front);
  const fz = fw.length ? fw.reduce((a, w) => a + w.center.z, 0) / fw.length : front + S.z * 0.2;
  const rz = rw.length ? rw.reduce((a, w) => a + w.center.z, 0) / rw.length : rear - S.z * 0.2;
  const R = wheels[0]?.radius ?? 0.33;
  const up = new THREE.Vector3(0, 1, 0);
  const down = new THREE.Vector3(0, -1, 0);
  const lipY = hit(new THREE.Vector3(0, -1, front + 0.14), up)?.y ?? 0.12;
  const sillYs = [0.25, 0.5, 0.75].map((t) => hit(new THREE.Vector3(halfW * 0.82, -1, fz + R + (rz - R - fz - R) * t), up)?.y).filter((y): y is number => y !== undefined);
  const sillY = sillYs.length ? Math.min(...sillYs) : 0.16;
  const sillX = hit(new THREE.Vector3(halfW + 1, sillY + 0.07, (fz + rz) / 2), new THREE.Vector3(-1, 0, 0))?.x ?? halfW - 0.04;
  const diffY = hit(new THREE.Vector3(0, -1, rear - 0.16), up)?.y ?? 0.25;
  let deckZ = rear - Math.min(0.42, S.z * 0.08);
  let deckY = hit(new THREE.Vector3(0, H + 2, deckZ), down)?.y ?? H * 0.72;
  // move forward if we hit the very edge of the bumper
  if (deckY < H * 0.5) {
    deckZ = rear - S.z * 0.12;
    deckY = hit(new THREE.Vector3(0, H + 2, deckZ), down)?.y ?? H * 0.72;
  }
  const deckHalf = (() => {
    const x = hit(new THREE.Vector3(halfW + 1, deckY - 0.08, deckZ), new THREE.Vector3(-1, 0, 0))?.x;
    return x ?? halfW * 0.9;
  })();
  const lipHalf = hit(new THREE.Vector3(halfW + 1, lipY + 0.06, front + 0.3), new THREE.Vector3(-1, 0, 0))?.x ?? halfW * 0.9;
  const frontFace = hit(new THREE.Vector3(0, lipY + 0.05, front - 1), new THREE.Vector3(0, 0, 1))?.z ?? front;
  const rearFace = hit(new THREE.Vector3(0, diffY + 0.05, rear + 1), new THREE.Vector3(0, 0, -1))?.z ?? rear;

  // ── 7. body contours, so parts hug this car instead of a generic curve
  const lipProfile: [number, number, number][] = [];
  const NL = 28;
  for (let i = 0; i <= NL; i++) {
    const x = -halfW * 0.97 + (halfW * 1.94 * i) / NL;
    const fzHit = hit(new THREE.Vector3(x, lipY + 0.035, front - 1), new THREE.Vector3(0, 0, 1))?.z;
    if (fzHit === undefined || fzHit > front + S.z * 0.13) continue;
    const by = hit(new THREE.Vector3(x, -1, fzHit + 0.05), up)?.y;
    if (by === undefined || by > lipY + 0.12) continue;
    lipProfile.push([x, fzHit, by]);
  }
  const sillProfile: [number, number, number][] = [];
  const NS = 16;
  for (let i = 0; i <= NS; i++) {
    const z = fz + R * 1.1 + ((rz - R * 1.1 - (fz + R * 1.1)) * i) / NS;
    const x = hit(new THREE.Vector3(halfW + 1, sillY + 0.06, z), new THREE.Vector3(-1, 0, 0))?.x;
    if (x === undefined) continue;
    const y = hit(new THREE.Vector3(x - 0.04, -1, z), up)?.y ?? sillY;
    sillProfile.push([x, z, Math.min(y, sillY + 0.08)]);
  }
  // drop samples that slipped past the sill into the wheel arch (they'd turn the skirt into a wide plate)
  if (sillProfile.length >= 5) {
    const xs = sillProfile.map((p) => p[0]).sort((a, b) => a - b);
    const med = xs[xs.length >> 1];
    for (let i = sillProfile.length - 1; i >= 0; i--) if (Math.abs(sillProfile[i][0] - med) > 0.05) sillProfile.splice(i, 1);
  }
  const rearProfile: [number, number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const x = -halfW * 0.8 + (halfW * 1.6 * i) / 20;
    const z = hit(new THREE.Vector3(x, diffY + 0.04, rear + 1), new THREE.Vector3(0, 0, -1))?.z;
    if (z === undefined || z < rear - S.z * 0.12) continue;
    const y = hit(new THREE.Vector3(x, -1, z - 0.05), up)?.y ?? diffY;
    rearProfile.push([x, z, Math.min(y, diffY + 0.1)]);
  }
  const deckProfile: [number, number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const x = -deckHalf + (deckHalf * 2 * i) / 20;
    const y = hit(new THREE.Vector3(x, H + 2, deckZ), down)?.y;
    if (y === undefined || y < H * 0.45) continue;
    // trailing edge of the deck at this x: last surface point before the tail drops away
    const ze = hit(new THREE.Vector3(x, y - 0.03, rear + 1), new THREE.Vector3(0, 0, -1))?.z ?? rear;
    deckProfile.push([x, Math.min(ze, rear), y]);
  }
  // Roofline bodies (SUV, hatch, wagon): the "deck" is the roof's trailing edge, so a spoiler is a roof spoiler.
  {
    const yC = hit(new THREE.Vector3(0, H + 2, deckZ), down)?.y;
    if (yC !== undefined && yC > box.min.y + H * 0.84) {
      let zEnd: number | undefined;
      let yEnd = 0;
      for (let z = rear - 0.02; z > rear - S.z * 0.35; z -= 0.025) {
        const y = hit(new THREE.Vector3(0, H + 2, z), down)?.y;
        if (y !== undefined && y > box.min.y + H * 0.84) { zEnd = z; yEnd = y; break; }
      }
      if (zEnd !== undefined) {
        const rh = hit(new THREE.Vector3(halfW + 1, yEnd - 0.05, zEnd - 0.1), new THREE.Vector3(-1, 0, 0))?.x ?? halfW * 0.75;
        const roof: [number, number, number][] = [];
        for (let i = 0; i <= 16; i++) {
          const x = -rh * 0.92 + (rh * 1.84 * i) / 16;
          const y = hit(new THREE.Vector3(x, H + 2, zEnd - 0.03), down)?.y;
          if (y === undefined || y < yEnd - 0.12) continue;
          roof.push([x, zEnd + 0.015, y]);
        }
        if (roof.length >= 6) {
          deckProfile.length = 0;
          deckProfile.push(...roof);
          deckY = yEnd;
          deckZ = zEnd;
        }
      }
    }
  }
  // remove single-sample spikes (a ray that found a grille opening or tow hook instead of the bumper face)
  const despike = (pr: [number, number, number][], k: 1 | 2, tol: number) => {
    for (let i = pr.length - 2; i >= 1; i--) {
      const a = pr[i - 1][k], b = pr[i][k], c = pr[i + 1][k];
      if (Math.abs(b - a) > tol && Math.abs(b - c) > tol) pr.splice(i, 1);
    }
  };
  despike(lipProfile, 1, 0.06);
  despike(rearProfile, 1, 0.06);
  despike(deckProfile, 2, 0.05);
  // canards sit on the bumper's outer corner, a little above the lip
  const canard: [number, number, number][] = [];
  if (lipProfile.length) {
    const edge = lipProfile[lipProfile.length - 1];
    for (const dy of [0.1, 0.17]) {
      const zc = edge[1] + 0.1;
      const xc = hit(new THREE.Vector3(halfW + 1, edge[2] + dy, zc), new THREE.Vector3(-1, 0, 0))?.x;
      if (xc !== undefined) canard.push([xc, zc, edge[2] + dy]);
    }
  }

  mark("m7c");
  // ── 7c. exhaust tips: look straight into the rear bumper on a 1 cm grid. A tip is a round-ish
  // opening that goes deep, is enclosed by bumper on all sides (diffuser channels are open below)
  // and has a mirror twin across the car (or sits on the centre line).
  const tips: { x: number; y: number; z: number; rx: number; ry: number }[] = [];
  const exhaustMeshes: THREE.Mesh[] = [];
  {
    // factory tip meshes, when the file names them (hidden when an aftermarket system is fitted)
    for (const m of meshes) {
      if (!m.visible || wheelSet.has(m) || m.userData.lamp) continue;
      if (!EXH_RE.test(m.name) && !matsOf(m).some((x) => EXH_RE.test(cn(x)))) continue;
      const bb = meshBox(m);
      if (bb.isEmpty() || bb.max.z < rear - 0.45 || bb.min.y > box.min.y + H * 0.5) continue;
      // never a whole bumper or underbody that merely carries the name
      if (bb.max.x - bb.min.x > S.x * 0.55 || bb.max.y - bb.min.y > H * 0.3) continue;
      exhaustMeshes.push(m);
    }
    // A tip is a hollow ring: a rim at one depth with a clearly deeper bore inside it. Sample the
    // bumper on a 1 cm grid from behind, then test rings of several radii around every cell.
    const step = 0.01;
    const xs: number[] = [], ys: number[] = [];
    for (let x = -halfW * 0.94; x <= halfW * 0.94; x += step) xs.push(x);
    for (let y = box.min.y + 0.03; y <= box.min.y + H * 0.46; y += step) ys.push(y);
    const nx = xs.length, ny = ys.length;
    const back = new THREE.Vector3(0, 0, -1);
    const lampMats = new Set([...mats.tails, ...mats.heads, ...mats.glass]);
    const isBad = (o: THREE.Object3D, mi: number | undefined) => {
      const mm = o as THREE.Mesh;
      if (mm.userData?.lamp) return true;
      const ms = matsOf(mm);
      const mt = (ms[mi ?? 0] ?? ms[0]) as THREE.MeshStandardMaterial;
      if (!mt) return false;
      if (lampMats.has(mt) || LAMP_ALL.test(cn(mt))) return true;
      if (mt.transparent && mt.opacity < 0.9) return true;
      if (mt.emissive && mt.emissive.getHSL(hsl).l > 0.08 && (mt.emissiveIntensity ?? 1) > 0.2) return true;
      if (mt.color && !paintSet0.has(mt)) { mt.color.getHSL(hsl); if (hsl.s > 0.5 && hsl.l > 0.1 && (hsl.h < 0.05 || hsl.h > 0.93)) return true; }
      return false;
    };
    // only what can be seen from behind, low down: a much smaller set to raycast
    const yTop = box.min.y + H * 0.5;
    const rearBody = body.filter((m) => { const bb = meshBox(m); return bb.max.z > rear - 0.7 && bb.min.y < yTop; });
    for (const m of rearBody) {
      if (triCount(m) < 300) continue;
      const g = m.geometry as THREE.BufferGeometry & { boundsTree?: unknown; computeBoundsTree?: typeof computeBoundsTree };
      if (!g.boundsTree) { g.computeBoundsTree = computeBoundsTree; try { g.computeBoundsTree(); } catch { continue; } }
      m.raycast = acceleratedRaycast;
    }
    ray.firstHitOnly = true;
    const depth = new Float32Array(nx * ny).fill(9);
    const bad = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      ray.set(new THREE.Vector3(xs[i], ys[j], rear + 1), back); ray.far = 20;
      const h = ray.intersectObjects(rearBody, false)[0];
      if (!h) continue;
      depth[j * nx + i] = rear - h.point.z;
      if (isBad(h.object, h.face?.materialIndex)) bad[j * nx + i] = 1;
    }
    ray.firstHitOnly = false;
    const D = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= ny ? 9 : depth[j * nx + i]);
    const med = (a: number[]) => { const b = [...a].sort((p, q) => p - q); return b[Math.floor(b.length / 2)]; };
    const q = (a: number[], f: number) => { const b = [...a].sort((p, q2) => p - q2); return b[Math.min(b.length - 1, Math.floor(b.length * f))]; };
    const ANG = Array.from({ length: 16 }, (_, k) => [Math.cos((k / 16) * Math.PI * 2), Math.sin((k / 16) * Math.PI * 2)]);
    type Cand = { x: number; y: number; rx: number; ry: number; z: number; score: number; i: number; j: number };
    const raw: Cand[] = [];
    for (const r of [0.026, 0.032, 0.038, 0.045, 0.053, 0.062, 0.072]) {
      const rc = r / step;
      for (let j = Math.ceil(rc) + 1; j < ny - 1; j++) for (let i = 0; i < nx; i++) {
        const c = D(i, j);
        if (c >= 9 || bad[j * nx + i]) continue;
        // the rim: the nearest surface around each angle, between 0.8r and 1.2r
        const lip: number[] = [];
        let open = false;
        for (const [ca, sa] of ANG) {
          let best = 9;
          for (const f of [0.8, 1, 1.2]) best = Math.min(best, D(Math.round(i + ca * rc * f), Math.round(j + sa * rc * f)));
          if (best >= 9) { open = true; break; }
          lip.push(best);
        }
        if (open) continue;
        const inner = [c];
        for (let k = 0; k < 16; k += 2) inner.push(D(Math.round(i + ANG[k][0] * rc * 0.45), Math.round(j + ANG[k][1] * rc * 0.45)));
        if (inner.some((d) => d >= 9)) continue;
        const lipM = med(lip), spread = q(lip, 0.85) - q(lip, 0.15);
        const hollow = q(inner, 0.3) - lipM;
        if (hollow < 0.03 || spread > 0.035) continue;
        raw.push({ x: xs[i], y: ys[j], rx: r, ry: r, z: rear - lipM, score: Math.min(hollow, 0.15) * (1 - spread / 0.05), i, j });
      }
    }
    // measure each bore's real extent (ovals, squircles) by walking out from the centre to the rim
    const extent = (t: Cand) => {
      const c = D(t.i, t.j), rimD = t.z, lim = rear - rimD + 0.6 * (c - (rear - rimD));
      const walk = (di: number, dj: number) => { let k = 1; while (k < 18 && D(t.i + di * k, t.j + dj * k) > lim) k++; return k * step; };
      return { rx: (walk(1, 0) + walk(-1, 0)) / 2 + 0.008, ry: (walk(0, 1) + walk(0, -1)) / 2 + 0.008, cx: t.x + (walk(1, 0) - walk(-1, 0)) / 2 };
    };
    raw.sort((a2, b2) => b2.score - a2.score);
    const cand: Cand[] = [];
    for (const t of raw) {
      const e = extent(t);
      const u = { ...t, x: e.cx, rx: Math.max(0.026, Math.min(0.11, e.rx)), ry: Math.max(0.024, Math.min(0.08, e.ry)) };
      if (cand.some((o) => ((o.x - u.x) / (o.rx + u.rx * 0.6)) ** 2 + ((o.y - u.y) / (o.ry + u.ry * 0.6)) ** 2 < 1)) continue;
      cand.push(u);
      if (cand.length > 24) break;
    }
    // named factory tip meshes, when present, say where the tips are
    let pool = cand;
    if (exhaustMeshes.length) {
      const bbs = exhaustMeshes.map((m) => meshBox(m).expandByScalar(0.02));
      const inside = cand.filter((t) => bbs.some((bb) => t.x > bb.min.x && t.x < bb.max.x && t.y > bb.min.y && t.y < bb.max.y));
      if (inside.length) pool = inside;
    }
    const paired = pool.filter((t) => Math.abs(t.x) < 0.04 || pool.some((o) => o !== t && Math.abs(o.x + t.x) < 0.06 && Math.abs(o.y - t.y) < 0.04));
    // real tips share one height: keep the strongest same-height group (reflectors and vents sit elsewhere)
    const groups: Cand[][] = [];
    for (const t of [...paired].sort((a2, b2) => a2.y - b2.y)) {
      const g = groups.find((gr) => Math.abs(gr[0].y - t.y) < 0.035);
      if (g) g.push(t); else groups.push([t]);
    }
    const gScore = (g: Cand[]) => g.reduce((a2, t) => a2 + t.score, 0);
    let pick = groups.sort((a2, b2) => gScore(b2) - gScore(a2))[0] ?? [];
    // a lone centre opening next to corner pairs is a tow-hook / fog lamp / plate recess, not a tip
    if (pick.some((t) => Math.abs(t.x) > 0.15)) pick = pick.filter((t) => Math.abs(t.x) > 0.04);
    if (pick.length <= 6) tips.push(...pick.sort((a2, b2) => b2.score - a2.score).slice(0, 4).map(({ x, y, z, rx, ry }) => ({ x, y, z, rx, ry })).sort((a2, b2) => a2.x - b2.x));
    // no round bores found: wide / trapezoid outlets (X5, many SUVs) are a deep opening in the
    // bumper face instead — find those as enclosed, deep, mirror-paired regions
    if (!tips.length) {
      const W = 14;
      const surf = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const win: number[] = [];
        for (let k = Math.max(0, i - W); k <= Math.min(nx - 1, i + W); k++) { const d = depth[j * nx + k]; if (d < 9) win.push(d); }
        win.sort((p2, q2) => p2 - q2);
        surf[j * nx + i] = win.length ? win[Math.floor(win.length * 0.3)] : 9;
      }
      const deep = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && depth[j * nx + i] - surf[j * nx + i] > 0.05 && !bad[j * nx + i];
      const seen = new Uint8Array(nx * ny);
      const comps: Cand[] = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        if (!deep(i, j) || seen[j * nx + i]) continue;
        const stack: [number, number][] = [[i, j]]; seen[j * nx + i] = 1; const cells: [number, number][] = [];
        while (stack.length && cells.length < 3000) {
          const [a2, b2] = stack.pop()!; cells.push([a2, b2]);
          for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const na = a2 + da, nb = b2 + db; if (deep(na, nb) && !seen[nb * nx + na]) { seen[nb * nx + na] = 1; stack.push([na, nb]); } }
        }
        const is = cells.map((c) => c[0]), js = cells.map((c) => c[1]);
        const i0 = Math.min(...is), i1 = Math.max(...is), j0 = Math.min(...js), j1 = Math.max(...js);
        const w = (i1 - i0 + 1) * step, h = (j1 - j0 + 1) * step;
        if (w < 0.045 || w > 0.24 || h < 0.03 || h > 0.16 || w / h > 3.6 || h / w > 1.6) continue;
        if (cells.length / ((i1 - i0 + 1) * (j1 - j0 + 1)) < 0.5 || j0 === 0) continue;
        const mi = Math.round((i0 + i1) / 2), mj = Math.round((j0 + j1) / 2);
        if (deep(mi, j0 - 2) || deep(mi, j1 + 2) || D(mi, j0 - 2) >= 9) continue;
        comps.push({ x: xs[mi], y: ys[mj], rx: w / 2, ry: h / 2, z: rear - surf[mj * nx + mi], score: w * h, i: mi, j: mj });
      }
      const pairedC = comps.filter((t) => comps.some((o) => o !== t && Math.abs(o.x + t.x) < 0.06 && Math.abs(o.y - t.y) < 0.04) && Math.abs(t.x) > 0.15);
      const gs: Cand[][] = [];
      for (const t of [...pairedC].sort((a2, b2) => a2.y - b2.y)) { const g2 = gs.find((gr) => Math.abs(gr[0].y - t.y) < 0.035); if (g2) g2.push(t); else gs.push([t]); }
      const best = gs.sort((a2, b2) => b2.length - a2.length || gScore(b2) - gScore(a2))[0] ?? [];
      if (best.length && best.length <= 4) tips.push(...best.map(({ x, y, z, rx, ry }) => ({ x, y, z, rx, ry })).sort((a2, b2) => a2.x - b2.x));
    }
    // a car's tips are symmetric: give mirror pairs the same depth, height and size
    for (const t of tips) {
      const o = tips.find((u) => u !== t && Math.abs(u.x + t.x) < 0.06 && Math.abs(u.y - t.y) < 0.05);
      if (!o) continue;
      const z = Math.max(t.z, o.z), rx = Math.max(t.rx, o.rx), ry = Math.max(t.ry, o.ry), y = (t.y + o.y) / 2;
      Object.assign(t, { z, rx, ry, y }); Object.assign(o, { z, rx, ry, y });
    }
  }

  // the BVH of a wing-cut mesh was built on its cut index: drop it before restoring the full one
  for (const w of wingCut) {
    const g = w.m.geometry as THREE.BufferGeometry & { boundsTree?: unknown };
    g.boundsTree = undefined;
    w.m.raycast = THREE.Mesh.prototype.raycast;
    w.m.geometry.setIndex(w.full);
  }

  mark("end");
  // detach from the temporary wrapper
  wrap.remove(raw);
  holder?.add(raw);

  if (typeof window !== "undefined") (window as unknown as { __anaTiming?: unknown }).__anaTiming = timing;
  return {
    rotation: rot.clone(),
    scale,
    offset,
    wheels,
    canSwap,
    frontGuess,
    mats,
    factoryHex,
    fit: {
      front: frontFace, rear: rearFace,
      lipY, lipHalf: lipHalf * 0.96,
      sillY, sillX, sillZ0: fz + R * 1.08, sillZ1: rz - R * 1.08,
      diffY, diffHalf: Math.min(halfW * 0.7, 0.72),
      deckY, deckZ, deckHalf: deckHalf * 0.96,
      lipProfile, sillProfile, rearProfile, deckProfile, canard, tips,
    },
    exhaustMeshes,
    spoiler,
    wingCut,
    size: { length: S.z, width: S.x, height: S.y, wheelbase: Math.abs(rz - fz) },
  };
}
