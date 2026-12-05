import { adminOnly } from "@/lib/guard";
import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { matchSpec } from "@/lib/vehicles";
import { checkRow } from "@/lib/modelCheck";

export const maxDuration = 60;
// POST { offset, limit } → looks at each library model's picture against the model year it is filed under.
// Wrong generation → re-filed under the years actually shown. Police / race / toy / low quality → retired.
export async function POST(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const { offset = 0, limit = 4 } = await req.json().catch(() => ({}));
  const db = serverSupabase();
  if (!db || !process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const { data } = await db.from("car_models").select("id,make,model,title,source_uid,year_from,year_to,faces,status").eq("status", "ready").order("created_at").range(offset, offset + limit - 1);
  const out: string[] = [];
  await Promise.all((data ?? []).map(async (row) => {
    const year = row.year_from ?? row.year_to;
    if (!year) return;
    const v = await checkRow(row, row.make, row.model, year, matchSpec(row.make, row.model, year)?.gen);
    if (!v) { out.push(`${row.make} ${row.model} ${year}: unchecked`); return; }
    if (v.match) { out.push(`${row.make} ${row.model} ${year}: ok q${v.quality}`); return; }
    if ((v.quality ?? 3) <= 2 || /police|race|rally|toy|low.?poly|broken|drift/i.test(v.why ?? "")) {
      await db.from("car_models").update({ status: "rejected" }).eq("id", row.id);
      out.push(`${row.make} ${row.model} ${year}: RETIRED q${v.quality} ${v.why}`);
    } else if (v.years && v.years[0] > 1950) {
      await db.from("car_models").update({ year_from: v.years[0], year_to: v.years[1] }).eq("id", row.id);
      out.push(`${row.make} ${row.model} ${year}: REFILED ${v.years[0]}-${v.years[1]} ${v.why}`);
    } else out.push(`${row.make} ${row.model} ${year}: mismatch ${v.why}`);
  }));
  return NextResponse.json({ n: data?.length ?? 0, out });
}
