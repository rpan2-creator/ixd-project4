import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";

// Saved plans in Supabase (optional). Without Supabase env vars, plans stay in the browser only.
export async function POST(req: Request) {
  const db = serverSupabase();
  if (!db) return NextResponse.json({ stored: "local" });
  const { deviceId, plan } = await req.json();
  if (!deviceId || !plan?.id) return NextResponse.json({ error: "deviceId and plan required" }, { status: 400 });
  const id = /^[0-9a-f-]{36}$/.test(plan.id) ? plan.id : undefined;
  const { error } = await db.from("plans").upsert({ ...(id ? { id } : {}), device_id: deviceId, name: plan.name, car: plan.car ?? null, goals: plan.goals ?? null, config: plan.config, items: plan.items ?? [], status: plan.status ?? "Idea", share_slug: plan.id, updated_at: new Date().toISOString() }, { onConflict: "share_slug" });
  return NextResponse.json({ stored: error ? "error" : "supabase", error: error?.message });
}

export async function GET(req: Request) {
  const db = serverSupabase();
  const u = new URL(req.url);
  if (!db) return NextResponse.json({ plans: [], stored: "local" });
  const device = u.searchParams.get("device");
  const slug = u.searchParams.get("slug");
  const q = db.from("plans").select("*").order("updated_at", { ascending: false }).limit(50);
  const { data, error } = slug ? await q.eq("share_slug", slug) : await q.eq("device_id", device ?? "");
  return NextResponse.json({ plans: data ?? [], error: error?.message });
}
