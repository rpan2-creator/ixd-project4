import { adminOnly } from "@/lib/guard";
import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { pageImages, searchJSON } from "@/lib/ai";

export const maxDuration = 120;
type Sheet = {
  name: string;
  summary: string;
  specs: { k: string; v: string }[];
  performance: { k: string; v: string }[];
  install: { hours: string; difficulty: string; needs: string[]; notes: string };
  fitment: { claim: string; note: string };
  price: { usd: number | null; text: string; retailer: string };
  url: string;
};
const strip = <T,>(v: T): T => {
  if (typeof v === "string") return v.replace(/<\/?cite[^>]*>/g, "").replace(/\s+/g, " ").trim() as T;
  if (Array.isArray(v)) return v.map(strip) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strip(x)])) as T;
  return v;
};

// POST { brand, category } → researches every product of that brand + category in the parts table in one pass
// and stores a spec sheet (sizes, materials, weight, gains, install, price, source) on each row.
export async function POST(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const { brand, category } = await req.json();
  const db = serverSupabase();
  if (!db || !brand || !category) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { data: rows } = await db.from("parts").select("id,name,url,specs,vehicle").eq("brand", brand).eq("category", category).limit(20);
  const todo = (rows ?? []).filter((r) => !(r.specs as { sheet?: unknown } | null)?.sheet);
  if (!todo.length) return NextResponse.json({ done: 0, skipped: rows?.length ?? 0 });
  const list = todo.map((r) => `- ${r.name}${r.vehicle ? ` (for ${r.vehicle})` : ""}`).join("\n");
  const r = await searchJSON<Sheet[]>({
    system: `You research aftermarket car parts from one brand and return factual spec sheets. Use web search: the brand's own product pages first, then major retailers (Tire Rack, ECS Tuning, Turner, FCP Euro, Summit, Evasive, Vivid Racing, Fitment Industries, CARiD). Report only what pages state — never invent numbers; write "not published" when a figure is missing. Return a JSON array, one object per product, in the order given:
[{"name":"exact product name as given","summary":"1–2 sentences: what it is, what it changes","specs":[{"k":"Material","v":"…"}, …up to 7: sizes / diameters / widths / offsets / lengths / dimensions, weight, construction, finish, what's included],"performance":[{"k":"…","v":"…"} …up to 4: claimed hp/tq gain, dB, weight saved, drop range, spring rate, piston count / rotor size, VLT, treadwear — whatever applies],"install":{"hours":"typical shop time","difficulty":"DIY easy|DIY moderate|Shop recommended|Specialist only","needs":["tune","alignment","coding","cutting", …only what applies],"notes":"1 sentence"},"fitment":{"claim":"wide range|model-specific|universal","note":"which platforms it is offered for"},"price":{"usd":number|null,"text":"typical price as shown","retailer":"where"},"url":"product page used"}]`,
    prompt: `Brand: ${brand}. Category: ${category}. Products:\n${list}`,
    maxUses: 6,
  });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 502 });
  const sheets = strip(Array.isArray(r.data) ? r.data : []);
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
  let done = 0;
  for (const [i, row] of todo.entries()) {
    const sh = sheets.find((x) => x?.name && (norm(x.name).includes(norm(row.name).slice(0, 14)) || norm(row.name).includes(norm(x.name).slice(0, 14)))) ?? sheets[i];
    if (!sh?.summary) continue;
    const imgs = sh.url ? await pageImages(sh.url, 3, 4000).catch(() => []) : [];
    const upd: Record<string, unknown> = { specs: { sheet: { ...sh, image: imgs[0] ?? null, images: imgs } } };
    if (sh.url && /^https?:/.test(sh.url)) upd.url = sh.url;
    if (imgs[0]) upd.image = imgs[0];
    if (sh.price?.usd && sh.price.usd > 0) { upd.price_from = sh.price.usd; upd.price_note = `${sh.price.text || "listed"} · ${sh.price.retailer || brand}`; }
    await db.from("parts").update(upd).eq("id", row.id);
    done++;
  }
  return NextResponse.json({ done, of: todo.length });
}
