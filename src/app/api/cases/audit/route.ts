import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { adminOnly } from "@/lib/guard";
import { checkCaseImages } from "@/lib/caseCheck";

export const maxDuration = 120;
// POST { offset, limit } (admin) → re-checks stored build photos; covers that aren't the car are removed.
export async function POST(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const { offset = 0, limit = 16 } = await req.json().catch(() => ({}));
  const db = serverSupabase();
  if (!db) return NextResponse.json({ error: "no db" }, { status: 500 });
  const { data } = await db.from("cases").select("id,make,model,year,title,image,images").not("image", "is", null).order("created_at").range(offset, offset + limit - 1);
  const rows = data ?? [];
  const groups = new Map<string, typeof rows>();
  for (const r of rows) { const k = `${r.make} ${r.model}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
  let kept = 0, removed = 0;
  for (const [target, list] of groups) {
    const covers = await checkCaseImages(list, `${target}${list[0].year ? ` (${list[0].year}-era)` : ""}`);
    for (const [i, r] of list.entries()) {
      if (covers[i] === r.image) { kept++; continue; }
      await db.from("cases").update({ image: covers[i], images: covers[i] ? [covers[i], ...((r.images as string[] | null) ?? []).filter((u) => u !== covers[i])] : [] }).eq("id", r.id);
      covers[i] ? kept++ : removed++;
    }
  }
  return NextResponse.json({ n: rows.length, kept, removed });
}
