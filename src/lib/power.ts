// Performance parts, engine data and the simulated exhaust note.
// Gains are typical dyno ranges for bolt-ons (percent of factory output); they are estimates, labelled as such in the UI.

export type Engine = { hp: number; tq: number; cyl: number; turbo: boolean; ev?: boolean; layout?: "flat" | "v" | "inline" };
const E = (hp: number, tq: number, cyl: number, turbo: boolean, layout: Engine["layout"] = cyl >= 8 ? "v" : "inline"): Engine => ({ hp, tq, cyl, turbo, layout });
/** Factory output for popular platforms (current generation, most common performance trim). */
export const ENGINES: Record<string, Engine> = {
  "bmw|m4": E(503, 479, 6, true), "bmw|m3": E(503, 479, 6, true), "bmw|m2": E(453, 406, 6, true), "bmw|m5": E(617, 553, 8, true), "bmw|m8": E(617, 553, 8, true),
  "bmw|3 series": E(255, 295, 4, true), "bmw|5 series": E(255, 295, 4, true), "bmw|x5": E(375, 398, 6, true), "bmw|x3": E(248, 258, 4, true), "bmw|z4": E(382, 369, 6, true),
  "toyota|supra": E(382, 368, 6, true), "toyota|gr86": E(228, 184, 4, false, "flat"), "subaru|brz": E(228, 184, 4, false, "flat"), "toyota|gr corolla": E(300, 273, 3, true), "toyota|gr yaris": E(268, 266, 3, true),
  "toyota|camry": E(203, 184, 4, false), "toyota|tacoma": E(278, 317, 4, true), "toyota|tundra": E(389, 479, 6, true), "toyota|4runner": E(270, 278, 6, false, "v"),
  "honda|civic type r": E(315, 310, 4, true), "honda|civic": E(180, 177, 4, true), "honda|accord": E(192, 192, 4, true), "honda|s2000": E(237, 162, 4, false), "acura|integra": E(200, 192, 4, true), "acura|nsx": E(573, 476, 6, true, "v"),
  "subaru|wrx": E(271, 258, 4, true, "flat"), "subaru|wrx sti": E(310, 290, 4, true, "flat"),
  "volkswagen|golf gti": E(241, 273, 4, true), "volkswagen|golf r": E(315, 295, 4, true), "volkswagen|jetta": E(228, 258, 4, true),
  "audi|rs3": E(401, 369, 5, true), "audi|rs5": E(444, 442, 6, true, "v"), "audi|rs6": E(591, 590, 8, true), "audi|rs7": E(591, 590, 8, true), "audi|a5": E(261, 273, 4, true), "audi|a4": E(261, 273, 4, true), "audi|r8": E(562, 406, 10, false, "v"), "audi|tt": E(394, 354, 5, true),
  "ford|mustang": E(480, 415, 8, false), "ford|focus rs": E(350, 350, 4, true), "ford|f-150": E(400, 500, 6, true, "v"), "ford|f-150 raptor": E(450, 510, 6, true, "v"), "ford|bronco": E(330, 415, 6, true, "v"),
  "chevrolet|camaro": E(455, 455, 8, false), "chevrolet|corvette": E(490, 465, 8, false), "chevrolet|silverado": E(355, 383, 8, false),
  "dodge|challenger": E(485, 475, 8, false), "dodge|charger": E(485, 475, 8, false), "dodge|viper": E(645, 600, 10, false, "v"),
  "porsche|911": E(443, 390, 6, true, "flat"), "porsche|911 gt3": E(502, 346, 6, false, "flat"), "porsche|718 cayman": E(394, 309, 6, false, "flat"), "porsche|cayenne": E(348, 368, 6, true, "v"), "porsche|macan": E(375, 383, 6, true, "v"), "porsche|panamera": E(348, 368, 6, true, "v"),
  "nissan|gt-r": E(565, 467, 6, true, "v"), "nissan|z": E(400, 350, 6, true, "v"), "nissan|370z": E(332, 270, 6, false, "v"), "nissan|350z": E(306, 268, 6, false, "v"), "nissan|skyline gt-r": E(276, 289, 6, true), "nissan|silvia": E(247, 203, 4, true),
  "infiniti|q50": E(400, 350, 6, true, "v"), "infiniti|q60": E(400, 350, 6, true, "v"),
  "mazda|mx-5 miata": E(181, 151, 4, false), "mazda|rx-7": E(276, 231, 2, true), "mitsubishi|lancer evolution": E(291, 300, 4, true),
  "mercedes-benz|c-class": E(255, 295, 4, true), "mercedes-benz|c63 amg": E(503, 516, 8, true), "mercedes-benz|amg gt": E(523, 494, 8, true), "mercedes-benz|g-class": E(416, 450, 8, true), "mercedes-benz|e-class": E(255, 295, 4, true),
  "kia|stinger": E(368, 376, 6, true, "v"), "hyundai|elantra n": E(276, 289, 4, true), "hyundai|veloster n": E(275, 260, 4, true), "genesis|g70": E(365, 376, 6, true, "v"),
  "lexus|is": E(311, 280, 6, false, "v"), "lexus|rc f": E(472, 395, 8, false), "lexus|lc": E(471, 398, 8, false),
  "lamborghini|huracan": E(631, 417, 10, false, "v"), "lamborghini|aventador": E(730, 509, 12, false, "v"), "lamborghini|urus": E(641, 627, 8, true),
  "ferrari|488 gtb": E(661, 561, 8, true), "ferrari|f8 tributo": E(710, 568, 8, true), "ferrari|458 italia": E(562, 398, 8, false), "mclaren|720s": E(710, 568, 8, true), "aston martin|vantage": E(503, 505, 8, true),
  "cadillac|ct5-v": E(668, 659, 8, true), "alfa romeo|giulia": E(505, 443, 6, true, "v"), "jeep|wrangler": E(285, 260, 6, false, "v"), "ram|1500": E(395, 410, 8, false), "mini|cooper": E(189, 207, 4, true),
};
const EVS = /tesla|rivian|polestar|lucid|ioniq|ev6|taycan|e-tron|i4|cybertruck|mach-e|lightning/i;
export function engineFor(make?: string, model?: string): Engine | null {
  if (!make || !model) return null;
  if (EVS.test(`${make} ${model}`)) return { hp: 0, tq: 0, cyl: 0, turbo: false, ev: true };
  return ENGINES[`${make}|${model}`.toLowerCase()] ?? null;
}

