import { Case, PARTS, Part, Vehicle, WheelVariant, partById, vehicleById, DATA_DATE, REGION } from "./data";

// ── Fitment (PRD FR-15/16, §5.2): status decided by DATA RULES, never by AI.
export type FitStatus = "matched" | "confirm" | "nofit" | "nodata";
export const FIT_LABEL: Record<FitStatus, string> = {
  matched: "已匹配",
  confirm: "需专业确认",
  nofit: "不适用",
  nodata: "暂无数据",
};
export const FIT_COLOR: Record<FitStatus, string> = {
  matched: "var(--ok)",
  confirm: "var(--warn)",
  nofit: "var(--bad)",
  nodata: "var(--none)",
};

export type FitCheck = { key: string; label: string; ok: boolean | null; detail: string; glossary?: string };
export type FitResult = { status: FitStatus; checks: FitCheck[]; gaps: string[]; questions: string[] };

export function checkWheelFit(v: WheelVariant | undefined, vehicle: Vehicle | undefined, trimName?: string): FitResult {
  if (!v || !vehicle) {
    return {
      status: "nodata",
      checks: [],
      gaps: [!vehicle ? "未选择车辆 / 车辆数据缺失" : "零件规格缺失"],
      questions: ["请先添加车辆档案（年份 / 品牌 / 车型 / Trim）"],
    };
  }
  const trim = vehicle.trims.find((t) => t.name === trimName);
  const checks: FitCheck[] = [];
  const gaps: string[] = [];
  const questions: string[] = [];

  const boltOk = v.bolt === vehicle.bolt;
  checks.push({ key: "bolt", label: "孔距 PCD", ok: boltOk, detail: `${v.bolt} vs 车辆 ${vehicle.bolt}`, glossary: "bolt" });

  const cbOk = v.cb >= vehicle.centerBore;
  const cbExact = Math.abs(v.cb - vehicle.centerBore) < 0.2;
  checks.push({ key: "cb", label: "中心孔", ok: cbOk, detail: cbOk ? (cbExact ? `${v.cb}mm 完全一致` : `${v.cb}mm > ${vehicle.centerBore}mm，需要导环`) : `${v.cb}mm 小于车辆 ${vehicle.centerBore}mm`, glossary: "centerbore" });
  if (cbOk && !cbExact) questions.push(`需要 ${v.cb}→${vehicle.centerBore}mm 中心孔导环`);

  const diaOk = v.dia >= vehicle.diaRange[0] && v.dia <= vehicle.diaRange[1];
  checks.push({ key: "dia", label: "直径", ok: diaOk, detail: `${v.dia}" · 数据范围 ${vehicle.diaRange[0]}–${vehicle.diaRange[1]}"`, glossary: "diameter" });

  let brakeOk: boolean | null = null;
  if (trim) {
    brakeOk = v.dia >= trim.minWheelDia;
    checks.push({ key: "brake", label: "制动间隙", ok: brakeOk, detail: `${trim.name}（${trim.brake}）最小 ${trim.minWheelDia}"`, glossary: "diameter" });
  } else {
    checks.push({ key: "brake", label: "制动间隙", ok: null, detail: "缺少 Trim / 制动配置", glossary: "diameter" });
    gaps.push("Trim / 制动系统配置");
  }

  const wOk = v.width >= vehicle.widthRange[0] && v.width <= vehicle.widthRange[1];
  checks.push({ key: "width", label: "宽度", ok: wOk, detail: `${v.width}J · 数据范围 ${vehicle.widthRange[0]}–${vehicle.widthRange[1]}J`, glossary: "width" });

  const [lo, hi] = vehicle.offsetRange;
  const offOk = v.offset >= lo && v.offset <= hi;
  const offNear = !offOk && v.offset >= lo - 5 && v.offset <= hi + 5;
  checks.push({ key: "offset", label: "偏距 ET", ok: offOk ? true : offNear ? null : false, detail: `ET${v.offset} · 数据范围 ET${lo}–${hi}`, glossary: "offset" });

  gaps.push("实际测量（翼子板间隙、当前悬挂高度）");
  questions.push("当前悬挂是否原厂高度？若已降低，偏距需重新评估");
  if (vehicle.staggered) questions.push("原厂为前后不同尺寸，确认前后分别的规格");

  let status: FitStatus = "matched";
  if (!boltOk || !cbOk || !diaOk || brakeOk === false || (!offOk && !offNear)) status = "nofit";
  else if (!trim || offNear || !wOk) status = "confirm";
  if (offNear) questions.push(`ET${v.offset} 接近边界，询问是否需要卷边或调整外倾角`);
  if (!boltOk) questions.push("孔距不一致：不建议使用转换垫片，请咨询专业人员");
  return { status, checks, gaps, questions };
}

