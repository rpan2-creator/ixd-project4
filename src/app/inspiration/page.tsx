"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowRight, Bookmark, BookmarkCheck, Box, Car, Columns2, ExternalLink, X } from "lucide-react";
import { CATEGORIES, Category } from "@/lib/catalog";
import { BUILDS } from "@/lib/inspiration";
import { SavedCase, useSpec, useStore } from "@/lib/store";
import { googleImages, redditSearch, useAi, youtubeSearch } from "@/lib/useAi";
import { BuildCard } from "@/components/BuildCard";
import { ErrorBox, KeyNotice, Searching, SourceLink, YouTube } from "@/components/LiveBits";
import { SketchfabEmbed, SfModel, useSketchfab } from "@/components/Sketchfab";
import { Chip, PageHero, SectionHead, useHydrated } from "@/components/ui";

type WebCase = SavedCase & { kind?: string; cost_text?: string | null };
const VIDEO_TOPIC: Partial<Record<Category, string>> = { exhaust: "exhaust sound clip comparison", wheels: "aftermarket wheels fitment walkaround", aero: "carbon body kit install before after", height: "lowered on coilovers", paint: "wrap color change before after", lighting: "smoked tail lights before after", interior: "interior upgrade", brakes: "big brake kit install", tires: "tire review", tint: "window tint before after" };
const SF_WORD: Partial<Record<Category, string>> = { wheels: "wheels", aero: "body kit", exhaust: "tuned", height: "stance", paint: "wrap", interior: "interior", lighting: "", brakes: "", tires: "", tint: "" };

