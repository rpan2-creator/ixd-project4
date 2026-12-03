# OFFSET — See it on your car. Know it fits. Know what it costs.

A car-modification decision tool: pick your exact car, build modifications on a real-time 3D car, get deterministic fitment checks and an all-in price, then buy or send a quote to a shop.

**Stack:** Next.js 15 · React Three Fiber / drei / three.js · Tailwind v4 · Framer Motion · Zustand (local persistence)

## The journey (8 steps, always visible in the top rail)

| Step | Route | What happens |
| --- | --- | --- |
| 1 Your car | `/garage` | Year/make/model/trim or VIN (every US model via NHTSA), current mods, photo, location |
| 2 Goals | `/goals` | Parts to change, desired feel, budget, DIY vs shop |
| 3 Real builds | `/inspiration` | Live web builds of your exact model, YouTube sound/fitment clips, modified 3D models (Sketchfab), sample builds |
| 4 Preview | `/preview` | Your exact car in detailed 3D (Sketchfab embed) · mod configurator (three.js) · wheels on your own photo |
| 5 Parts & fit | `/parts` | Live products for your car with price, retailer, fitment claim; compare; AI term explanations |
| 6 Cost | `/cost` | Parts + labour + alignment, budget check, DIY vs shop |
| 7 Buy & install | `/shops` | Live shops near you + map, buy links, quote request |
| 8 Plan | `/plan` | Save versions, status, AI summary, share/export (Supabase sync) |

## 3D

- Reference body: `public/models/ferrari.glb` (Draco) — "Ferrari 458 Italia" by vicent091036, as distributed in the three.js examples. **Replace with licensed per-platform assets before commercial launch** (PRD §6).
- Wheels and tires are parametric (`src/components/three/Wheel3D.tsx`) so any design / diameter / finish renders on any hub.
- Aero parts are procedural meshes (`Aero.tsx`); carbon weave is a generated texture (`materials.ts`).
- Draco decoder is self-hosted in `public/draco/`.

## API keys — Vercel → Project → Settings → Environment Variables (then Redeploy)

| Variable | Required? | Powers |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | **Yes** for live data | Claude API + web search: real builds, videos, parts & prices, shops, specs for any car, Advisor, AI explanations & summaries |
| `SKETCHFAB_API_TOKEN` | **Yes** for per-car 3D | Imports each car's own CC-licensed 3D model from Sketchfab into Supabase Storage (`car-models` bucket, `car_models` table) the first time anyone opens that car |
| `ANTHROPIC_MODEL` | optional | Model for web research (default `claude-sonnet-5-5`) |
| `ANTHROPIC_FAST_MODEL` | optional | Model for explanations/summaries (default `claude-haiku-5-5`) |
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) | set (project `offset`) | Caches search results and stores plans. Run `supabase/migrations/001_init.sql` first |
| `WHEEL_SIZE_API_KEY` | optional | Licensed fitment data instead of web lookups |
| `GOOGLE_PLACES_API_KEY` | optional | Places data for shops |

Free/no key: NHTSA vPIC (vehicles, VIN), Sketchfab search + embeds (exact-car 3D), YouTube embeds, Google Maps embed.

## Develop

```bash
npm install
npm run dev
```
