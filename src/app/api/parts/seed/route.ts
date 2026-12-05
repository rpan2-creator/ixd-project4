import { adminOnly } from "@/lib/guard";
import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import seed from "@/lib/parts-seed.json";

// POST /api/parts/seed → loads the bundled brand line-up into the parts table (idempotent; never overwrites).
export async function POST(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const db = serverSupabase();
  if (!db) return NextResponse.json({ error: "no db" }, { status: 500 });
  const rows = (seed as [string, string, string, string, string, number, number, string, string | null][]).map(([id, category, brand, name, line, price_from, price_to, url, vehicle]) => ({
    id, category, brand, name, line, price_from, price_to, url, vehicle,
    price_note: category === "wheels" ? "est. per wheel" : category === "tires" ? "est. per tyre" : "est. street price",
    specs: {}, fitment: {}, render: {}, source: "catalog",
  }));
  let n = 0;
  const errors: string[] = [];
  for (let i = 0; i < rows.length; i += 100) {
    const { error, count } = await db.from("parts").upsert(rows.slice(i, i + 100), { onConflict: "id", ignoreDuplicates: true, count: "exact" });
    if (error) errors.push(error.message);
    else n += count ?? 0;
  }
  return NextResponse.json({ inserted: n, total: rows.length, errors });
}