// ── Data completeness (FR-03 / FR-04)
export function caseCompleteness(c: Case) {
  const fields: [string, boolean][] = [
    ["车辆配置", !!c.trim],
    ["零件型号", !!c.wheel.sku],
    ["轮胎规格", !!c.tire],
    ["费用", c.cost.amount !== null],
    ["安装信息", !!c.install.shop || !!c.install.hours],
    ["实测适配", c.measured],
    ["车主说明", c.story.length > 10],
  ];
  const have = fields.filter((f) => f[1]).length;
  return { pct: Math.round((have / fields.length) * 100), missing: fields.filter((f) => !f[1]).map((f) => f[0]), fields };
}

// ── Build config & budget (FR-18/19)
export type BuildConfig = {
  wheelPartId: string;
  wheelSku: string;
  finish: string;
  tirePartId?: string;
  tireSku?: string;
  drop: number;
  bodyHex: string;
  caliperHex: string;
};

export type BudgetLine = { label: string; low: number; high: number; type: string; source: string; date: string; partId?: string };

export function buildBudget(cfg: BuildConfig, vehicle?: Vehicle): { lines: BudgetLine[]; low: number; high: number } {
  const wheel = partById(cfg.wheelPartId);
  const wv = wheel?.wheelVariants?.find((v) => v.sku === cfg.wheelSku);
  const tire = cfg.tirePartId ? partById(cfg.tirePartId) : undefined;
  const tv = tire?.tireVariants?.find((v) => v.sku === cfg.tireSku);
  const lines: BudgetLine[] = [];
  if (wheel && wv) lines.push({ label: `${wheel.brand} ${wheel.model} ×4`, low: wv.price * 4, high: Math.round(wv.price * 4 * 1.08), type: wheel.priceType, source: wheel.merchants[0]?.name ?? "—", date: wheel.updated, partId: wheel.id });
  if (tire && tv) lines.push({ label: `${tire.brand} ${tire.model} ${tv.size} ×4`, low: tv.price * 4, high: Math.round(tv.price * 4 * 1.1), type: tire.priceType, source: tire.merchants[0]?.name ?? "—", date: tire.updated, partId: tire.id });
  lines.push({ label: "安装 + 动平衡 ×4", low: 100, high: 180, type: "估算区间", source: "本地门店均价（演示）", date: DATA_DATE });
  lines.push({ label: "四轮定位", low: 120, high: 220, type: "估算区间", source: "本地门店均价（演示）", date: DATA_DATE });
  lines.push({ label: "锥座螺丝套装", low: 70, high: 110, type: "最近查询价格", source: "Google Shopping", date: DATA_DATE, partId: "acc-lug" });
  if (wv && vehicle && Math.abs(wv.cb - vehicle.centerBore) >= 0.2 && wv.cb > vehicle.centerBore)
    lines.push({ label: "中心孔导环", low: 20, high: 35, type: "估算区间", source: "Google Shopping", date: DATA_DATE, partId: "acc-hubring" });
  lines.push({ label: "TPMS 转移 / 重新学习", low: 0, high: 220, type: "估算区间", source: "转移原车 $0 · 新购 4 个约 $220", date: DATA_DATE, partId: "acc-tpms" });
  const low = lines.reduce((s, l) => s + l.low, 0);
  const high = lines.reduce((s, l) => s + l.high, 0);
  return { lines, low, high };
}

export const usd = (n: number) => "$" + n.toLocaleString("en-US");
export const META = { region: REGION, currency: "USD", date: DATA_DATE };

export function configFromCase(c: Case): BuildConfig {
  return {
    wheelPartId: c.wheel.partId,
    wheelSku: c.wheel.sku,
    finish: c.wheel.finish,
    tirePartId: c.tire?.partId,
    tireSku: c.tire?.sku,
    drop: c.drop,
    bodyHex: c.bodyHex,
    caliperHex: "#d8261c",
  };
}

export function finishHex(part: Part | undefined, finish: string) {
  return part?.finishes?.find((f) => f.name === finish)?.hex ?? "#9da1a8";
}

export const wheelParts = () => PARTS.filter((p) => p.category === "wheel");
export const tireParts = () => PARTS.filter((p) => p.category === "tire");

export function caseMinPrice(c: Case) {
  return c.cost.amount;
}

export { vehicleById, partById };
