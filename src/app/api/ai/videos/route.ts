import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { searchJSON, vehicleLabel, youtubeId } from "@/lib/ai";
import { SYS_VIDEOS } from "@/lib/ai-prompts";

export const maxDuration = 60;
type V = { title: string; url: string; about: string };

export async function POST(req: Request) {
  { const g = await guard(req, "ai/videos", 60); if (g) return g; }
  const { car, topic } = await req.json();
  if (!car?.make) return NextResponse.json({ error: "car required" }, { status: 400 });
  const t = topic || "exhaust sound clip";
  const key = `videos|${car.make} ${car.model}|${t}`.toLowerCase();
  try {
    const out = await cached(key, "videos", vehicleLabel(car), async () => {
      const r = await searchJSON<V[]>({ system: SYS_VIDEOS, prompt: `Vehicle: ${car.year} ${car.make} ${car.model}. Topic: ${t}. Search YouTube.`, maxUses: 3 });
      if (!r.ok) throw r;
      // only ids that came from actual search results
      const fromSources = new Map(r.sources.map((s) => [youtubeId(s.url), s.title] as const).filter(([id]) => !!id));
      const items = (Array.isArray(r.data) ? r.data : []).map((v) => ({ ...v, id: youtubeId(v.url) })).filter((v) => v.id && fromSources.has(v.id));
      for (const [id, title] of fromSources) if (id && !items.some((x) => x.id === id)) items.push({ id, title, url: `https://www.youtube.com/watch?v=${id}`, about: "" });
      return { payload: items.slice(0, 6), sources: r.sources, model: r.model };
    });
    return NextResponse.json({ items: out?.payload ?? [] });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ items: [], error: err.error ?? String(e), needsKey: err.needsKey }, { status: err.needsKey ? 200 : 502 });
  }
}