export type PowerMod = { id: string; name: string; what: string; price: [number, number]; install: [number, number]; hours: string; turbo: [number, number]; na: [number, number]; needs?: string; note: string; turboOnly?: boolean; brands: string };
/** hp gain as % of factory output: [low, high] on turbo engines vs naturally aspirated ones. */
export const POWER_MODS: PowerMod[] = [
  { id: "intake", name: "Cold-air intake", what: "Less restrictive airbox and filter", price: [350, 1200], install: [80, 200], hours: "1 h", turbo: [1.5, 3], na: [1, 2.5], note: "More induction sound; biggest gain with a tune", brands: "Eventuri · aFe · K&N · Injen · Dinan · AEM" },
  { id: "tune", name: "ECU tune (Stage 1)", what: "Remap of boost, fuel and timing on stock hardware", price: [500, 1500], install: [0, 250], hours: "1 h", turbo: [15, 25], na: [3, 6], note: "Use 91/93 octane; may affect powertrain warranty", brands: "APR · COBB · Bootmod3 · Unitronic · Dinan · HP Tuners" },
  { id: "downpipe", name: "High-flow downpipe", what: "Freer-flowing pipe after the turbo", price: [600, 2200], install: [250, 600], hours: "2–4 h", turbo: [4, 7], na: [0, 0], needs: "tune", note: "Catless versions are not street-legal in many states", turboOnly: true, brands: "AWE · CTS Turbo · Wagner · Active Autowerke · Invidia" },
  { id: "intercooler", name: "Upgraded intercooler", what: "Bigger core keeps charge air cool, pull after pull", price: [600, 2000], install: [250, 600], hours: "2–4 h", turbo: [2, 4], na: [0, 0], note: "Holds power on hot days and track sessions", turboOnly: true, brands: "Wagner · Mishimoto · CSF · do88 · ETS" },
  { id: "headers", name: "Headers", what: "Tuned-length primaries replace the cast manifold", price: [900, 2800], install: [500, 1200], hours: "4–8 h", turbo: [0, 0], na: [4, 8], needs: "tune", note: "Best paired with a tune; check emissions rules", brands: "Kooks · American Racing · PPE · Supersprint · JDL" },
  { id: "turbo", name: "Upgraded turbo(s) (Stage 3)", what: "Larger compressor and turbine, fuelling to match", price: [3500, 9000], install: [1200, 2800], hours: "8–16 h", turbo: [35, 60], na: [0, 0], needs: "tune", note: "Needs fuelling, clutch/trans checks and a custom tune", turboOnly: true, brands: "Pure Turbos · Garrett · BorgWarner · Vargas · TTE" },
  { id: "e85", name: "Flex-fuel / E85 kit", what: "Ethanol sensor and fuelling for E30–E85 blends", price: [400, 1500], install: [150, 500], hours: "2–3 h", turbo: [6, 12], na: [2, 4], needs: "tune", note: "Only where E85 is available; fuel economy drops", brands: "Fuel-It! · COBB · Precision Raceworks · DeatschWerks" },
];
export const EXHAUST_GAIN: Record<string, { turbo: [number, number]; na: [number, number]; db: number }> = {
  stock: { turbo: [0, 0], na: [0, 0], db: 0 },
  axleback: { turbo: [0, 0.5], na: [0, 0.5], db: 3 },
  catback: { turbo: [1, 2.5], na: [1, 2.5], db: 6 },
  titanium: { turbo: [1.5, 3], na: [1.5, 3], db: 9 },
};
/** Estimated output of a build. Gains stack sub-additively (each extra part adds a little less). */
export function estimate(eng: Engine | null, mods: string[], exhaust: string) {
  const turbo = eng?.turbo ?? true;
  let lo = 0, hi = 0;
  const parts = [...mods.map((id) => POWER_MODS.find((m) => m.id === id)).filter(Boolean).map((m) => (turbo ? m!.turbo : m!.na)), turbo ? EXHAUST_GAIN[exhaust]?.turbo ?? [0, 0] : EXHAUST_GAIN[exhaust]?.na ?? [0, 0]];
  parts.sort((a, b) => b[1] - a[1]).forEach((g, i) => { const k = i === 0 ? 1 : 0.85; lo += g[0] * k; hi += g[1] * k; });
  const pct: [number, number] = [Math.round(lo * 10) / 10, Math.round(hi * 10) / 10];
  const mid = (pct[0] + pct[1]) / 200;
  return { pct, hp: eng && eng.hp ? Math.round(eng.hp * (1 + mid)) : null, tq: eng && eng.tq ? Math.round(eng.tq * (1 + mid * (turbo ? 1.1 : 0.8))) : null, addHp: eng && eng.hp ? [Math.round((eng.hp * pct[0]) / 100), Math.round((eng.hp * pct[1]) / 100)] as [number, number] : null };
}

