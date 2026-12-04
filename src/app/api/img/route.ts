import { NextResponse } from "next/server";

// GET /api/img?u=<image url> — image proxy so photos from forums/galleries that block hotlinking still show.
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u");
  if (!u || !/^https?:\/\//.test(u)) return new NextResponse("bad url", { status: 400 });
  let target: URL;
  try {
    target = new URL(u);
  } catch {
    return new NextResponse("bad url", { status: 400 });
  }
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(target.hostname)) return new NextResponse("forbidden", { status: 403 });
  try {
    const r = await fetch(target, {
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "image/avif,image/webp,image/*,*/*;q=0.8", referer: `${target.protocol}//${target.host}/` },
      redirect: "follow",
    });
    const type = r.headers.get("content-type") ?? "";
    if (!r.ok || !type.startsWith("image/")) return new NextResponse("not an image", { status: 502 });
    const buf = await r.arrayBuffer();
    if (buf.byteLength > 12e6) return new NextResponse("too large", { status: 413 });
    return new NextResponse(buf, { headers: { "content-type": type, "cache-control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" } });
  } catch {
    return new NextResponse("fetch failed", { status: 502 });
  }
}
