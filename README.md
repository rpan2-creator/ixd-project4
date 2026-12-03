# OFFSET — See it on your car. Know it fits. Know what it costs.

A car-modification decision tool: pick your exact car, build modifications on a real-time 3D car, get deterministic fitment checks and an all-in price, then buy or send a quote to a shop.

**Stack:** Next.js 15 · React Three Fiber / drei / three.js · Tailwind v4 · Framer Motion · Zustand (local persistence)

## The journey (PRD v2 §3)

| Step | Route | What happens |
| --- | --- | --- |
| 1 Your car | `/garage` (also on `/`) | Year → make → model → trim, or VIN. Every US model via NHTSA vPIC. Fitment specs load. |
| 2 Inspiration (optional) | `/explore`, `/explore/[id]` | Builds on your platform first. **Load in 3D** puts a build on your car. |
| 3 Build in 3D | `/studio` | Wheels, tires, carbon & aero, paint & wrap, suspension, brakes, tint — rendered live with fit + price per option. |
| 4 Review & buy | `/review`, `/shops` | Per-part checks, questions for your shop, all-in cost, retail links, quote request. |

Also: `/parts/[id]`, `/my-builds`, `/share?c=…` (read-only shared build), ⌘K Advisor.

## 3D

- Reference body: `public/models/ferrari.glb` (Draco) — "Ferrari 458 Italia" by vicent091036, as distributed in the three.js examples. **Replace with licensed per-platform assets before commercial launch** (PRD §6).
- Wheels and tires are parametric (`src/components/three/Wheel3D.tsx`) so any design / diameter / finish renders on any hub.
- Aero parts are procedural meshes (`Aero.tsx`); carbon weave is a generated texture (`materials.ts`).
- Draco decoder is self-hosted in `public/draco/`.

## Data & APIs (PRD §7) — set in Vercel → Settings → Environment Variables

| Variable | Route | Purpose |
| --- | --- | --- |
| — (free) | `GET /api/vehicle` | NHTSA vPIC: models by make/year, VIN decode |
| `WHEEL_SIZE_API_KEY` | `GET /api/specs` | Wheel-Size API fitment for cars outside the curated list (falls back to the free ANKUSI lookup) |
| `ANTHROPIC_API_KEY` (+ `ANTHROPIC_MODEL`) | `POST /api/advisor` | LLM turns a goal into structured intent; parts/prices/fit always come from the catalog + rules engine |
| `GOOGLE_PLACES_API_KEY` | `GET /api/shops` | Real installers near the user |

Catalog (`src/lib/catalog.ts`), curated specs (`src/lib/vehicles.ts`) and sample builds (`src/lib/inspiration.ts`) are prototype data and are labelled as such in the UI. The fitment rules live in `src/lib/build.ts`.

## Develop

```bash
npm install
npm run dev
```
