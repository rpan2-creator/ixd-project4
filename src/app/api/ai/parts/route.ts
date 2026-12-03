import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { enrichImages, grounded, searchJSON, vehicleLabel } from "@/lib/ai";
import { CATEGORY_QUERY, SYS_PARTS } from "@/lib/ai-prompts";

export const maxDuration = 60;
type Product = { brand: string; name: string; subcategory: string; price_usd: number | null; price_text: string | null; retailer: string; url: string; fitment: string; fitment_note: string; specs: Record<string, string>; highlight: string; image?: string | null };

export async function POST(req: Request) {
  const { car, category, refresh } = await req.json();
  if (!car?.make || !category) return NextResponse.json({ error: "car and category required" }, { status: 400 });
  const label = vehicleLabel(car);
  const key = `parts|${label}|${category}`.toLowerCase();
  const run = async () => {
    const r = await searchJSON<Product[]>({ system: SYS_PARTS, prompt: `Vehicle: ${label}. Find ${CATEGORY_QUERY[category] ?? category} for this exact vehicle. Mix price points (budget, mid, premium).`, maxUses: 5 });
    if (!r.ok) throw r;
    const items = await enrichImages(grounded(Array.isArray(r.data) ? r.data : [], r.sources), 8);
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
