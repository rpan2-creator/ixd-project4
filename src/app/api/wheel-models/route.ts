import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";

export const revalidate = 300;

// GET /api/wheel-models → { [wheel_id]: { glb_url, analysis, title, author, license } }
export async function GET() {
  const db = serverSupabase();
  if (!db) return NextResponse.json({ models: {} });
  const { data } = await db.from("wheel_models").select("id,wheel_id,glb_url,analysis,title,author,author_url,license,license_url").not("glb_url", "is", null);
  const models = Object.fromEntries((data ?? []).map((m) => [m.wheel_id, m]));
  return NextResponse.json({ models });
}
