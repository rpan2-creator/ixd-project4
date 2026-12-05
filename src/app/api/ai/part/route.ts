import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { cached, serverSupabase } from "@/lib/cache";
import { pageImages, searchJSON } from "@/lib/ai";

export const maxDuration = 60;
export type PartSheet = {
  summary: string;
  specs: { k: string; v: string }[]; // material, sizes / dimensions, weight, finish, part numbers …
  performance: { k: string; v: string }[]; // hp / tq gains, dB, weight saved, spring rates, piston count …
  install: { hours: string; difficulty: "DIY easy" | "DIY moderate" | "Shop recommended" | "Specialist only"; needs: string[]; notes: string };
  fitment: { claim: "confirmed" | "likely" | "not listed" | "does not fit"; note: string };
  price: { usd: number | null; text: string; retailer: string };
  url: string;
  image?: string | null;
  images?: string[];
};
const SYS = `You research ONE aftermarket car part for a specific car and return a factual spec sheet. Use web search; prefer the manufacturer's own product page, then major retailers (ECS Tuning, Turner, FCP Euro, Tire Rack, Fitment Industries, Summit, Evasive, Vivid Racing) and owner-forum install threads. Only report what the pages say — never invent numbers; use "not published" when a figure isn't given.
Return JSON only:
{"summary":"2 sentences: what it is and what it changes on this car","specs":[{"k":"Material","v":"…"}, …up to 8: sizes / dimensions / offsets / diameters, weight, finish, construction, part number, what's in the box],"performance":[{"k":"…","v":"…"} …up to 5: claimed hp / tq gains, sound level, weight saved, drop range, spring rates, piston count / rotor size, VLT — whatever applies to this kind of part],"install":{"hours":"e.g. 2–3 h","difficulty":"DIY easy|DIY moderate|Shop recommended|Specialist only","needs":["tune / alignment / coding / cutting / …"],"notes":"1 sentence"},"fitment":{"claim":"confirmed|likely|not listed|does not fit","note":"what the maker lists for this car / generation"},"price":{"usd":number|null,"text":"price as shown","retailer":"where"},"url":"the product page you relied on"}`;

// POST { id?, brand, name, category, car } → live spec sheet (cached 30 days per part + car)
export async function POST(req: Request) {
  { const g = await guard(req, "ai/part", 80); if (g) return g; }
  const { id, brand, name, category, car } = await req.json();
  if (!brand || !name) return NextResponse.json({ error: "brand and name required" }, { status: 400 });
  const label = car?.make ? `${car.year} ${car.make} ${car.model}${car.trim ? ` ${car.trim}` : ""}` : "";
  const key = `part3|${brand}|${name}|${label}`.toLowerCase();
  try {
    const hit = await cached<PartSheet>(key, "part", label || null, async () => {
      const r = await searchJSON<PartSheet>({ system: SYS, prompt: `Part: ${brand} ${name} (${category}).${label ? ` Car: ${label}.` : " No specific car — give the general specs."}`, maxUses: 4 });
      if (!r.ok) throw r;
      const sheet = clean(r.data) as PartSheet;
      if (!sheet || !sheet.summary) return null;
      if (sheet.url) { const imgs = await pageImages(sheet.url, 4).catch(() => []); sheet.images = imgs; sheet.image = imgs[0] ?? null; }
      const db = serverSupabase();
      if (db && id) await db.from("parts").update({ specs: { sheet, for: label }, ...(sheet.image ? { image: sheet.image } : {}) }).eq("id", id);
      return { payload: sheet, sources: r.sources };
    });
    if (!hit) return NextResponse.json({ error: "No published specs found for this part." }, { status: 404 });
    return NextResponse.json({ sheet: clean(hit.payload), sources: hit.sources ?? [], cached: hit.cached });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ error: err.error ?? "Search failed", needsKey: err.needsKey }, { status: 502 });
  }
}

// the search model wraps quoted facts in <cite> tags — keep the text, drop the markup
function clean<T>(v: T): T {
  if (typeof v === "string") return v.replace(/<\/?cite[^>]*>/g, "").replace(/\s+/g, " ").trim() as T;
  if (Array.isArray(v)) return v.map(clean) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) as T;
  return v;
}
