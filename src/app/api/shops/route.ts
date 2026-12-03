import { NextResponse } from "next/server";
import { SHOPS } from "@/lib/shops";

// Maps / Places API slot (PRD §5.3). Set GOOGLE_PLACES_API_KEY to use Places Text Search (New).
export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = u.searchParams.get("q") ?? "wheel tire shop";
  const near = u.searchParams.get("near") ?? "Brooklyn, NY";
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (key) {
    try {
      const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.nationalPhoneNumber,places.currentOpeningHours.openNow,places.location",
        },
        body: JSON.stringify({ textQuery: `${q} near ${near}` }),
      });
      const j = await r.json();
      return NextResponse.json({ source: "Google Places", places: j.places ?? [] });
    } catch {
      /* fall back */
    }
  }
  return NextResponse.json({ source: "demo", places: SHOPS });
}
