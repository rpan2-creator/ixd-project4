"use client";
import { QuoteTabs } from "@/components/QuoteTabs";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, ClipboardCopy, MapPin, Navigation, Phone, ShoppingBag, Wrench, X } from "lucide-react";
import { CATEGORIES, Category, ebayUrl, searchUrl } from "@/lib/catalog";
import { encodeConfig, lineItems, usd } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import dynamic from "next/dynamic";
import { ErrorBox } from "@/components/LiveBits";
import { findShops, type NearShop } from "@/lib/osmShops";
const ShopMap = dynamic(() => import("@/components/ShopMap").then((m) => m.ShopMap), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-white/[0.03]" /> });
import { Chip, PageHero, SectionHead, useHydrated } from "@/components/ui";

const SERVICE: Record<Category, string> = { wheels: "wheels & tires", tires: "tires & alignment", aero: "body kit / aero install", paint: "vinyl wrap & PPF", height: "suspension install & alignment", exhaust: "exhaust install", lighting: "lighting / tint", interior: "auto upholstery", brakes: "brake upgrades", tint: "window tint", engine: "performance tuning & dyno" };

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
  const [res, setRes] = useState<{ loading: boolean; error?: string; center?: [number, number]; place?: string; shops: NearShop[]; total?: number }>({ loading: false, shops: [] });
  const [active, setActive] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    if (!h || !location) return;
    let dead = false;
    setRes({ loading: true, shops: [] });
    findShops(location, cats, car?.make ?? "")
      .then((j) => { if (!dead) setRes({ loading: false, ...j }); })
      .catch((e) => !dead && setRes({ loading: false, error: (e as Error).message || "Network error — try again.", shops: [] }));
    return () => { dead = true; };
  }, [h, location, cats.join(), nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  const [quote, setQuote] = useState<string | null>(null);
  const mapQ = `${services[0] ?? "auto body shop"} near ${location}`;
  const pins = res.shops.map((x, i) => ({ id: x.id, lat: x.lat, lon: x.lon, label: x.name, n: i + 1 }));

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
            <SectionHead kicker={`Near ${location || "you"} · ${services.slice(0, 3).join(" · ") || "auto shops"}`} title="Shops near you" desc="Real shops from OpenStreetMap, ranked by how well they match the work in your plan. Call or check their site to confirm they do your car." />
            {!location ? (
              <div className="rounded-3xl border border-line p-8 text-center text-sm text-muted">Add your city or ZIP above (or tap “Use my location”) to find shops that do this work near you.</div>
            ) : res.loading ? (
              <div className="space-y-2.5">
                <div className="px-1 text-xs text-muted">Finding auto shops around {location} on OpenStreetMap…</div>
                {[0, 1, 2, 3].map((i) => <div key={i} className="h-[104px] animate-pulse rounded-2xl border border-line bg-white/[0.02]" style={{ animationDelay: `${i * 120}ms` }} />)}
              </div>
            ) : res.error ? (
              <ErrorBox error={res.error} onRetry={() => setNonce((n) => n + 1)} />
            ) : (
              <div className="space-y-2.5">
                {res.shops.map((s, i) => (
                  <motion.div key={s.id} id={`shop-${s.id}`} onMouseEnter={() => setActive(s.id)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} className={`rounded-2xl border p-4 transition-colors ${active === s.id ? "border-accent/60 bg-white/[0.03]" : "border-line hover:border-line2"}`}>
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${active === s.id ? "bg-accent text-black" : "bg-white/[0.06]"}`}>{i + 1}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="truncate font-medium">{s.name}</div>
                            <div className="truncate text-xs text-muted">{s.kind} · {s.dist} mi{s.address ? ` · ${s.address}` : ""}</div>
                          </div>
                        </div>
                        {(s.does.length > 0 || s.hours) && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {s.does.slice(0, 4).map((x) => <Chip key={x}>{x}</Chip>)}
                            {s.hours && <span className="rounded-full px-2 py-0.5 text-[10px] text-muted hairline">{s.hours.length > 34 ? s.hours.slice(0, 34) + "…" : s.hours}</span>}
                          </div>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button onClick={() => setQuote(s.name)} className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-black">Request quote</button>
                          {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs hairline"><Phone size={11} /> {s.phone}</a>}
                          <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs hairline"><Navigation size={11} /> Directions</a>
                          {s.website ? (
                            <a href={s.website.startsWith("http") ? s.website : `https://${s.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs hairline">Website <ArrowUpRight size={11} /></a>
                          ) : (
                            <a href={`https://www.google.com/search?q=${encodeURIComponent(`${s.name} ${s.address ?? location} reviews`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-muted hairline">Reviews <ArrowUpRight size={11} /></a>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {!res.shops.length && <div className="rounded-3xl border border-line p-8 text-center text-sm text-muted">No shops mapped near {location} — try a bigger nearby city.</div>}
              </div>
            )}
          </div>
          <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
            <div className="h-[460px] overflow-hidden rounded-3xl border border-line">
              {res.center ? <ShopMap center={res.center} pins={pins} active={active} onPick={(id) => { setActive(id); document.getElementById(`shop-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }} /> : <div className="flex h-full items-center justify-center text-xs text-muted">{res.loading ? "Loading map…" : "Map appears once we know your area"}</div>}
            </div>
            <div className="flex items-center justify-between px-1 text-[11px] text-muted">
              <span>{res.total ? `${res.total} auto shops mapped nearby · showing best ${res.shops.length}` : ""}</span>
              <a href={`https://www.google.com/maps/search/${encodeURIComponent(mapQ)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-ink">Search Google Maps <ArrowUpRight size={11} /></a>
            </div>
            <div className="rounded-2xl border border-line p-4 text-xs leading-relaxed text-muted">
              <div className="mb-1.5 font-medium text-ink">When you call, ask:</div>
              <ul className="list-disc space-y-1 pl-4">
                <li>Have you done this work on a {car ? `${car.make} ${car.model}` : "car like mine"} before?</li>
                <li>Is alignment / programming included in the price?</li>
                <li>Do you install customer-supplied parts, and is there a labour warranty?</li>
                <li>Lead time to book in?</li>
              </ul>
            </div>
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


