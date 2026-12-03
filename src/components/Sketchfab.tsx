"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Search } from "lucide-react";

export type SfModel = { uid: string; name: string; thumb?: string; user?: string; userUrl?: string; license?: string; faces?: number; url?: string };

export async function searchSketchfab(q: string, count = 12): Promise<SfModel[]> {
  const r = await fetch(`https://api.sketchfab.com/v3/search?type=models&q=${encodeURIComponent(q)}&count=${count}&sort_by=-likeCount`);
  if (!r.ok) return [];
  const j = await r.json();
  return (j.results ?? []).map((m: { uid: string; name: string; viewerUrl: string; faceCount: number; user?: { username: string; profileUrl: string }; license?: { label: string }; thumbnails?: { images: { url: string; width: number }[] } }) => ({
    uid: m.uid,
    name: m.name,
    url: m.viewerUrl,
    faces: m.faceCount,
    user: m.user?.username,
    userUrl: m.user?.profileUrl,
    license: m.license?.label,
    thumb: [...(m.thumbnails?.images ?? [])].sort((a, b) => Math.abs(a.width - 480) - Math.abs(b.width - 480))[0]?.url,
  }));
}

export function useSketchfab(q: string | null, filterWords: string[] = [], year?: number) {
  const [items, setItems] = useState<SfModel[] | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!q) return;
    let off = false;
    setLoading(true);
    searchSketchfab(q)
      .then((r) => {
        if (off) return;
        const words = filterWords.map((w) => w.toLowerCase()).filter(Boolean);
        const rel = words.length ? r.filter((m) => words.some((w) => m.name.toLowerCase().includes(w))) : r;
        const list = rel.length ? rel : r;
        // prefer models whose name mentions a model year close to the user's car
        const yr = (n: string) => {
          const m = n.match(/\b(19[6-9]\d|20[0-3]\d)\b/) || n.match(/\b(?:'|’)?(\d{2})\b/);
          if (!m) return null;
          const v = Number(m[1]);
          return v < 100 ? (v > 40 ? 1900 + v : 2000 + v) : v;
        };
        const score = (m: SfModel) => {
          if (!year) return 0;
          const y = yr(m.name);
          return y === null ? 4 : Math.min(Math.abs(y - year), 10);
        };
        setItems([...list].sort((a, b) => score(a) - score(b)));
      })
      .catch(() => !off && setItems([]))
      .finally(() => !off && setLoading(false));
    return () => {
      off = true;
    };
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return { items, loading };
}

export function SketchfabEmbed({ m, className = "" }: { m: SfModel; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <iframe
        key={m.uid}
        title={m.name}
        className="h-full w-full"
        src={`https://sketchfab.com/models/${m.uid}/embed?autostart=1&ui_theme=dark&ui_infos=0&ui_hint=2&dnt=1&transparent=0&preload=1`}
        allow="autoplay; fullscreen; xr-spatial-tracking"
        allowFullScreen
      />
      <div className="pointer-events-auto absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1.5 text-[11px] text-white/80 backdrop-blur">
        “{m.name}” by{" "}
        <a href={m.userUrl} target="_blank" rel="noopener noreferrer" className="underline">
          {m.user}
        </a>{" "}
        · {m.license ?? "Sketchfab"} ·{" "}
        <a href={m.url} target="_blank" rel="noopener noreferrer" className="underline">
          Sketchfab
        </a>
      </div>
    </div>
  );
}

export function SketchfabPicker({ items, loading, active, onPick, query, onQuery }: { items: SfModel[] | null; loading: boolean; active?: string; onPick: (m: SfModel) => void; query: string; onQuery: (q: string) => void }) {
  const [q, setQ] = useState(query);
  useEffect(() => setQ(query), [query]);
  return (
    <div className="flex h-full flex-col">
      <form onSubmit={(e) => { e.preventDefault(); onQuery(q); }} className="mb-3 flex items-center gap-2 rounded-full bg-black/40 px-3 py-2 hairline">
        <Search size={13} className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="w-full bg-transparent text-xs outline-none" aria-label="Search 3D models" />
        {loading && <Loader2 size={13} className="animate-spin text-muted" />}
      </form>
      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto">
        {items?.map((m, i) => (
          <motion.button key={m.uid} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} onClick={() => onPick(m)} className={`flex w-full gap-3 rounded-2xl border p-2 text-left transition ${active === m.uid ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
            {m.thumb && <img src={m.thumb} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />}
            <div className="min-w-0">
              <div className="truncate text-xs font-medium">{m.name}</div>
              <div className="truncate text-[10px] text-muted">by {m.user}</div>
              <div className="text-[10px] text-dim">{m.faces ? `${Math.round(m.faces / 1000)}k faces` : ""} {m.license ? `· ${m.license}` : ""}</div>
            </div>
          </motion.button>
        ))}
        {items && !items.length && <div className="p-4 text-xs text-muted">No 3D models found. Try a shorter query (e.g. just the model name).</div>}
      </div>
      <a href={`https://sketchfab.com/search?q=${encodeURIComponent(query)}&type=models`} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-1 text-[11px] text-muted hover:text-ink">
        More on Sketchfab <ExternalLink size={10} />
      </a>
    </div>
  );
}