/* ── simulated exhaust note ─────────────────────────────────────────────
   A small synth, not a recording: firing-frequency harmonics shaped per system, swept through a rev.
   It conveys the character (deeper, louder, raspier) of each system type on this engine layout. */
let ctx: AudioContext | null = null;
let stopPrev: (() => void) | null = null;
export function playExhaust(system: string, eng: Engine | null, onEnd?: () => void) {
  if (typeof window === "undefined") return;
  stopPrev?.();
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = ctx ?? new AC();
  const ac = ctx;
  void ac.resume();
  const cyl = eng?.cyl || 4;
  const prof = { stock: { vol: 0.16, cut: 520, drive: 1.5, rasp: 0.02, pop: 0 }, axleback: { vol: 0.24, cut: 900, drive: 3, rasp: 0.05, pop: 0.1 }, catback: { vol: 0.33, cut: 1500, drive: 6, rasp: 0.1, pop: 0.3 }, titanium: { vol: 0.42, cut: 2600, drive: 10, rasp: 0.2, pop: 0.5 } }[system] ?? { vol: 0.16, cut: 520, drive: 1.5, rasp: 0.02, pop: 0 };
  const t0 = ac.currentTime + 0.05;
  const dur = 5.2;
  const redline = cyl >= 10 ? 8200 : cyl === 8 ? 6800 : 7000;
  // rpm curve: idle → blip → pull to redline → lift
  const pts: [number, number][] = [[0, 900], [0.5, 950], [0.8, 3200], [1.3, 1500], [1.7, 1800], [4.0, redline], [4.25, redline * 0.55], [dur, 1100]];
  const fire = (rpm: number) => (rpm / 60) * (cyl / 2);
  const out = ac.createGain();
  out.gain.setValueAtTime(0, t0);
  out.gain.linearRampToValueAtTime(prof.vol, t0 + 0.15);
  out.gain.setValueAtTime(prof.vol, t0 + dur - 0.5);
  out.gain.linearRampToValueAtTime(0, t0 + dur);
  const shaper = ac.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = (i / 512) - 1; curve[i] = Math.tanh(x * prof.drive); }
  shaper.curve = curve;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass"; lp.Q.value = 1.2;
  const body = ac.createBiquadFilter();
  body.type = "peaking"; body.frequency.value = cyl >= 8 ? 110 : 160; body.Q.value = 1.4; body.gain.value = 9;
  const pre = ac.createGain();
  pre.gain.value = 0.5;
  pre.connect(shaper); shaper.connect(body); body.connect(lp); lp.connect(out); out.connect(ac.destination);
  // harmonics: half-order adds the lumpy V8 / flat-engine burble
  const orders: [number, number, OscillatorType][] = [[1, 1, "sawtooth"], [0.5, eng?.layout === "v" && cyl === 8 ? 0.7 : eng?.layout === "flat" ? 0.45 : 0.18, "sawtooth"], [2, 0.35, "square"], [1.5, cyl === 5 ? 0.5 : 0.12, "sawtooth"]];
  const nodes: (OscillatorNode | AudioBufferSourceNode)[] = [];
  for (const [ord, amp, type] of orders) {
    const o = ac.createOscillator();
    o.type = type;
    const g = ac.createGain();
    g.gain.value = amp;
    pts.forEach(([t, rpm], i) => (i === 0 ? o.frequency.setValueAtTime(fire(rpm) * ord, t0) : o.frequency.linearRampToValueAtTime(fire(rpm) * ord, t0 + t)));
    o.connect(g); g.connect(pre); o.start(t0); o.stop(t0 + dur);
    nodes.push(o);
  }
  pts.forEach(([t, rpm], i) => { const f = prof.cut * (0.6 + rpm / redline); if (i === 0) lp.frequency.setValueAtTime(f, t0); else lp.frequency.linearRampToValueAtTime(f, t0 + t); });
  // rasp + overrun crackle
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / ac.sampleRate;
    const overrun = t > 4.2 && t < 5 ? prof.pop : 0;
    d[i] = (Math.random() * 2 - 1) * prof.rasp + (overrun && Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 4 * overrun : 0);
  }
  const noise = ac.createBufferSource();
  noise.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.6;
  noise.connect(bp); bp.connect(out); noise.start(t0);
  nodes.push(noise);
  const timer = setTimeout(() => { stopPrev = null; onEnd?.(); }, dur * 1000 + 100);
  stopPrev = () => { clearTimeout(timer); try { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setValueAtTime(0, ac.currentTime); nodes.forEach((n) => n.stop()); } catch {} onEnd?.(); };
}
export const stopExhaust = () => stopPrev?.();

/** Carbon body panels that can be swapped on the 3D model when the model names its panels. */
export const CARBON_PARTS: { id: string; name: string; re: RegExp; price: [number, number]; install: [number, number]; weight: string; note: string }[] = [
  { id: "hood", name: "Carbon hood", re: /hood|bonnet/i, price: [1200, 3800], install: [200, 450], weight: "−5 to −9 kg", note: "Vented versions help under-hood temps; hood pins recommended on track" },
  { id: "roof", name: "Carbon roof", re: /roof(?!.*(rail|rack|liner|glass))/i, price: [1800, 4500], install: [600, 1500], weight: "−4 to −6 kg", note: "Bonded panel — body-shop job; wrap is the low-cost alternative" },
  { id: "mirrors", name: "Carbon mirror caps", re: /mirror(?!.*glass)/i, price: [250, 900], install: [50, 150], weight: "cosmetic", note: "Replacement caps fit better than stick-on covers" },
  { id: "trunk", name: "Carbon trunk lid", re: /trunk|boot(?!h)|decklid|tailgate/i, price: [1100, 3200], install: [200, 450], weight: "−4 to −8 kg", note: "Check for integrated spoiler and camera cut-outs" },
];
