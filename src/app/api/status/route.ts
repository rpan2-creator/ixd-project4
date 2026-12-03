import { NextResponse } from "next/server";
import { hasKey } from "@/lib/ai";
import { dbStatus } from "@/lib/cache";

export async function GET() {
  return NextResponse.json({ claude: hasKey(), ...dbStatus(), places: !!process.env.GOOGLE_PLACES_API_KEY, wheelSize: !!process.env.WHEEL_SIZE_API_KEY });
}
