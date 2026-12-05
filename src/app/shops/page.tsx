"use client";
import { QuoteTabs } from "@/components/QuoteTabs";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, ClipboardCopy, MapPin, Navigation, Phone, ShoppingBag, Wrench, X } from "lucide-react";
import { CATEGORIES, Category, ebayUrl, searchUrl } from "@/lib/catalog";
import { encodeConfig, lineItems, usd } from "@/lib/build";
import { SHOPS } from "@/lib/shops";
import { useSpec, useStore } from "@/lib/store";
import { useAi } from "@/lib/useAi";
import { ErrorBox, KeyNotice, Searching, SourceLink } from "@/components/LiveBits";
import { Chip, PageHero, SectionHead, useHydrated } from "@/components/ui";

const SERVICE: Record<Category, string> = { wheels: "wheels & tires", tires: "tires & alignment", aero: "body kit / aero install", paint: "vinyl wrap & PPF", height: "suspension install & alignment", exhaust: "exhaust install", lighting: "lighting / tint", interior: "auto upholstery", brakes: "brake upgrades", tint: "window tint", engine: "performance tuning & dyno" };
type LiveShop = { name: string; url: string; address: string | null; phone: string | null; services: string[]; rating_text: string | null; note: string };

export default function Shops() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const setCar = useStore((s) => s.setCar);
  const config = useStore((s) => s.config);
  const items = useStore((s) => s.items);
  const goals = useStore((s) => s.goals);
  const notify = useStore((s) => s.notify);
  const spec = useSpec();
  const lines = useMemo(() => lineItems(config, spec, car?.trim), [config, spec, car?.trim]);
  const cats = Array.from(new Set<Category>([...lines.map((l) => l.cat), ...items.map((i) => i.category), ...goals.categories]));
  const services = cats.map((c) => SERVICE[c]);
  // one source of truth for location: the car profile (set here, in the garage, or from the browser)
  const location = car?.location || "";
  const [loc, setLoc] = useState(location);
  useEffect(() => setLoc(location), [location]);
  const [locating, setLocating] = useState(false);
  const locate = () => {
    if (!navigator.geolocation || !car) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async (p) => {
      try {
        const j = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&localityLanguage=en`).then((r) => r.json());
        const v = [j.city || j.locality, j.principalSubdivisionCode?.split("-")[1] ?? j.principalSubdivision].filter(Boolean).join(", ");
        if (v) setCar({ ...car, location: v });
      } finally { setLocating(false); }
    }, () => setLocating(false), { timeout: 8000 });
  };
  const live = useAi<LiveShop>("/api/ai/shops", h && location ? { location, services, car: car ? { year: car.year, make: car.make, model: car.model } : null } : null, [location, services.join()]);
  const [quote, setQuote] = useState<string | null>(null);
  const mapQ = `${services[0] ?? "auto body shop"} near ${location}`;

  const summary = () =>
    [
      `Hi — I'm planning modifications on my ${car ? `${car.year} ${car.make} ${car.model} ${car.trim}` : "car"}${car?.vin ? ` (VIN ${car.vin})` : ""} and would like a quote for parts and/or installation:`,
      "",
      ...lines.map((l) => `• ${l.name} — ${l.detail}`),
      ...items.map((i) => `• ${i.brand} ${i.name}${i.url ? ` (${i.url})` : ""}`),
      "",
      `Services: ${services.join(", ")}`,
      `Build preview: ${typeof location !== "undefined" && typeof window !== "undefined" ? window.location.origin : ""}/share?c=${encodeConfig(config)}`,
      "",
      "Could you confirm fitment, lead time and the installed price? Thanks!",
    ].join("\n");

  if (!h) return <div className="h-screen" />;
  return (
    <>
      <PageHero kicker="Shops · buy & install" title="Shops & ordering" desc="Shops near you that do exactly this work, found live with their own websites, plus one-tap buy links for every part. Send any shop your full build in one message.">
        <form onSubmit={(e) => { e.preventDefault(); if (car) setCar({ ...car, location: loc }); }} className="mt-6 flex max-w-md items-center gap-2 rounded-full bg-white/5 p-1.5 pl-4 hairline">
          <MapPin size={14} className="text-accent" />
          <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="City, State or ZIP" className="flex-1 bg-transparent text-sm outline-none" aria-label="Your location" />
          <button type="button" onClick={locate} className="shrink-0 rounded-full px-3 py-1.5 text-xs text-muted hover:text-ink">{locating ? "Locating…" : "Use my location"}</button>
          <button className="rounded-full bg-white px-4 py-2 text-xs font-medium text-black">Update</button>
        </form>
      </PageHero>
      <QuoteTabs />
      <div className="mx-auto max-w-[1500px] space-y-14 px-5 md:px-10">
        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionHead kicker={`Live · ${services.slice(0, 3).join(" · ") || "auto shops"}`} title="Shops near you" />
            {!location ? (
              <div className="rounded-3xl border border-line p-8 text-center text-sm text-muted">Add your city or ZIP above (or tap “Use my location”) to find shops that do this work near you.</div>
            ) : live.needsKey ? (
              <KeyNotice what="shop results" links={[{ label: "Google Maps", href: `https://www.google.com/maps/search/${encodeURIComponent(mapQ)}` }, { label: "Yelp", href: `https://www.yelp.com/search?find_desc=${encodeURIComponent(services[0] ?? "auto body")}&find_loc=${encodeURIComponent(location)}` }]} />
            ) : live.loading ? (
              <Searching label={`Finding shops near ${location}…`} />
            ) : live.error ? (
              <ErrorBox error={live.error} onRetry={live.reload} />
            ) : (
              <div className="space-y-3">
                {live.items.map((s, i) => (
                  <motion.div key={s.url} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="rounded-3xl border border-line p-5 hover:border-line2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-muted">{s.address ?? "Address on website"}</div>
                      </div>
                      {s.rating_text && <Chip>{s.rating_text}</Chip>}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {s.services.slice(0, 5).map((x) => (
                        <Chip key={x}>{x}</Chip>
                      ))}
                    </div>
                    {s.note && <p className="mt-2 text-xs text-muted">{s.note}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button onClick={() => setQuote(s.name)} className="rounded-full bg-accent px-4 py-2 text-xs font-medium text-black">
                        Request quote
                      </button>
                      {s.phone && (
                        <a href={`tel:${s.phone}`} className="flex items-center gap-1 rounded-full px-3 py-2 text-xs hairline">
                          <Phone size={11} /> {s.phone}
                        </a>
                      )}
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.address ?? `${s.name} ${location}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-2 text-xs hairline">
                        <Navigation size={11} /> Directions
                      </a>
                      <SourceLink url={s.url} label="Website ↗" />
                    </div>
                  </motion.div>
                ))}
                {!live.items.length && <div className="rounded-3xl border border-line p-8 text-center text-sm text-muted">No shops found — try a bigger nearby city.</div>}
              </div>
            )}
          </div>
          <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
            <div className="h-[420px] overflow-hidden rounded-3xl border border-line">
              <iframe title="Map of shops" className="h-full w-full grayscale invert-[.9] hue-rotate-180" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(mapQ)}&output=embed`} />
            </div>
            <a href={`https://www.google.com/maps/search/${encodeURIComponent(mapQ)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1 text-xs text-muted hover:text-ink">
              Open in Google Maps <ArrowUpRight size={11} />
            </a>
            {live.needsKey && (
              <div className="rounded-3xl border border-line p-4">
                <div className="hud-label mb-2">Sample shops (demo)</div>
                {SHOPS.slice(0, 3).map((s) => (
                  <div key={s.id} className="flex justify-between border-b border-line py-2 text-xs last:border-0">
                    {s.name}
                    <span className="text-muted">{s.services[0]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <SectionHead kicker="Buy" title="Order the parts" desc="Every part in your plan with a direct link. Retail links may be affiliate links." />
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((i) => (
              <div key={i.id} className="flex items-center gap-4 rounded-2xl border border-line p-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">{i.image && <img src={i.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-contain" />}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{i.brand} {i.name}</div>
                  <div className="text-[11px] text-muted">{i.retailer} · {i.price_usd ? usd(i.price_usd) : "see site"}</div>
                </div>
                {i.url && (
                  <a href={i.url} target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-black">
                    <ShoppingBag size={11} /> Buy
                  </a>
                )}
              </div>
            ))}
            {lines.filter((l) => l.buy).map((l) => (
              <div key={l.name} className="flex items-center gap-4 rounded-2xl border border-line p-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/5 text-[10px] text-muted">{CATEGORIES.find((c) => c.id === l.cat)?.label}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{l.name}</div>
                  <div className="text-[11px] text-muted">{usd(l.low)}–{usd(l.high)} est.</div>
                </div>
                <a href={searchUrl(l.buy!)} target="_blank" rel="noopener noreferrer sponsored" className="rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-black">
                  New
                </a>
                <a href={ebayUrl(l.buy!)} target="_blank" rel="noopener noreferrer" className="rounded-full px-3 py-1.5 text-[11px] hairline">
                  Used
                </a>
              </div>
            ))}
            {!items.length && !lines.length && (
              <Link href="/parts" className="flex items-center gap-2 text-sm text-accent">
                Add parts first <ArrowRight size={13} />
              </Link>
            )}
          </div>
        </section>

        <div className="flex justify-end">
          <Link href="/plan" className="flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black">
            Save my plan <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <AnimatePresence>
        {quote && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur" onClick={() => setQuote(null)}>
            <motion.div initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-lg rounded-3xl p-6">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-lg">
                  <Wrench size={16} /> Quote request
                </div>
                <button onClick={() => setQuote(null)} className="rounded-full p-1.5 hairline" aria-label="Close">
                  <X size={13} />
                </button>
              </div>
              <div className="text-sm text-muted">To: {quote}</div>
              <textarea readOnly value={summary()} rows={13} className="mt-3 w-full rounded-xl border border-line bg-black/40 p-3 font-mono text-[11px] outline-none" />
              <p className="mt-2 text-[11px] text-muted">Copy this into the shop&apos;s contact form, email or text. It includes your car, every part with links, and a 3D preview link.</p>
              <div className="mt-4 flex justify-end">
                <button onClick={async () => { await navigator.clipboard.writeText(summary()); notify("Quote request copied"); setQuote(null); }} className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-black">
                  <ClipboardCopy size={13} /> Copy message
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}


