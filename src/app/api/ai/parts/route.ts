import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { cached, serverSupabase } from "@/lib/cache";
import { enrichImages, grounded, searchJSON, vehicleLabel } from "@/lib/ai";
import { CATEGORY_QUERY, SYS_PARTS } from "@/lib/ai-prompts";

export const maxDuration = 60;
type Product = { brand: string; name: string; subcategory: string; price_usd: number | null; price_text: string | null; retailer: string; url: string; fitment: string; fitment_note: string; specs: Record<string, string>; highlight: string; image?: string | null };

export async function POST(req: Request) {
  { const g = await guard(req, "ai/parts", 60); if (g) return g; }
  const { car, category, refresh } = await req.json();
  if (!car?.make || !category) return NextResponse.json({ error: "car and category required" }, { status: 400 });
  const label = vehicleLabel(car);
  const key = `parts|${label}|${category}`.toLowerCase();
  const run = async () => {
    const r = await searchJSON<Product[]>({ system: SYS_PARTS, prompt: `Vehicle: ${label}. Find ${CATEGORY_QUERY[category] ?? category} for this exact vehicle. Mix price points (budget, mid, premium).`, maxUses: 5 });
    if (!r.ok) throw r;
    const items = await enrichImages(grounded(Array.isArray(r.data) ? r.data : [], r.sources), 8);
    // every product found live becomes part of the parts database
    const db = serverSupabase();
    if (db && items.length) {
      const slug = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
      await db.from("parts").upsert(
        items.map((p) => ({
          id: `web-${slug(`${p.brand}-${p.name}`)}-${slug(`${car.make}-${car.model}`)}`,
          category, brand: p.brand || "Unknown", name: p.name, line: p.subcategory ?? null,
          price_from: p.price_usd, price_to: p.price_usd, price_note: p.price_text ?? (p.price_usd ? `at ${p.retailer}` : "see retailer"),
          url: p.url, image: p.image ?? null, specs: { ...(p.specs ?? {}), highlight: p.highlight, retailer: p.retailer },
          fitment: { claim: p.fitment, note: p.fitment_note, vehicle: label }, vehicle: label, source: "web",
        })),
        { onConflict: "id" },
      );
    }
    return { payload: items, sources: r.sources, model: r.model };
  };
  try {
    const out = refresh ? { ...(await run()), cached: false } : await cached(key, "parts", label, run);
    return NextResponse.json({ items: out?.payload ?? [], sources: out?.sources ?? [], cached: out?.cached ?? false });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ items: [], error: err.error ?? String(e), needsKey: err.needsKey }, { status: err.needsKey ? 200 : 502 });
  }
}
