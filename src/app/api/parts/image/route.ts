import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { guard } from "@/lib/guard";

export const maxDuration = 30;

// POST { ids: string[] } → for parts with a product page but no photo, read the page's own preview image
// (og:image / twitter:image / first product image) once and store it. No AI involved.
export async function POST(req: Request) {
  const gate = await guard(req, "part-image", 400);
  if (gate) return gate;
  const { ids } = (await req.json().catch(() => ({}))) as { ids?: string[] };
  const db = serverSupabase();
  if (!db || !ids?.length) return NextResponse.json({ images: {} });
  const { data } = await db.from("parts").select("id,url,image").in("id", ids.slice(0, 12));
  const out: Record<string, string> = {};
  await Promise.all(
    (data ?? []).filter((p) => !p.image && p.url).map(async (p) => {
      try {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 8000);
        const html = await fetch(p.url as string, { signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; OFFSET-catalog/1.0)", accept: "text/html" } }).then((r) => (r.ok ? r.text() : ""));
        clearTimeout(t);
        const pick = (re: RegExp) => html.match(re)?.[1];
        let img = pick(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)/i) ?? pick(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image/i) ?? pick(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)/i);
        if (!img) return;
        img = img.replace(/&amp;/g, "&");
        if (img.startsWith("//")) img = `https:${img}`;
        else if (img.startsWith("/")) img = new URL(img, p.url as string).toString();
        if (!/^https:\/\//.test(img) || /logo|placeholder|default/i.test(img)) return;
        await db.from("parts").update({ image: img }).eq("id", p.id);
        out[p.id] = img;
      } catch {}
    }),
  );
  return NextResponse.json({ images: out });
}
