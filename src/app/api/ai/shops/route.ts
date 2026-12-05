import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { grounded, searchJSON } from "@/lib/ai";
import { SYS_SHOPS } from "@/lib/ai-prompts";

export const maxDuration = 60;
type S = { name: string; url: string; address: string | null; phone: string | null; services: string[]; rating_text: string | null; note: string };

export async function POST(req: Request) {
  { const g = await guard(req, "ai/shops", 40); if (g) return g; }
  const { location = "Brooklyn, NY", services = [], car } = await req.json();
  const svc = (services as string[]).join(", ") || "wheels, exhaust, wraps, aero install";
  const key = `shops|${location}|${svc}`.toLowerCase();
  const [city, region] = String(location).split(",").map((s) => s.trim());
  try {
    const out = await cached(key, "shops", null, async () => {
      const r = await searchJSON<S[]>({ system: SYS_SHOPS, prompt: `Location: ${location}. Services needed: ${svc}.${car ? ` Car: ${car.year} ${car.make} ${car.model}.` : ""} Find well-reviewed independent shops and body shops nearby.`, maxUses: 4, city, region });
      if (!r.ok) throw r;
      return { payload: grounded(Array.isArray(r.data) ? r.data : [], r.sources), sources: r.sources, model: r.model };
    });
    return NextResponse.json({ items: out?.payload ?? [] });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ items: [], error: err.error ?? String(e), needsKey: err.needsKey }, { status: err.needsKey ? 200 : 502 });
  }
}
