import { aiBudget, BUDGET_MSG } from "@/lib/ai";
import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";

// AI plan summary — only rephrases the plan data it is given.
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await aiBudget())) return NextResponse.json({ error: BUDGET_MSG }, { status: 429 });
  { const g = await guard(req, "ai/summary", 40); if (g) return g; }
  const { plan } = await req.json();
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ needsKey: true });
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5",
      max_tokens: 3000,
      system: "Summarise a car modification plan for the owner in plain English using ONLY the JSON given: what's included, total cost range, fitment gaps, and questions to ask before buying. Use short headed sections. Never add parts, prices or fitment claims that aren't in the data.",
      messages: [{ role: "user", content: JSON.stringify(plan) }],
    }),
  });
  const j = await r.json();
  return NextResponse.json({ text: (j?.content as { type: string; text?: string }[] | undefined)?.find((b) => b.type === "text")?.text ?? null, error: r.ok ? undefined : j?.error?.message });
}
