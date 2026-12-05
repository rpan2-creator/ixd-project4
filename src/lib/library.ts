import { serverSupabase } from "@/lib/cache";

/** Something a visitor wanted that the library doesn't have yet — logged so the team can add it.
 *  Never calls any paid API. */
export async function requestResource(kind: string, key: string) {
  const db = serverSupabase();
  if (!db || !key) return;
  try {
    const { data } = await db.from("library_requests").select("n").eq("kind", kind).eq("key", key).maybeSingle();
    await db.from("library_requests").upsert({ kind, key, n: (data?.n ?? 0) + 1, last_at: new Date().toISOString() }, { onConflict: "kind,key" });
  } catch {}
}
