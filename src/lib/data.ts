// ─────────────────────────────────────────────────────────────
// Demo dataset (PRD §8.1 / §8.4): curated, simulated sample data.
// Every price / fitment number here is a DEMO value and is labelled
// as such in the UI. Swap these with real API data in src/lib/api.ts.
// ─────────────────────────────────────────────────────────────

export const DATA_DATE = "2026-11-28";
export const REGION = "US · NY";

export const img = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export type WheelDesign = "six" | "twin" | "mesh" | "multi" | "split5" | "five" | "y10";

export type Vehicle = {
  id: string;
  make: string;
  model: string;
  gen: string;
  years: [number, number];
  trims: { name: string; minWheelDia: number; brake: string }[];
  bolt: string;
  centerBore: number;
  diaRange: [number, number];
  widthRange: [number, number];
  offsetRange: [number, number];
  stockTire: string;
  staggered: boolean;
  cover: string;
  hp: string;
  drive: string;
};

export const VEHICLES: Vehicle[] = [
  {
    id: "porsche-911-992", make: "Porsche", model: "911 Carrera", gen: "992", years: [2020, 2025],
    trims: [
      { name: "Carrera", minWheelDia: 19, brake: "标准 4 活塞" },
      { name: "Carrera S", minWheelDia: 20, brake: "标准 6 活塞" },
      { name: "Carrera GTS", minWheelDia: 20, brake: "6 活塞 / 可选 PCCB" },
    ],
    bolt: "5x130", centerBore: 71.6, diaRange: [19, 21], widthRange: [8.5, 11.5], offsetRange: [45, 70],
    stockTire: "245/35ZR20 · 305/30ZR21", staggered: true, cover: "photo-1503376780353-7e6692767b70", hp: "379–473 hp", drive: "RWD / AWD",
  },
  {
    id: "bmw-m4-g82", make: "BMW", model: "M4", gen: "G82", years: [2021, 2026],
    trims: [
      { name: "Base", minWheelDia: 18, brake: "M 复合制动" },
      { name: "Competition", minWheelDia: 19, brake: "M 复合制动" },
      { name: "Competition xDrive · M Carbon", minWheelDia: 20, brake: "M 碳陶制动" },
    ],
    bolt: "5x112", centerBore: 66.6, diaRange: [18, 20], widthRange: [9, 11], offsetRange: [20, 45],
    stockTire: "275/35ZR19 · 285/30ZR20", staggered: true, cover: "photo-1617531653332-bd46c24f2068", hp: "473–543 hp", drive: "RWD / AWD",
  },
  {
    id: "ford-mustang-s650", make: "Ford", model: "Mustang", gen: "S650", years: [2024, 2026],
    trims: [
      { name: "EcoBoost", minWheelDia: 18, brake: "标准" },
      { name: "GT", minWheelDia: 18, brake: "标准 / 可选 Brembo" },
      { name: "GT Performance Pack", minWheelDia: 19, brake: "Brembo 6 活塞" },
      { name: "Dark Horse", minWheelDia: 19, brake: "Brembo 6 活塞" },
    ],
    bolt: "5x114.3", centerBore: 70.5, diaRange: [18, 20], widthRange: [8.5, 11], offsetRange: [25, 55],
    stockTire: "255/40R19 · 275/40R19", staggered: true, cover: "photo-1494976388531-d1058494cdd8", hp: "315–500 hp", drive: "RWD",
  },
  {
    id: "tesla-model3-highland", make: "Tesla", model: "Model 3", gen: "Highland", years: [2024, 2026],
    trims: [
      { name: "RWD", minWheelDia: 18, brake: "标准" },
      { name: "Long Range AWD", minWheelDia: 18, brake: "标准" },
      { name: "Performance", minWheelDia: 20, brake: "Performance 制动" },
    ],
    bolt: "5x114.3", centerBore: 64.1, diaRange: [18, 20], widthRange: [8.5, 9.5], offsetRange: [30, 45],
    stockTire: "235/45R18", staggered: false, cover: "photo-1560958089-b8a1929cea89", hp: "286–510 hp", drive: "RWD / AWD",
  },
  {
    id: "amg-gt-c190", make: "Mercedes-AMG", model: "GT Coupe", gen: "C192", years: [2024, 2026],
    trims: [
      { name: "GT 55", minWheelDia: 20, brake: "AMG 高性能制动" },
      { name: "GT 63", minWheelDia: 20, brake: "AMG 高性能制动 / 可选碳陶" },
    ],
    bolt: "5x112", centerBore: 66.6, diaRange: [20, 21], widthRange: [9.5, 12], offsetRange: [25, 55],
    stockTire: "265/40ZR20 · 295/35ZR20", staggered: true, cover: "photo-1618843479313-40f8afb4b4d8", hp: "469–577 hp", drive: "AWD",
  },
  {
    id: "audi-rs5-b9", make: "Audi", model: "RS 5", gen: "B9", years: [2018, 2025],
    trims: [
      { name: "Coupe", minWheelDia: 19, brake: "标准钢制" },
      { name: "Sportback · 碳陶", minWheelDia: 20, brake: "碳陶制动" },
    ],
    bolt: "5x112", centerBore: 66.5, diaRange: [19, 21], widthRange: [8.5, 10], offsetRange: [20, 35],
    stockTire: "275/35R19", staggered: false, cover: "photo-1606664515524-ed2f786a0bd6", hp: "444 hp", drive: "AWD",
  },
];

