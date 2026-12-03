import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { enrichImages, grounded, searchJSON, vehicleLabel, youtubeId } from "@/lib/ai";
import { CATEGORY_QUERY, SYS_CASES } from "@/lib/ai-prompts";

export const maxDuration = 60;
type Case = { title: string; url: string; site: string; kind: string; summary: string; parts: string[]; cost_text: string | null; image?: string | null; video_id?: string | null };

export async function POST(req: Request) {
  const { car, category } = await req.json();
  if (!car?.make) return NextResponse.json({ error: "car required" }, { status: 400 });
  const label = `${car.make} ${car.model}${car.gen ? ` ${car.gen}` : ""}`;
  const cat = category && category !== "all" ? category : "";
  const key = `cases|${label}|${cat}`.toLowerCase();
  try {
    const out = await cached(key, "cases", vehicleLabel(car), async () => {
      const r = await searchJSON<Case[]>({ system: SYS_CASES, prompt: `Vehicle: ${car.year} ${label} (similar model years are fine). Find real modified examples${cat ? ` focused on ${CATEGORY_QUERY[cat] ?? cat}` : " (wheels, aero, exhaust, wraps, stance)"}.`, maxUses: 5 });
      if (!r.ok) throw r;
      const items = grounded(Array.isArray(r.data) ? r.data : [], r.sources).map((c) => ({ ...c, video_id: youtubeId(c.url) }));
      return { payload: await enrichImages(items, 8), sources: r.sources, model: r.model };
    });
    return NextResponse.json({ items: out?.payload ?? [], cached: out?.cached ?? false });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ items: [], error: err.error ?? String(e), needsKey: err.needsKey }, { status: err.needsKey ? 200 : 502 });
  }
}
