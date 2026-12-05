import { aiBudget, BUDGET_MSG } from "@/lib/ai";
import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";

// AI term explainer (no web search). Falls back to the built-in glossary on the client.
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await aiBudget())) return NextResponse.json({ error: BUDGET_MSG }, { status: 429 });
  { const g = await guard(req, "ai/explain", 60); if (g) return g; }
  const { term, context } = await req.json();
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ needsKey: true });
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5",
      max_tokens: 3000,
      system: "Explain a car-modification term to a first-time modifier in plain English: what it is, what it changes on their car, why it matters, and two questions to ask the seller or shop. Max 110 words. If safety or legality is involved, say to confirm with a professional. Do not state fitment as fact.",
      messages: [{ role: "user", content: `Term: ${term}\nContext: ${context ?? ""}` }],
    }),
  });
  const j = await r.json();
  return NextResponse.json({ text: (j?.content as { type: string; text?: string }[] | undefined)?.find((b) => b.type === "text")?.text ?? null, error: r.ok ? undefined : j?.error?.message });
}