export type PriceType = "实时商家价格" | "最近查询价格" | "社区自报" | "估算区间";
export type Merchant = { name: string; url: string; type: "品牌官网" | "零售商" | "二手平台"; affiliate?: boolean };

export type WheelVariant = { sku: string; dia: number; width: number; offset: number; bolt: string; cb: number; weightLb: number; price: number };
export type TireVariant = { sku: string; size: string; dia: number; price: number };

export type Part = {
  id: string;
  category: "wheel" | "tire" | "accessory";
  brand: string;
  model: string;
  design?: WheelDesign;
  construction?: string;
  finishes?: { name: string; hex: string }[];
  wheelVariants?: WheelVariant[];
  tireVariants?: TireVariant[];
  unitPrice?: number;
  unitLabel?: string;
  blurb: string;
  priceType: PriceType;
  updated: string;
  merchants: Merchant[];
};

const shop = (q: string): Merchant[] => [
  { name: "Google Shopping 搜索", url: `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`, type: "零售商", affiliate: true },
  { name: "eBay 二手", url: `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}`, type: "二手平台" },
];

export const PARTS: Part[] = [
  {
    id: "volk-te37-ultra", category: "wheel", brand: "Volk Racing", model: "TE37 Ultra M-Spec", design: "six", construction: "锻造 Forged",
    finishes: [{ name: "Bronze", hex: "#9a7a3c" }, { name: "Diamond Dark Gunmetal", hex: "#3c3e44" }, { name: "Blast Black", hex: "#141416" }],
    wheelVariants: [
      { sku: "TE37U-1995-112-35", dia: 19, width: 9.5, offset: 35, bolt: "5x112", cb: 66.6, weightLb: 19.6, price: 1180 },
      { sku: "TE37U-2010-112-30", dia: 20, width: 10, offset: 30, bolt: "5x112", cb: 66.6, weightLb: 21.8, price: 1340 },
      { sku: "TE37U-1995-114-38", dia: 19, width: 9.5, offset: 38, bolt: "5x114.3", cb: 73.1, weightLb: 19.4, price: 1160 },
      { sku: "TE37U-2010-130-50", dia: 20, width: 10, offset: 50, bolt: "5x130", cb: 71.6, weightLb: 21.5, price: 1420 },
    ],
    blurb: "经典六辐锻造轮毂，轻量、刚性高，赛道与街道兼顾。", priceType: "最近查询价格", updated: DATA_DATE,
    merchants: [{ name: "RAYS 官网", url: "https://www.rayswheels.co.jp/", type: "品牌官网" }, ...shop("Volk TE37 Ultra M-Spec")],
  },
  {
    id: "enkei-rpf1", category: "wheel", brand: "Enkei", model: "RPF1", design: "twin", construction: "MAT 旋压",
    finishes: [{ name: "Silver", hex: "#c9ccd1" }, { name: "Matte Black", hex: "#18181a" }, { name: "Gold", hex: "#b8963e" }],
    wheelVariants: [
      { sku: "RPF1-1895-114-38", dia: 18, width: 9.5, offset: 38, bolt: "5x114.3", cb: 73.0, weightLb: 17.2, price: 415 },
      { sku: "RPF1-1895-112-35", dia: 18, width: 9.5, offset: 35, bolt: "5x112", cb: 66.5, weightLb: 17.4, price: 425 },
      { sku: "RPF1-1810-114-45", dia: 18, width: 10, offset: 45, bolt: "5x114.3", cb: 73.0, weightLb: 17.9, price: 430 },
    ],
    blurb: "入门赛道轮毂标杆，价格友好、重量轻。", priceType: "实时商家价格", updated: DATA_DATE,
    merchants: [{ name: "Enkei 官网", url: "https://www.enkei.com/", type: "品牌官网" }, ...shop("Enkei RPF1")],
  },
  {
    id: "bbs-cir", category: "wheel", brand: "BBS", model: "CI-R", design: "mesh", construction: "流动成型 Flow Formed",
    finishes: [{ name: "Platinum Silver", hex: "#b7bbc1" }, { name: "Nürburgring Edition", hex: "#1c1c1e" }, { name: "Black w/ Polished Rim", hex: "#101012" }],
    wheelVariants: [
      { sku: "CIR-2085-112-35", dia: 20, width: 8.5, offset: 35, bolt: "5x112", cb: 66.5, weightLb: 22.0, price: 890 },
      { sku: "CIR-2010-112-25", dia: 20, width: 10, offset: 25, bolt: "5x112", cb: 66.5, weightLb: 23.8, price: 960 },
      { sku: "CIR-2010-130-55", dia: 20, width: 10, offset: 55, bolt: "5x130", cb: 71.6, weightLb: 23.1, price: 1040 },
      { sku: "CIR-1985-114-40", dia: 19, width: 8.5, offset: 40, bolt: "5x114.3", cb: 64.1, weightLb: 20.6, price: 820 },
    ],
    blurb: "德系 OEM+ 首选的十字网辐，质感高级。", priceType: "最近查询价格", updated: DATA_DATE,
    merchants: [{ name: "BBS 官网", url: "https://www.bbs.com/", type: "品牌官网" }, ...shop("BBS CI-R")],
  },
  {
    id: "hre-ff04", category: "wheel", brand: "HRE", model: "FF04 FlowForm", design: "multi", construction: "流动成型 Flow Formed",
    finishes: [{ name: "Liquid Silver", hex: "#cfd2d6" }, { name: "Tarmac", hex: "#2b2d31" }],
    wheelVariants: [
      { sku: "FF04-2095-130-52", dia: 20, width: 9.5, offset: 52, bolt: "5x130", cb: 71.6, weightLb: 22.4, price: 780 },
      { sku: "FF04-2011-130-63", dia: 20, width: 11, offset: 63, bolt: "5x130", cb: 71.6, weightLb: 24.9, price: 840 },
      { sku: "FF04-2090-114-35", dia: 20, width: 9, offset: 35, bolt: "5x114.3", cb: 64.1, weightLb: 22.0, price: 760 },
    ],
    blurb: "多辐设计，视觉显大，适合 Daily 与 Luxury 方向。", priceType: "实时商家价格", updated: DATA_DATE,
    merchants: [{ name: "HRE 官网", url: "https://www.hrewheels.com/", type: "品牌官网" }, ...shop("HRE FF04")],
  },
  {
    id: "vossen-hf5", category: "wheel", brand: "Vossen", model: "HF-5", design: "split5", construction: "Hybrid Forged",
    finishes: [{ name: "Gloss Black", hex: "#0e0e10" }, { name: "Satin Bronze", hex: "#7d6032" }, { name: "Tinted Gloss Clear", hex: "#5b5d62" }],
    wheelVariants: [
      { sku: "HF5-2095-112-30", dia: 20, width: 9.5, offset: 30, bolt: "5x112", cb: 66.6, weightLb: 24.6, price: 520 },
      { sku: "HF5-2010-114-38", dia: 20, width: 10, offset: 38, bolt: "5x114.3", cb: 73.1, weightLb: 25.2, price: 540 },
      { sku: "HF5-2090-114-40", dia: 20, width: 9, offset: 40, bolt: "5x114.3", cb: 64.1, weightLb: 24.1, price: 510 },
    ],
    blurb: "分叉五辐，中等预算即可获得强视觉冲击。", priceType: "实时商家价格", updated: DATA_DATE,
    merchants: [{ name: "Vossen 官网", url: "https://vossenwheels.com/", type: "品牌官网" }, ...shop("Vossen HF-5")],
  },
  {
    id: "apex-ec7", category: "wheel", brand: "Apex", model: "EC-7", design: "five", construction: "Flow Formed",
    finishes: [{ name: "Anthracite", hex: "#2f3136" }, { name: "Race Silver", hex: "#c2c5ca" }],
    wheelVariants: [
      { sku: "EC7-1895-112-35", dia: 18, width: 9.5, offset: 35, bolt: "5x112", cb: 66.6, weightLb: 19.9, price: 395 },
      { sku: "EC7-1910-112-25", dia: 19, width: 10, offset: 25, bolt: "5x112", cb: 66.6, weightLb: 21.0, price: 425 },
    ],
    blurb: "宝马圈赛道日常两用热门款，耐用、厚实。", priceType: "实时商家价格", updated: DATA_DATE,
    merchants: [{ name: "Apex 官网", url: "https://www.apexraceparts.com/", type: "品牌官网" }, ...shop("Apex EC-7")],
  },
  {
    id: "rays-57cr", category: "wheel", brand: "Gram Lights", model: "57CR", design: "y10", construction: "铸造 Cast",
    finishes: [{ name: "Gunblue", hex: "#2e3b4a" }, { name: "Super Dark Gunmetal", hex: "#232427" }],
    wheelVariants: [
      { sku: "57CR-1895-114-38", dia: 18, width: 9.5, offset: 38, bolt: "5x114.3", cb: 73.0, weightLb: 18.9, price: 420 },
      { sku: "57CR-1995-114-35", dia: 19, width: 9.5, offset: 35, bolt: "5x114.3", cb: 73.0, weightLb: 20.5, price: 460 },
    ],
    blurb: "JDM 风格 Y 型辐条，预算型运动外观。", priceType: "社区自报", updated: "2026-10-14",
    merchants: [...shop("Gram Lights 57CR")],
  },
  // ── Tires
  {
    id: "michelin-ps4s", category: "tire", brand: "Michelin", model: "Pilot Sport 4S",
    tireVariants: [
      { sku: "PS4S-2553519", size: "255/35ZR19", dia: 19, price: 345 },
      { sku: "PS4S-2753520", size: "275/35ZR20", dia: 20, price: 410 },
      { sku: "PS4S-2454020", size: "245/40ZR20", dia: 20, price: 368 },
      { sku: "PS4S-2654018", size: "265/40ZR18", dia: 18, price: 312 },
    ],
    blurb: "夏季高性能胎标杆。低于约 4°C 不建议使用。", priceType: "实时商家价格", updated: DATA_DATE,
    merchants: [{ name: "Michelin 官网", url: "https://www.michelinman.com/", type: "品牌官网" }, ...shop("Michelin Pilot Sport 4S")],
  },
  {
    id: "michelin-psas4", category: "tire", brand: "Michelin", model: "Pilot Sport All Season 4",
    tireVariants: [
      { sku: "PSAS4-2454019", size: "245/40R19", dia: 19, price: 298 },
      { sku: "PSAS4-2553520", size: "255/35R20", dia: 20, price: 336 },
      { sku: "PSAS4-2454518", size: "245/45R18", dia: 18, price: 262 },
    ],
    blurb: "四季高性能胎，适合东北部日常通勤。", priceType: "实时商家价格", updated: DATA_DATE,
    merchants: [{ name: "Michelin 官网", url: "https://www.michelinman.com/", type: "品牌官网" }, ...shop("Michelin Pilot Sport All Season 4")],
  },
  {
    id: "conti-dws06", category: "tire", brand: "Continental", model: "ExtremeContact DWS06 Plus",
    tireVariants: [
      { sku: "DWS06-2454518", size: "245/45ZR18", dia: 18, price: 214 },
      { sku: "DWS06-2554019", size: "255/40ZR19", dia: 19, price: 246 },
      { sku: "DWS06-2553520", size: "255/35ZR20", dia: 20, price: 279 },
    ],
    blurb: "高性价比全天候胎，安静舒适。", priceType: "最近查询价格", updated: "2026-11-02",
    merchants: [{ name: "Continental 官网", url: "https://www.continentaltire.com/", type: "品牌官网" }, ...shop("Continental DWS06 Plus")],
  },
  {
    id: "toyo-r888r", category: "tire", brand: "Toyo", model: "Proxes R888R",
    tireVariants: [
      { sku: "R888R-2654018", size: "265/40ZR18", dia: 18, price: 268 },
      { sku: "R888R-2753519", size: "275/35ZR19", dia: 19, price: 322 },
    ],
    blurb: "DOT 认证半热熔赛道胎，日常舒适性与湿地表现较弱。", priceType: "社区自报", updated: "2026-09-21",
    merchants: [{ name: "Toyo 官网", url: "https://www.toyotires.com/", type: "品牌官网" }, ...shop("Toyo R888R")],
  },
  // ── Accessories
  { id: "acc-lug", category: "accessory", brand: "Gorilla", model: "锥座防盗轮毂螺丝套装", unitPrice: 90, unitLabel: "套", blurb: "部分售后轮毂需要锥座 (60°) 螺丝，与原厂球座不同。", priceType: "最近查询价格", updated: DATA_DATE, merchants: shop("Gorilla lug nuts kit") },
  { id: "acc-hubring", category: "accessory", brand: "通用", model: "中心孔导环 Hub-centric Rings", unitPrice: 25, unitLabel: "套", blurb: "轮毂中心孔大于车辆轮毂时，用于居中、减少抖动。", priceType: "估算区间", updated: DATA_DATE, merchants: shop("hub centric rings") },
  { id: "acc-tpms", category: "accessory", brand: "Schrader", model: "TPMS 胎压传感器", unitPrice: 55, unitLabel: "个", blurb: "更换轮毂时可转移原车传感器，或购买新传感器。", priceType: "最近查询价格", updated: DATA_DATE, merchants: shop("Schrader TPMS sensor") },
];

