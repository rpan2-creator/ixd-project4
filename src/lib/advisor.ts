import { CASES, STYLES, Style, VEHICLES, vehicleById } from "./data";
import { caseCompleteness } from "./logic";

export type Intent = { styles: Style[]; budgetMax?: number; vehicleId?: string; usage?: string; keywords: string[] };
export type AdvisorResult = {
  intent: Intent;
  matches: { caseId: string; score: number; reasons: string[] }[];
  summary: string;
  engine: "rules-demo" | "llm";
  unsure: string[];
};

// AI-01: natural language → style / category / filters (rule-based fallback)
export function parseIntent(q: string): Intent {
  const s = q.toLowerCase();
  const styles = new Set<Style>();
  const kw: string[] = [];
  const map: [RegExp, Style, string][] = [
    [/运动|赛道|track|轻量|圈速|性能/, "Track", "运动/赛道"],
    [/通勤|日常|舒适|daily|家用|上班/, "Daily", "日常舒适"],
    [/低调|原厂|oem|克制|不夸张/, "OEM+", "低调原厂感"],
    [/低趴|stance|姿态|降低|宽体/, "Stance", "低姿态"],
    [/高级|豪华|luxury|大尺寸|质感/, "Luxury", "高级质感"],
    [/jdm|日系|rays|volk/, "JDM", "日系"],
  ];
  map.forEach(([re, st, label]) => {
    if (re.test(s)) {
      styles.add(st);
      kw.push(label);
    }
  });
  let budgetMax: number | undefined;
  const m = s.match(/(\d+(?:\.\d+)?)\s*(k|千|万)?\s*(美元|刀|usd|\$)?/);
  const m2 = s.match(/\$\s?(\d[\d,]*)/);
  if (m2) budgetMax = Number(m2[1].replace(/,/g, ""));
  else if (m && Number(m[1]) > 0) {
    const n = Number(m[1]);
    budgetMax = m[2] === "k" || m[2] === "千" ? n * 1000 : m[2] === "万" ? n * 10000 : n >= 300 ? n : undefined;
  }
  if (!budgetMax && /预算有限|便宜|省钱|budget/.test(s)) {
    budgetMax = 3000;
    kw.push("预算有限 → ≤ $3,000");
  }
  let vehicleId: string | undefined;
  for (const v of VEHICLES) {
    const names = [v.make, v.model, v.gen, `${v.make} ${v.model}`].map((x) => x.toLowerCase());
    if (names.some((n) => n.length > 1 && s.includes(n))) vehicleId = v.id;
  }
  if (!vehicleId) {
    if (/911|保时捷/.test(s)) vehicleId = "porsche-911-992";
    else if (/m4|宝马/.test(s)) vehicleId = "bmw-m4-g82";
    else if (/野马|mustang/.test(s)) vehicleId = "ford-mustang-s650";
    else if (/特斯拉|model ?3/.test(s)) vehicleId = "tesla-model3-highland";
    else if (/amg|奔驰/.test(s)) vehicleId = "amg-gt-c190";
    else if (/奥迪|rs ?5/.test(s)) vehicleId = "audi-rs5-b9";
  }
  const usage = /通勤|日常|上班/.test(s) ? "日常通勤" : /赛道|track/.test(s) ? "赛道日" : undefined;
  return { styles: [...styles], budgetMax, vehicleId, usage, keywords: kw };
}

// AI-02: retrieve from the platform's own case library only (no invented cases)
export function matchCases(intent: Intent, myVehicleId?: string): AdvisorResult {
  const vid = intent.vehicleId ?? myVehicleId;
  const scored = CASES.map((c) => {
    let score = 0;
    const reasons: string[] = [];
    if (vid && c.vehicleId === vid) {
      score += 3;
      reasons.push(`同车型：${vehicleById(vid)?.make} ${vehicleById(vid)?.model}`);
    }
    const hit = c.styles.filter((s) => intent.styles.includes(s));
    if (hit.length) {
      score += hit.length * 2;
      reasons.push(`风格匹配：${hit.join(" / ")}`);
    }
    if (intent.budgetMax) {
      if (c.cost.amount === null) reasons.push("费用未提供（信息不足）");
      else if (c.cost.amount <= intent.budgetMax) {
        score += 2;
        reasons.push(`费用 $${c.cost.amount.toLocaleString()} 在预算内（${c.cost.type}）`);
      } else score -= 2;
    }
    const comp = caseCompleteness(c).pct;
    score += comp / 100;
    if (comp >= 85) reasons.push(`数据完整度 ${comp}%`);
    return { caseId: c.id, score, reasons };
  })
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  const unsure: string[] = [];
  if (!vid) unsure.push("未识别车型 —— 添加车辆后推荐会更准确");
  if (!intent.budgetMax) unsure.push("未提供预算");
  if (!intent.styles.length) unsure.push("未识别明确风格，已按数据完整度排序");
  const styleNames = intent.styles.map((s) => STYLES.find((x) => x.id === s)?.label).join(" + ");
  const summary = `我把你的描述理解为：${styleNames || "风格未明确"}${intent.budgetMax ? `，预算 ≤ $${intent.budgetMax.toLocaleString()}` : ""}${intent.usage ? `，用途「${intent.usage}」` : ""}。以下案例全部来自平台案例库，匹配原因逐条列出；适配状态请以车辆档案下的数据规则为准。`;
  return { intent, matches: scored, summary, engine: "rules-demo", unsure };
}
