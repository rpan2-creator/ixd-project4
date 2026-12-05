// 3D model library: every car gets its own model, imported once from Sketchfab
// (CC-BY / CC0 / Free Standard, downloadable) into Supabase Storage.

export type CarModelRow = {
  id: string;
  make: string;
  model: string;
  gen: string | null;
  year_from: number | null;
  year_to: number | null;
  title: string;
  source: string;
  source_uid: string | null;
  author: string | null;
  author_url: string | null;
  license: string | null;
  license_url: string | null;
  glb_url: string | null;
  size_mb: number | null;
  faces: number | null;
  is_modded: boolean;
  analysis: ModelAnalysis;
  status: string;
};

/** Manual / auto calibration saved with the model. */
export type ModelAnalysis = {
  flip?: boolean; // auto front/rear detection is wrong for this file
  rotY?: number; // extra yaw (radians) after auto-orientation, e.g. Math.PI to flip front/rear
  upFix?: "x" | "-x" | "z" | "-z" | null; // for models exported Z-up
  paint?: string[]; // material names that are body paint
  paintMesh?: string[]; // mesh-name substrings that are body paint (for files whose optimizer merged paint with other black parts)
  glass?: string[];
  wheelNodes?: string[];
  noSwap?: boolean; // wheels are baked into the body mesh
  checked?: boolean;
};

export type SketchfabHit = {
  uid: string;
  name: string;
  license: { slug?: string; label: string; uid?: string } | null;
  user: { displayName: string; username: string; profileUrl: string };
  faceCount: number;
  archives?: { glb?: { size: number } };
  thumbnails?: { images: { url: string; width: number }[] };
  viewerUrl: string;
};

// Licenses that allow use in a commercial product (with attribution where required).
export const OK_LICENSES: Record<string, number> = { cc0: 3, by: 3, st: 2, "by-sa": 1 };
const LICENSE_URL: Record<string, string> = {
  cc0: "https://creativecommons.org/publicdomain/zero/1.0/",
  by: "https://creativecommons.org/licenses/by/4.0/",
  "by-sa": "https://creativecommons.org/licenses/by-sa/4.0/",
  st: "https://sketchfab.com/licenses",
};
/** Sketchfab search results carry only a label; detail responses may carry a slug. */
export function licenseSlug(l?: { slug?: string; label?: string } | null): string | null {
  if (!l) return null;
  const t = (l.label ?? l.slug ?? "").toLowerCase();
  if (l.slug && !l.label) return { standard: "st", "free-standard": "st" }[l.slug] ?? l.slug;
  if (/noncommercial|non-commercial|noderiv|editorial/.test(t)) return "nc";
  if (/cc0|public domain/.test(t)) return "cc0";
  if (/sharealike/.test(t)) return "by-sa";
  if (/attribution/.test(t)) return "by";
  if (/free standard|standard/.test(t)) return "st";
  return null;
}
export const licenseUrl = (slug?: string | null) => (slug ? LICENSE_URL[slug] ?? "https://sketchfab.com/licenses" : null);

const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const BAD = /\b(kit|gt3|gt4|gte|dtm|race|racing|rally|drift|wide ?body|liberty|custom|low ?poly|lowpoly|wheels?|rims?|interior|engine|wreck|damaged|crash|police|taxi|toy|lego|cartoon|chibi|stylized|minecraft|roblox|concept|livery|nascar|pickup bed|seat|steering|tuned|modified|stance|rocket bunny|pandem|liberty walk|ready ?to ?print|3d ?print)\b/i;
export const MOD_WORDS = /\b(kit|adro|vorsteiner|verus|rocket bunny|pandem|liberty walk|widebody|wide body|tuned|modified|stance|custom|aero)\b/i;

export function rankModels(hits: SketchfabHit[], car: { make: string; model: string; year?: number; gen?: string }, opts: { modded?: boolean } = {}) {
  const gen = car.gen?.split(/[\s/]+/).filter((g) => /^[a-z]{1,3}\d{1,3}[a-z]?$/i.test(g)).map((g) => g.toLowerCase()) ?? [];
  const want = compact(car.model);
  const make = compact(car.make);
  return hits
    .filter((h) => OK_LICENSES[licenseSlug(h.license) ?? ""] !== undefined)
    .filter((h) => (h.archives?.glb?.size ?? 0) > 0 && (h.archives?.glb?.size ?? 0) < 48e6)
    .filter((h) => compact(h.name).includes(want) || compact(h.name).includes(want.replace(/^(\D+)(\d+)$/, "$1 $2").replace(/ /g, "")))
    .map((h) => {
      let s = 0;
      const n = h.name;
      if (compact(n).includes(make)) s += 3;
      s += OK_LICENSES[licenseSlug(h.license)!] * 2;
      const y = n.match(/\b(19[5-9]\d|20[0-3]\d)\b/);
      if (y && car.year) s -= Math.min(6, Math.abs(+y[1] - car.year) / 2);
      if (!opts.modded && BAD.test(n)) s -= 8;
      if (gen.length) {
        const codes = (n.match(/\b[A-Z]{1,2}\d{2,3}[A-Z]?\b/gi) ?? []).map((x) => x.toLowerCase()).filter((x) => !/^(m\d|rs\d|s\d|a\d|gt\d|gr\d|z\d)$/.test(x));
        if (codes.some((c) => gen.includes(c))) s += 4;
        else if (codes.length) s -= 5;
      }
      if (opts.modded && MOD_WORDS.test(n)) s += 6;
      const f = h.faceCount;
      s += f > 120_000 && f < 1_200_000 ? 3 : f > 60_000 ? 1 : -4;
      const mb = (h.archives?.glb?.size ?? 0) / 1e6;
      s += mb < 30 ? 1.5 : 0;
      return { hit: h, score: s };
    })
    .sort((a, b) => b.score - a.score);
}

export const thumb = (h: SketchfabHit, w = 640) => {
  const imgs = h.thumbnails?.images ?? [];
  return [...imgs].sort((a, b) => Math.abs(a.width - w) - Math.abs(b.width - w))[0]?.url;
};

export let lastSearchError: string | null = null;
export async function searchSketchfabModels(q: string, count = 24): Promise<SketchfabHit[]> {
  const r = await fetch(`https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=${count}&q=${encodeURIComponent(q)}`, { cache: "no-store" });
  if (!r.ok) {
    lastSearchError = `Sketchfab search ${r.status}: ${(await r.text()).slice(0, 160)}`;
    return [];
  }
  const j = await r.json();
  lastSearchError = null;
  return j.results ?? [];
}