export const partById = (id: string) => PARTS.find((p) => p.id === id);
export const vehicleById = (id: string) => VEHICLES.find((v) => v.id === id);

export type CaseSource = "车主提交" | "商家提供" | "社区验证" | "平台审核";
export type Style = "OEM+" | "Track" | "Stance" | "Daily" | "Luxury" | "JDM";

export type Case = {
  id: string;
  title: string;
  vehicleId: string;
  year: number;
  trim: string;
  color: string;
  bodyHex: string;
  styles: Style[];
  media: "photo" | "video";
  cover: string;
  gallery: string[];
  owner: { name: string; handle: string; city: string };
  goal: string;
  story: string;
  existingMods: string[];
  wheel: { partId: string; sku: string; finish: string; rearSku?: string };
  tire?: { partId: string; sku: string; rearSku?: string };
  drop: number; // 0..1 visual ride height
  extra: string[];
  fitmentNote: string;
  measured: boolean;
  cost: { amount: number | null; type: "车主自报" | "商家报价" | "零售链接价格"; region: string; date: string };
  install: { shop?: string; hours?: number; note: string };
  source: CaseSource;
  sponsored?: boolean;
  likes: number;
  license: string;
};

const G = ["photo-1503376780353-7e6692767b70", "photo-1492144534655-ae79c964c9d7", "photo-1544636331-e26879cd4d9b", "photo-1552519507-da3b142c6e3d", "photo-1580273916550-e323be2ae537"];

