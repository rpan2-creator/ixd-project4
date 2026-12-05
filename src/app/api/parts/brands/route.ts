import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
export const revalidate = 600;
export async function GET() {
  const db = serverSupabase();
  if (!db) return NextResponse.json({ brands: null });
  const { data } = await db.from("parts").select("brand").limit(5000);
  return NextResponse.json({ brands: new Set((data ?? []).map((r) => r.brand)).size });
}
