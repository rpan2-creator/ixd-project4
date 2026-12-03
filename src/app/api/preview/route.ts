import { NextResponse } from "next/server";

// AI-05 Visual preview — image edit / generation API slot (PRD §5.3, §8.4).
// Contract: POST { image: dataURL, prompt: string } → { image: dataURL | url, engine }
// Set IMAGE_API_URL + IMAGE_API_KEY to forward to your provider. Without them the client
// uses the labelled demo fallback ("演示：预制/风格切换结果").
export async function POST(req: Request) {
  const url = process.env.IMAGE_API_URL;
  const key = process.env.IMAGE_API_KEY;
  const body = await req.json().catch(() => ({}));
  if (!url || !key) return NextResponse.json({ engine: "demo", image: null, note: "IMAGE_API_URL / IMAGE_API_KEY 未配置，使用演示降级。" });
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ image: body.image, prompt: body.prompt }),
    });
    const j = await r.json();
    return NextResponse.json({ engine: "api", image: j.image ?? j.url ?? j.output ?? null });
  } catch (e) {
    return NextResponse.json({ engine: "error", image: null, note: String(e) }, { status: 502 });
  }
}
