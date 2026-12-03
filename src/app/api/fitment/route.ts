import { NextResponse } from "next/server";
import { partById, vehicleById } from "@/lib/data";
import { checkWheelFit } from "@/lib/logic";

// Fitment data API slot. Status is computed by deterministic rules on structured data
// (never by the LLM). Replace the curated vehicle ranges with a licensed fitment API.
export async function POST(req: Request) {
  const { vehicleId, trim, partId, sku } = await req.json().catch(() => ({}));
  const v = vehicleById(vehicleId);
  const wv = partById(partId)?.wheelVariants?.find((x) => x.sku === sku);
  return NextResponse.json({ source: "curated-rules-demo", ...checkWheelFit(wv, v, trim) });
}
