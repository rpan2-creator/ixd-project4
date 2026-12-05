import { aiBudget, BUDGET_MSG } from "@/lib/ai";
import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { parseIntent, type Intent } from "@/lib/advisor";
import { STYLES } from "@/lib/inspiration";

// Advisor — LLM slot. With ANTHROPIC_API_KEY set, the model only converts the user's words
// into structured intent. Parts, prices and fitment always come from the catalog + rules engine.
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await aiBudget())) return NextResponse.json({ error: BUDGET_MSG }, { status: 429 });
  { const g = await guard(req, "advisor", 60); if (g) return g; }
  const { q = "" } = await req.json().catch(() => ({}));
  let intent: Intent = parseIntent(String(q));
  let engine: "rules" | "llm" = "rules";
  const key = process.env.ANTHROPIC_API_KEY;
  if (key && q) {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5",
          max_tokens: 3000,
          system: `Convert a car owner's modification goal into JSON only: {"styles":[...],"budgetMax":number|null,"season":"all-season"|"summer"|null,"color":string|null,"keywords":[string]}. Allowed styles: ${STYLES.join(", ")}. Allowed colors: nardo, arctic, obsidian, rosso, racing-green, miami, papaya, purple, chalk, lime. Never invent parts or prices.`,
          messages: [{ role: "user", content: String(q) }],
        }),
      });
      const j = await r.json();
      const text: string = (j?.content as { type: string; text?: string }[] | undefined)?.find((b) => b.type === "text")?.text ?? "";
      const p = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      intent = { styles: (p.styles ?? []).filter((s: string) => (STYLES as string[]).includes(s)), budgetMax: p.budgetMax ?? undefined, season: p.season ?? undefined, color: p.color ?? undefined, track: (p.styles ?? []).includes("Track"), keywords: p.keywords ?? [] };
      engine = "llm";
    } catch {
      /* fall back to rules */
    }
  }
  return NextResponse.json({ intent, engine });
}
