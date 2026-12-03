import { NextResponse } from "next/server";
import { matchCases, parseIntent, type Intent } from "@/lib/advisor";
import { STYLES, VEHICLES } from "@/lib/data";

// AI-01 / AI-02 — LLM API slot.
// Set ANTHROPIC_API_KEY (and optionally ANTHROPIC_MODEL) in Vercel → the LLM only
// parses intent into structured filters; case retrieval & facts stay on platform data (PRD §5.2).
export async function POST(req: Request) {
  const { q = "", vehicleId } = await req.json().catch(() => ({}));
  let intent: Intent = parseIntent(String(q));
  let engine: "rules-demo" | "llm" = "rules-demo";

  const key = process.env.ANTHROPIC_API_KEY;
  if (key && q) {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5",
          max_tokens: 300,
          system:
            "You convert a car owner's wheel/tire modification goal into JSON filters. Only output JSON: {\"styles\":[...],\"budgetMax\":number|null,\"vehicleId\":string|null,\"usage\":string|null,\"keywords\":[string]}. " +
            `Allowed styles: ${STYLES.map((s) => s.id).join(", ")}. Allowed vehicleId: ${VEHICLES.map((v) => v.id).join(", ")}. Never invent prices or fitment.`,
          messages: [{ role: "user", content: String(q) }],
        }),
      });
      const j = await r.json();
      const text: string = j?.content?.[0]?.text ?? "";
      const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      intent = {
        styles: (parsed.styles ?? []).filter((s: string) => STYLES.some((x) => x.id === s)),
        budgetMax: parsed.budgetMax ?? undefined,
        vehicleId: VEHICLES.some((v) => v.id === parsed.vehicleId) ? parsed.vehicleId : undefined,
        usage: parsed.usage ?? undefined,
        keywords: parsed.keywords ?? [],
      };
      engine = "llm";
    } catch {
      /* fall back to rules */
    }
  }
  const res = matchCases(intent, vehicleId);
  return NextResponse.json({ ...res, engine });
}