const mk = (c: Omit<Case, "gallery" | "license"> & { gallery?: string[] }): Case => ({
  gallery: c.gallery ?? [c.cover, ...G.filter((g) => g !== c.cover).slice(0, 2)],
  license: "示意图片 · Unsplash License；真实案例需车主授权",
  ...c,
});

export const CASES: Case[] = [
  mk({ id: "c01", title: "Black Bronze 992", vehicleId: "porsche-911-992", year: 2022, trim: "Carrera S", color: "Jet Black", bodyHex: "#0d0d0f", styles: ["OEM+", "Daily"], media: "video", cover: "photo-1503376780353-7e6692767b70",
    owner: { name: "Marcus L.", handle: "@m.carrera", city: "Brooklyn, NY" }, goal: "保持原厂舒适，只把轮毂换成更有质感的颜色",
    story: "想要不夸张但一眼能看出改过的感觉。选了青铜色锻造轮毂，保持原厂尺寸，日常通勤没有任何蹭底问题。", existingMods: ["原厂 PASM", "隐形车衣"],
    wheel: { partId: "volk-te37-ultra", sku: "TE37U-2010-130-50", finish: "Bronze" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2753520" }, drop: 0.2,
    extra: ["锥座螺丝", "转移原车 TPMS"], fitmentNote: "原厂高度无摩擦；满舵无干涉。", measured: true,
    cost: { amount: 7900, type: "车主自报", region: "NY", date: "2026-08-10" }, install: { shop: "Atlantic Euro Works", hours: 2, note: "动平衡 + 四轮定位" }, source: "社区验证", likes: 2140 }),
  mk({ id: "c02", title: "Snow Silver Mesh", vehicleId: "porsche-911-992", year: 2021, trim: "Carrera", color: "GT Silver", bodyHex: "#bfc3c8", styles: ["OEM+", "Luxury"], media: "photo", cover: "photo-1614162692292-7ac56d7f7f1e",
    owner: { name: "Elena R.", handle: "@elena.992", city: "Stamford, CT" }, goal: "冬季可用，想要经典网辐",
    story: "BBS 网辐配全天候胎，冬季也能开。车主没有提供实际测量数据。", existingMods: [],
    wheel: { partId: "bbs-cir", sku: "CIR-2010-130-55", finish: "Platinum Silver" }, tire: { partId: "michelin-psas4", sku: "PSAS4-2553520" }, drop: 0,
    extra: [], fitmentNote: "未提供", measured: false,
    cost: { amount: null, type: "车主自报", region: "CT", date: "2026-02-03" }, install: { note: "车主未提供安装信息" }, source: "车主提交", likes: 640 }),
  mk({ id: "c03", title: "M4 Track Spec", vehicleId: "bmw-m4-g82", year: 2023, trim: "Competition", color: "Toronto Red", bodyHex: "#a3141b", styles: ["Track"], media: "video", cover: "photo-1617531653332-bd46c24f2068",
    owner: { name: "Jae K.", handle: "@jk.g82", city: "Queens, NY" }, goal: "每月两次赛道日，需要轻量与可换胎",
    story: "Apex EC-7 + R888R 作为赛道套装，街道胎套装保留原厂。注意 R888R 湿地抓地弱。", existingMods: ["刹车油 RBF660", "赛道刹车片"],
    wheel: { partId: "apex-ec7", sku: "EC7-1910-112-25", finish: "Anthracite" }, tire: { partId: "toyo-r888r", sku: "R888R-2753519" }, drop: 0.35,
    extra: ["赛道定位 -2.5° camber（需专业店）"], fitmentNote: "前轮满舵内衬轻微接触，已调整内衬卡扣。", measured: true,
    cost: { amount: 3650, type: "零售链接价格", region: "NY", date: "2026-10-20" }, install: { shop: "Queens Motorsport Lab", hours: 3, note: "含赛道定位" }, source: "平台审核", likes: 1890 }),
  mk({ id: "c04", title: "G82 Satin Bronze", vehicleId: "bmw-m4-g82", year: 2024, trim: "Competition xDrive · M Carbon", color: "Isle of Man Green", bodyHex: "#1f4a3c", styles: ["Stance", "Luxury"], media: "photo", cover: "photo-1555215695-3004980ad54e",
    owner: { name: "Ari P.", handle: "@ari.mgreen", city: "Jersey City, NJ" }, goal: "大轮毂、低姿态但能过减速带",
    story: "商家提供的展示车。配合降低弹簧，日常需注意坡道。", existingMods: ["降低弹簧 -20mm"],
    wheel: { partId: "vossen-hf5", sku: "HF5-2095-112-30", finish: "Satin Bronze" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2753520" }, drop: 0.8,
    extra: ["降低弹簧"], fitmentNote: "碳陶制动需 20\" 以上；商家声明已测量卡钳间隙。", measured: true,
    cost: { amount: 4980, type: "商家报价", region: "NJ", date: "2026-11-11" }, install: { shop: "Hudson Wheel Co.", hours: 4, note: "含弹簧安装" }, source: "商家提供", sponsored: true, likes: 980 }),
  mk({ id: "c05", title: "Dark Horse Daily", vehicleId: "ford-mustang-s650", year: 2024, trim: "GT Performance Pack", color: "Shadow Black", bodyHex: "#111214", styles: ["Daily", "Track"], media: "photo", cover: "photo-1494976388531-d1058494cdd8",
    owner: { name: "Tyler B.", handle: "@tb.s650", city: "Yonkers, NY" }, goal: "更轻的轮毂，预算 3000 美元内",
    story: "Enkei RPF1 18 寸，在 Brembo 卡钳上需确认间隙——车主表示通过，但平台未核验。", existingMods: ["排气回压阀"],
    wheel: { partId: "enkei-rpf1", sku: "RPF1-1810-114-45", finish: "Matte Black" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2654018" }, drop: 0.1,
    extra: ["中心孔导环 73.0→70.5"], fitmentNote: "车主称 Brembo 无干涉，平台尚未核验。", measured: false,
    cost: { amount: 2860, type: "车主自报", region: "NY", date: "2026-07-02" }, install: { note: "自己更换，店内动平衡" }, source: "车主提交", likes: 1320 }),
  mk({ id: "c06", title: "Classic Gunmetal", vehicleId: "ford-mustang-s650", year: 2025, trim: "GT", color: "Race Red", bodyHex: "#9b1d1f", styles: ["JDM", "Daily"], media: "video", cover: "photo-1584345604476-8ec5e12e42dd",
    owner: { name: "Dee W.", handle: "@dee.pony", city: "Newark, NJ" }, goal: "想要 JDM 风，日常不费胎",
    story: "Gram Lights 57CR 19 寸 + DWS06 全天候胎，舒适度接近原厂。", existingMods: [],
    wheel: { partId: "rays-57cr", sku: "57CR-1995-114-35", finish: "Super Dark Gunmetal" }, tire: { partId: "conti-dws06", sku: "DWS06-2554019" }, drop: 0.15,
    extra: ["中心孔导环", "锥座螺丝"], fitmentNote: "无干涉，未卷边。", measured: true,
    cost: { amount: 2780, type: "零售链接价格", region: "NJ", date: "2026-09-15" }, install: { shop: "Garden State Tire", hours: 1.5, note: "安装 + 动平衡" }, source: "社区验证", likes: 760 }),
  mk({ id: "c07", title: "Model 3 Stealth", vehicleId: "tesla-model3-highland", year: 2024, trim: "Long Range AWD", color: "Pearl White", bodyHex: "#e9eaec", styles: ["Daily", "OEM+"], media: "photo", cover: "photo-1560958089-b8a1929cea89",
    owner: { name: "Priya S.", handle: "@priya.m3", city: "Hoboken, NJ" }, goal: "提升外观，尽量不损失续航",
    story: "选择 19 寸流动成型轮毂 + 四季胎，续航损失约 3%（车主自测）。", existingMods: ["镀铬删除"],
    wheel: { partId: "bbs-cir", sku: "CIR-1985-114-40", finish: "Black w/ Polished Rim" }, tire: { partId: "michelin-psas4", sku: "PSAS4-2454019" }, drop: 0,
    extra: ["转移 TPMS 需重新学习"], fitmentNote: "无干涉。", measured: true,
    cost: { amount: 2680, type: "车主自报", region: "NJ", date: "2026-05-28" }, install: { shop: "EV Garage Hoboken", hours: 1.5, note: "TPMS 重新配对" }, source: "社区验证", likes: 2410 }),
  mk({ id: "c08", title: "Performance on 20s", vehicleId: "tesla-model3-highland", year: 2025, trim: "Performance", color: "Ultra Red", bodyHex: "#8f1218", styles: ["Stance", "Luxury"], media: "photo", cover: "photo-1621135802920-133df287f89c",
    owner: { name: "Ken T.", handle: "@ken.perf", city: "Manhattan, NY" }, goal: "Performance 版大卡钳需要 20 寸",
    story: "HRE FF04 20x9，偏距 35。车主未上传测量照片。", existingMods: ["降低弹簧"],
    wheel: { partId: "hre-ff04", sku: "FF04-2090-114-35", finish: "Tarmac" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2454020" }, drop: 0.6,
    extra: ["降低弹簧"], fitmentNote: "未提供测量信息。", measured: false,
    cost: { amount: 4100, type: "车主自报", region: "NY", date: "2026-10-05" }, install: { note: "未提供" }, source: "车主提交", likes: 540 }),
  mk({ id: "c09", title: "AMG GT Night Run", vehicleId: "amg-gt-c190", year: 2024, trim: "GT 63", color: "Obsidian Black", bodyHex: "#0b0c0e", styles: ["Luxury", "OEM+"], media: "video", cover: "photo-1618843479313-40f8afb4b4d8",
    owner: { name: "Sofia M.", handle: "@sofia.amg", city: "Greenwich, CT" }, goal: "低调高级感，保持舒适",
    story: "BBS 网辐 20 寸，前后同尺寸方便换位。", existingMods: [],
    wheel: { partId: "bbs-cir", sku: "CIR-2010-112-25", finish: "Nürburgring Edition" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2753520" }, drop: 0.25,
    extra: [], fitmentNote: "无干涉。", measured: true,
    cost: { amount: 6200, type: "商家报价", region: "CT", date: "2026-11-01" }, install: { shop: "Gold Coast Autohaus", hours: 2, note: "动平衡 + 定位" }, source: "平台审核", likes: 1730 }),
  mk({ id: "c10", title: "RS5 Anthracite", vehicleId: "audi-rs5-b9", year: 2022, trim: "Coupe", color: "Nardo Grey", bodyHex: "#7d8085", styles: ["Track", "OEM+"], media: "photo", cover: "photo-1606664515524-ed2f786a0bd6",
    owner: { name: "Noah G.", handle: "@noah.rs", city: "Long Island, NY" }, goal: "偶尔赛道，日常也要能开",
    story: "Apex EC-7 19x10 ET25，需加 2mm 隔片？车主未说明——此处为信息缺口。", existingMods: ["进气"],
    wheel: { partId: "apex-ec7", sku: "EC7-1910-112-25", finish: "Anthracite" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2553519" }, drop: 0.3,
    extra: [], fitmentNote: "车主未说明是否需要额外调整。", measured: false,
    cost: { amount: 3300, type: "零售链接价格", region: "NY", date: "2026-06-19" }, install: { note: "未提供" }, source: "车主提交", likes: 410 }),
  mk({ id: "c11", title: "Silver Lines 992", vehicleId: "porsche-911-992", year: 2023, trim: "Carrera GTS", color: "Chalk", bodyHex: "#d6d3cc", styles: ["Luxury", "Daily"], media: "photo", cover: "photo-1542362567-b07e54358753",
    owner: { name: "Ivy C.", handle: "@ivy.gts", city: "Westchester, NY" }, goal: "保持原厂比例，更显精致",
    story: "HRE FF04 多辐银色，前 20x9.5 后 20x11，配 PS4S。", existingMods: [],
    wheel: { partId: "hre-ff04", sku: "FF04-2095-130-52", finish: "Liquid Silver", rearSku: "FF04-2011-130-63" }, tire: { partId: "michelin-ps4s", sku: "PS4S-2454020" }, drop: 0.1,
    extra: ["锥座螺丝"], fitmentNote: "前后均无干涉，原厂高度。", measured: true,
    cost: { amount: 5600, type: "零售链接价格", region: "NY", date: "2026-11-20" }, install: { shop: "Atlantic Euro Works", hours: 2, note: "动平衡" }, source: "平台审核", likes: 1260 }),
  mk({ id: "c12", title: "Blue Hour M4", vehicleId: "bmw-m4-g82", year: 2022, trim: "Base", color: "Portimao Blue", bodyHex: "#1c4ea8", styles: ["Daily", "OEM+"], media: "photo", cover: "photo-1619767886558-efdc259cde1a",
    owner: { name: "Chris D.", handle: "@cd.m4", city: "Philadelphia, PA" }, goal: "预算有限，想换掉原厂大饼",
    story: "Enkei RPF1 18 寸是 Base 版最便宜的减重方式之一。", existingMods: [],
    wheel: { partId: "enkei-rpf1", sku: "RPF1-1895-112-35", finish: "Silver" }, tire: { partId: "conti-dws06", sku: "DWS06-2454518" }, drop: 0,
    extra: [], fitmentNote: "18 寸仅适用于非碳陶 Base 版。", measured: true,
    cost: { amount: 2350, type: "车主自报", region: "PA", date: "2026-04-12" }, install: { hours: 1, note: "店内安装" }, source: "社区验证", likes: 890 }),
];

export const STYLES: { id: Style; label: string; desc: string; img: string }[] = [
  { id: "OEM+", label: "OEM+", desc: "像原厂高配一样克制", img: "photo-1614162692292-7ac56d7f7f1e" },
  { id: "Track", label: "Track", desc: "轻量、抓地、可换胎", img: "photo-1617531653332-bd46c24f2068" },
  { id: "Stance", label: "Stance", desc: "低姿态、宽轮距", img: "photo-1621135802920-133df287f89c" },
  { id: "Daily", label: "Daily", desc: "通勤舒适优先", img: "photo-1560958089-b8a1929cea89" },
  { id: "Luxury", label: "Luxury", desc: "大尺寸、高质感", img: "photo-1618843479313-40f8afb4b4d8" },
  { id: "JDM", label: "JDM", desc: "日系赛道美学", img: "photo-1584345604476-8ec5e12e42dd" },
];

export type Shop = {
  id: string; name: string; services: string[]; dist: number; rating: number; reviews: number; ratingSource: string;
  open: string; openNow: boolean; phone: string; addr: string; x: number; y: number;
};

export const SHOPS: Shop[] = [
  { id: "s1", name: "Atlantic Euro Works", services: ["轮毂安装", "动平衡", "四轮定位", "德系专修"], dist: 1.2, rating: 4.8, reviews: 312, ratingSource: "Google（演示）", open: "Mon–Sat 8:00–18:00", openNow: true, phone: "+1 718-555-0142", addr: "Atlantic Ave, Brooklyn, NY", x: 46, y: 58 },
  { id: "s2", name: "Queens Motorsport Lab", services: ["赛道定位", "轮毂安装", "制动升级"], dist: 4.6, rating: 4.7, reviews: 188, ratingSource: "Yelp（演示）", open: "Tue–Sat 9:00–19:00", openNow: true, phone: "+1 718-555-0199", addr: "Long Island City, Queens, NY", x: 62, y: 34 },
  { id: "s3", name: "Hudson Wheel Co.", services: ["轮毂翻新", "轮胎", "悬挂"], dist: 3.1, rating: 4.5, reviews: 96, ratingSource: "Google（演示）", open: "Mon–Fri 8:30–17:30", openNow: false, phone: "+1 201-555-0110", addr: "Jersey City, NJ", x: 22, y: 46 },
  { id: "s4", name: "EV Garage Hoboken", services: ["EV 专修", "TPMS", "轮毂安装"], dist: 2.4, rating: 4.9, reviews: 141, ratingSource: "Google（演示）", open: "Mon–Sat 9:00–18:00", openNow: true, phone: "+1 201-555-0175", addr: "Hoboken, NJ", x: 28, y: 30 },
  { id: "s5", name: "Garden State Tire", services: ["轮胎", "动平衡", "四轮定位"], dist: 7.8, rating: 4.3, reviews: 402, ratingSource: "Yelp（演示）", open: "Daily 7:30–20:00", openNow: true, phone: "+1 973-555-0133", addr: "Newark, NJ", x: 10, y: 70 },
];

export const GLOSSARY: Record<string, { term: string; short: string; long: string; ask: string }> = {
  diameter: { term: "轮毂直径 Diameter", short: "轮毂的尺寸，单位英寸，如 19\"。", long: "更大直径视觉更饱满，但轮胎侧壁变薄、舒适性下降、重量上升。有些高性能制动系统要求最小直径（例如碳陶需要 20\"）。", ask: "我的制动卡钳是否能放进这个直径的轮毂？" },
  width: { term: "轮毂宽度 Width", short: "轮毂安装轮胎的宽度，如 9.5J。", long: "宽度决定可搭配的轮胎宽度范围。过宽可能与悬挂或翼子板发生干涉。", ask: "这个宽度推荐什么尺寸的轮胎？" },
  offset: { term: "偏距 Offset (ET)", short: "轮毂安装面到中心线的距离，单位 mm。", long: "ET 越小，轮毂越向外突出；ET 越大越往里缩。偏距决定轮毂是否会碰到翼子板或悬挂。同车型不同年款/Trim 推荐范围可能不同。", ask: "在原厂高度下，这个 ET 是否需要卷边或调整外倾角？" },
  bolt: { term: "孔距 PCD / Bolt Pattern", short: "螺丝孔数量与分布圆直径，如 5x112。", long: "孔距必须与车辆完全一致。不建议依赖转换垫片——涉及安全，需要专业人员确认。", ask: "这款轮毂孔距是否与我的车完全一致？" },
  centerbore: { term: "中心孔 Center Bore", short: "轮毂中央的孔径，单位 mm。", long: "若轮毂中心孔大于车辆轮毂，需要导环 (hub-centric ring) 居中，否则高速可能抖动。若更小则无法安装。", ask: "需要什么尺寸的中心孔导环？" },
  tiresize: { term: "轮胎尺寸 Tire Size", short: "例如 255/35R19：宽 255mm、扁平比 35%、19 寸。", long: "扁平比越小侧壁越薄、转向更直接但更颠。换尺寸时总直径变化建议保持在 ±3% 内，否则可能影响车速表与 ABS。", ask: "新尺寸与原厂的总直径差多少？" },
  stagger: { term: "前后不同尺寸 Staggered", short: "前后轮使用不同宽度/直径。", long: "后轮更宽能增加抓地与视觉张力，但前后无法换位，轮胎寿命可能缩短。", ask: "我的车原厂是前后不同尺寸吗？" },
};
