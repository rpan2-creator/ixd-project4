import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { adminOnly } from "@/lib/guard";

export const maxDuration = 120;
import { GAME_RE as GAME, glbNames } from "@/lib/license";

async function names(url: string): Promise<string> {
  const r = await fetch(url, { headers: { Range: "bytes=0-2500000" } });
  return glbNames(new Uint8Array(await r.arrayBuffer()));
}

// POST { offset, limit } (admin)
export async function POST(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const { offset = 0, limit = 20 } = await req.json().catch(() => ({}));
  const db = serverSupabase();
  if (!db) return NextResponse.json({ error: "no db" }, { status: 500 });
  const { data } = await db.from("car_models").select("id,make,model,title,glb_url").eq("status", "ready").order("created_at").range(offset, offset + limit - 1);
  const flagged: string[] = [];
  await Promise.all((data ?? []).map(async (r) => {
    try {
      const n = await names(r.glb_url);
      const m = n.match(GAME);
      if (m) { flagged.push(`${r.make} ${r.model}: ${m[0]}`); await db.from("car_models").update({ license_risk: `game-extracted (${m[0]})` }).eq("id", r.id); }
    } catch { /* unreadable header — leave as is */ }
  }));
  return NextResponse.json({ n: data?.length ?? 0, flagged });
}