function Inner() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const car = useStore((s) => s.car);
  const goals = useStore((s) => s.goals);
  const saved = useStore((s) => s.cases);
  const toggleCase = useStore((s) => s.toggleCase);
  const notify = useStore((s) => s.notify);
  const spec = useSpec();
  const cats = goals.categories.length ? goals.categories : (["wheels", "exhaust", "aero"] as Category[]);
  const [cat, setCat] = useState<Category>((sp.get("cat") as Category) ?? cats[0]);
  const [compare, setCompare] = useState<WebCase[]>([]);
  const [sf, setSf] = useState<SfModel | null>(null);
  const carQ = car ? `${car.year} ${car.make} ${car.model}` : "";
  const carBody = car ? { year: car.year, make: car.make, model: car.model, trim: car.trim, gen: spec?.gen } : null;
  const cases = useAi<WebCase>("/api/ai/cases", carBody ? { car: carBody, category: cat } : null, [cat, carQ]);
  const videos = useAi<{ id: string; title: string; url: string }>("/api/ai/videos", carBody ? { car: carBody, topic: VIDEO_TOPIC[cat] } : null, [cat, carQ]);
  const sfq = useSketchfab(car ? `${car.make} ${car.model} ${SF_WORD[cat] ?? ""}`.trim() : null, car ? [car.model.split(" ")[0]] : []);
  const curated = useMemo(() => {
    const l = BUILDS.filter((b) => !car || true);
    return spec ? [...l].sort((a, b) => Number(b.vehicleId === spec.id) - Number(a.vehicleId === spec.id)) : l;
  }, [car, spec]);
  const label = CATEGORIES.find((c) => c.id === cat)?.label ?? cat;

  if (!h) return <div className="h-screen" />;
  return (
    <>
      <PageHero kicker="Step 3 · Real builds & effects" title="SEE IT ON REAL CARS" desc="Builds of your exact model from around the web, sound clips and videos, and 3D models of modified versions. Save the ones you like — they go into your plan.">
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {car ? (
            <span className="flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm hairline">
              <Car size={14} className="text-ok" /> {car.year} {car.make} {car.model}
            </span>
          ) : (
            <Link href="/garage" className="flex items-center gap-2 rounded-full bg-warn/10 px-4 py-2 text-sm text-warn">
              <Car size={14} /> Add your car to search builds of your exact model
            </Link>
          )}
          <span className="text-xs text-muted">{saved.length} saved</span>
        </div>
      </PageHero>
      <div className="mx-auto max-w-[1500px] space-y-16 px-5 md:px-10">
        {/* category tabs */}
        <div className="glass sticky top-[68px] z-30 flex flex-wrap items-center gap-1 rounded-2xl p-2">
          {(cats.includes(cat) ? cats : [...cats, cat]).map((c) => (
            <button key={c} onClick={() => setCat(c)} className="relative rounded-full px-4 py-2 text-sm">
              {cat === c && <motion.span layoutId="insp-tab" className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${cat === c ? "text-black" : "text-muted"}`}>{CATEGORIES.find((x) => x.id === c)?.label}</span>
            </button>
          ))}
          <Link href="/goals" className="ml-auto px-3 text-xs text-muted hover:text-ink">
            Edit goals
          </Link>
        </div>

        {/* web builds */}
        <section>
          <SectionHead kicker={`From the web · ${label}`} title={car ? `${car.model.toUpperCase()} BUILDS` : "REAL BUILDS"} desc="Found live by web search. Each card links to its source — photos belong to their owners." right={cases.items.length ? <button onClick={cases.reload} className="text-xs text-muted hover:text-ink">Refresh</button> : undefined} />
          {!car ? null : cases.needsKey ? (
            <KeyNotice what="builds" links={[{ label: "Google Images", href: googleImages(`${carQ} ${label} modified`) }, { label: "Reddit", href: redditSearch(`${carQ} ${label}`) }, { label: "Instagram tags", href: `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com ${car.model} ${label}`)}` }]} />
          ) : cases.loading ? (
            <Searching label={`Searching the web for ${car.model} ${label.toLowerCase()} builds…`} />
          ) : cases.error ? (
            <ErrorBox error={cases.error} onRetry={cases.reload} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {cases.items.map((c, i) => {
                const isSaved = saved.some((x) => x.url === c.url);
                const inCmp = compare.some((x) => x.url === c.url);
                return (
                  <motion.article key={c.url} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-bg2 hover:border-line2">
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/3] overflow-hidden bg-black">
                      {c.image ? <img src={c.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} /> : <div className="flex h-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.08),transparent_70%)] text-xs text-dim"><img src={`https://www.google.com/s2/favicons?domain=${c.site}&sz=64`} alt="" className="h-8 w-8 rounded-md opacity-80" /><span className="uppercase tracking-[0.2em]">{c.site}</span><span className="text-[10px] opacity-60">{c.kind}</span></div>}
                      <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[10px] backdrop-blur">{c.kind ?? "web"} · {c.site}</span>
                    </a>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="line-clamp-2 text-sm font-medium">{c.title}</div>
                      <p className="mt-1 line-clamp-3 text-xs text-muted">{c.summary}</p>
                      {c.parts?.length ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {c.parts.slice(0, 4).map((p) => (
                            <span key={p} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted">
                              {p}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <SourceLink url={c.url} />
                        <div className="flex gap-1">
                          <button onClick={() => setCompare((l) => (inCmp ? l.filter((x) => x.url !== c.url) : [...l, c].slice(-3)))} className={`rounded-full p-2 ${inCmp ? "bg-accent text-black" : "hairline"}`} aria-label="Compare">
                            <Columns2 size={12} />
                          </button>
                          <button onClick={() => { toggleCase({ ...c, category: cat }); notify(isSaved ? "Removed from plan" : "Saved to your plan"); }} className={`rounded-full p-2 ${isSaved ? "bg-ok text-black" : "hairline"}`} aria-label="Save to plan">
                            {isSaved ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
              {!cases.items.length && <div className="col-span-full rounded-3xl border border-line p-10 text-center text-sm text-muted">No builds found for this combination yet.</div>}
            </div>
          )}
        </section>

        {/* videos */}
        <section>
          <SectionHead kicker={`Videos · ${label}`} title={cat === "exhaust" ? "HEAR IT FIRST" : "SEE IT MOVING"} desc={cat === "exhaust" ? "Sound clips of different exhausts on your model — headphones on." : "Walkarounds, installs and before/after clips of your model."} />
          {!car ? null : videos.needsKey ? (
            <KeyNotice what="videos" links={[{ label: "Search YouTube", href: youtubeSearch(`${carQ} ${VIDEO_TOPIC[cat] ?? label}`) }]} />
          ) : videos.loading ? (
            <Searching label="Finding videos…" />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {videos.items.map((v) => (
                <YouTube key={v.id} id={v.id} title={v.title} />
              ))}
              {!videos.items.length && !videos.error && <div className="text-sm text-muted">No videos found.</div>}
            </div>
          )}
        </section>

        {/* sketchfab modified */}
        <section>
          <SectionHead kicker="3D · community models" title="MODIFIED IN 3D" desc="Detailed 3D models of your model with mods, from Sketchfab. Click to explore in full 3D." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sfq.items?.slice(0, 8).map((m, i) => (
              <motion.button key={m.uid} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => setSf(m)} className="group overflow-hidden rounded-3xl border border-line bg-bg2 text-left hover:border-line2">
                <div className="relative aspect-video overflow-hidden">
                  {m.thumb && <img src={m.thumb} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
                  <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px]">
                    <Box size={10} /> 3D
                  </span>
                </div>
                <div className="p-3">
                  <div className="truncate text-xs font-medium">{m.name}</div>
                  <div className="text-[10px] text-muted">by {m.user}</div>
                </div>
              </motion.button>
            ))}
            {sfq.loading && <div className="text-sm text-muted">Loading 3D models…</div>}
          </div>
        </section>

        {/* curated */}
        <section>
          <SectionHead kicker="Sample builds · load into the configurator" title="START FROM A BUILD" desc="Curated example builds you can load onto the configurator in one click." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {curated.slice(0, 8).map((b) => (
              <BuildCard key={b.id} b={b} mine={!!spec && spec.id === b.vehicleId} />
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <button onClick={() => router.push("/preview")} className="group flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-medium text-black">
            Preview it on my car <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* compare tray / drawer */}
      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} transition={{ type: "spring", stiffness: 240, damping: 28 }} className="glass fixed inset-x-3 bottom-24 z-40 mx-auto max-w-5xl rounded-3xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="hud-label">Compare builds ({compare.length}/3)</div>
              <button onClick={() => setCompare([])} aria-label="Close compare" className="rounded-full p-1 hairline">
                <X size={12} />
              </button>
            </div>
            <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${compare.length}, 1fr)` }}>
              {compare.map((c) => (
                <div key={c.url} className="min-w-0 rounded-2xl border border-line p-3 text-xs">
                  {c.image && <img src={c.image} alt="" referrerPolicy="no-referrer" className="mb-2 aspect-video w-full rounded-lg object-cover" />}
                  <div className="line-clamp-2 font-medium">{c.title}</div>
                  <div className="mt-1 text-muted">{c.parts?.join(" · ") || "Parts not listed"}</div>
                  <div className="mt-1">{c.cost_text ? <Chip>{c.cost_text}</Chip> : <span className="text-dim">No cost given</span>}</div>
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-accent">
                    Open <ExternalLink size={10} />
                  </a>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {sf && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur" onClick={() => setSf(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} onClick={(e) => e.stopPropagation()} className="relative h-[80vh] w-full max-w-6xl overflow-hidden rounded-3xl border border-line">
              <SketchfabEmbed m={sf} className="h-full w-full" />
              <button onClick={() => setSf(null)} className="absolute right-3 top-3 rounded-full bg-black/70 p-2" aria-label="Close">
                <X size={14} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
