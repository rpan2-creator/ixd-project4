import { NextResponse } from "next/server";
import { PARTS } from "@/lib/data";

// Product / affiliate API slot: replace with merchant feed (price, stock, image, link).
export async function GET() {
  return NextResponse.json({ source: "curated-demo", updated: PARTS[0].updated, parts: PARTS });
}
