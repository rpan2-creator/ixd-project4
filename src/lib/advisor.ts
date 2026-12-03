import { BuildConfig, STOCK, lineItems, totals } from "./build";
import { WHEELS } from "./catalog";
import { BUILDS, Style } from "./inspiration";
import type { VehicleSpec } from "./vehicles";

export type Intent = { styles: Style[]; budgetMax?: number; season?: "all-season" | "summer"; track?: boolean; color?: string; keywords: string[] };

export function parseIntent(q: string): Intent {
  const s = q.toLowerCase();
  const styles = new Set<Style>();
  const kw: string[] = [];
  const add = (re: RegExp, st: Style, label: string) => {
    if (re.test(s)) {
      styles.add(st);
      kw.push(label);
    }
  };
  add(/track|aggressive|race|lap|autocross|sporty|sport/, "Track", "track / sporty");
  add(/daily|comfort|commute|everyday|practical/, "Daily", "daily-friendly");
  add(/clean|subtle|oem|factory|understated|classy/, "OEM+", "clean OEM+");
  add(/low|stance|slammed|lowered|fitment/, "Stance", "lowered stance");
  const neg = (w: string) => new RegExp(`(nothing|not|no|without|never)\\s+(too\\s+)?${w}`).test(s);
  if (/show|loud|wild|head ?turn|bold/.test(s) && !neg("loud") && !neg("wild") && !neg("bold")) {
    styles.add("Show");
    kw.push("show car");
  }
  let budgetMax: number | undefined;
  const m = s.match(/\$\s?(\d[\d,]*)(k)?|(\d[\d,]*)\s?(k|dollars|usd|bucks)/);
  if (m) {
    const n = Number((m[1] ?? m[3]).replace(/,/g, ""));
    budgetMax = m[2] === "k" || m[4] === "k" ? n * 1000 : n;
    kw.push(`budget ≤ $${budgetMax.toLocaleString()}`);
  } else if (/cheap|budget|afford|tight/.test(s)) {
    budgetMax = 3500;
    kw.push("tight budget → ≤ $3,500");
  }
  const season = /winter|snow|all[- ]season|year[- ]round/.test(s) ? "all-season" : /summer|grip/.test(s) ? "summer" : undefined;
  if (season) kw.push(season);
  const colors: [RegExp, string][] = [[/grey|gray|nardo/, "nardo"], [/white/, "arctic"], [/black/, "obsidian"], [/red/, "rosso"], [/green/, "racing-green"], [/blue/, "miami"], [/orange|papaya/, "papaya"], [/purple/, "purple"]];
  const color = colors.find(([re]) => re.test(s))?.[1];
  if (color) kw.push(`colour: ${color}`);
  return { styles: [...styles], budgetMax, season, track: styles.has("Track"), color, keywords: kw };
}

/** Turn an intent into a concrete config — only from catalog items, priced by the same engine. */
export function suggest(intent: Intent, v?: VehicleSpec, trim?: string) {
  const dia = v ? Math.min(Math.max(v.oe.dia, v.diaRange[0]), v.diaRange[1]) : 19;
  const has = (st: Style) => intent.styles.includes(st);
  const pickWheel = () => {
    const pool = has("Track") ? ["apex-ec7", "enkei-rpf1", "volk-te37-ultra", "gram-57cr"] : has("OEM+") ? ["bbs-cir", "hre-ff04", "volk-te37-ultra"] : has("Show") || has("Stance") ? ["vossen-hf5", "bbs-cir", "hre-ff04"] : ["hre-ff04", "forgestar-f14", "bbs-cir", "enkei-rpf1"];
    return [...pool, ...WHEELS.map((w) => w.id).filter((id) => !pool.includes(id))];
  };
  let best: { config: BuildConfig; low: number; high: number } | null = null;
  for (const wid of pickWheel()) {
    for (const d of [dia, dia + 1, dia - 1]) {
      const cfg: BuildConfig = {
        ...STOCK,
        wheel: { id: wid, dia: d, finish: ((f) => (WHEELS.find((w) => w.id === wid)!.finishes.some((x) => x.id === f) ? f : WHEELS.find((w) => w.id === wid)!.finishes[0].id))(has("OEM+") ? "silver" : "bronze") },
        tire: intent.season === "all-season" ? "michelin-psas4" : has("Track") ? "michelin-ps4s" : "michelin-psas4",
        paint: intent.color ? { color: intent.color, finish: has("OEM+") ? "satin" : "gloss", method: "wrap" } : STOCK.paint,
        aero: { lip: has("Track") || has("Show") || has("Stance"), skirts: has("Show") || has("Stance"), diffuser: has("Show"), wing: has("Track") && !intent.budgetMax ? "gtwing" : has("Track") || has("OEM+") ? "ducktail" : "none", trim: has("OEM+") || has("Track") ? "carbon" : "black" },
        height: has("Stance") ? "coilovers" : has("Track") ? "coilovers" : has("Daily") ? "stock" : "springs",
        brakes: { caliper: has("Track") ? "red" : "stock", bbk: false },
        tint: has("Daily") ? "35" : "none",
      };
      // fix finish to one the wheel actually has
      const lines = lineItems(cfg, v, trim);
      const wl = lines.find((l) => l.cat === "wheels" && l.partId);
      if (!wl || wl.fit === "nofit") continue;
      let t = totals(lines);
      if (intent.budgetMax) {
        // drop extras one at a time (least important first) until the estimate fits the budget
        const steps: ((c: BuildConfig) => void)[] = [
          (c) => (c.aero.diffuser = false),
          (c) => (c.aero.wing = "none"),
          (c) => (c.aero.skirts = false),
          (c) => (c.tint = "none"),
          (c) => !intent.color && (c.paint = STOCK.paint),
          (c) => (c.height = c.height === "coilovers" ? "springs" : c.height),
          (c) => (c.aero.trim = "stock"),
          (c) => (c.aero.lip = false),
          (c) => (c.height = "stock"),
          (c) => (c.paint = STOCK.paint),
          (c) => (c.tire = "conti-dws06"),
        ];
        for (const step of steps) {
          if (t.high <= intent.budgetMax) break;
          step(cfg);
          t = totals(lineItems(cfg, v, trim));
        }
        if (t.high > intent.budgetMax * 1.1) continue;
      }
      best = { config: cfg, low: t.low, high: t.high };
      break;
    }
    if (best) break;
  }
  const builds = BUILDS.map((b) => {
    let score = 0;
    const reasons: string[] = [];
    if (v && b.vehicleId === v.id) {
      score += 3;
      reasons.push("Same platform as your car");
    }
    const hit = b.styles.filter((s) => intent.styles.includes(s));
    if (hit.length) {
      score += hit.length * 2;
      reasons.push(`Style: ${hit.join(", ")}`);
    }
    if (intent.budgetMax && b.reportedCost !== null && b.reportedCost <= intent.budgetMax) {
      score += 1;
      reasons.push(`Reported $${b.reportedCost.toLocaleString()} — within budget`);
    }
    return { id: b.id, score, reasons };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const unsure: string[] = [];
  if (!v) unsure.push("No car selected — fitment can't be checked yet");
  if (!intent.styles.length) unsure.push("No clear style detected — showing a balanced setup");
  if (!intent.budgetMax) unsure.push("No budget given");
  return { best, builds, unsure };
}
