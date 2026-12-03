"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { ExternalLink, KeyRound, Loader2, Play, RefreshCw } from "lucide-react";

export function KeyNotice({ what, links }: { what: string; links?: { label: string; href: string }[] }) {
  return (
    <div className="rounded-3xl border border-dashed border-warn/40 bg-warn/5 p-5 text-sm">
      <div className="flex items-center gap-2 text-warn">
        <KeyRound size={15} /> Live {what} need the Claude API key
      </div>
      <p className="mt-1 text-xs text-muted">
        Add <code className="rounded bg-white/10 px-1">ANTHROPIC_API_KEY</code> in Vercel → Project → Settings → Environment Variables, then redeploy. Until then you can open the same search yourself:
      </p>
      {links && (
        <div className="mt-3 flex flex-wrap gap-2">
          {links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs hairline hover:bg-white/5">
              {l.label} <ExternalLink size={11} />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function Searching({ label }: { label: string }) {
  const steps = ["Searching the web", "Reading pages", "Checking sources", "Organising results"];
  return (
    <div className="rounded-3xl border border-line p-6">
      <div className="flex items-center gap-2 text-sm">
        <Loader2 size={15} className="animate-spin text-accent" /> {label}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <motion.div key={s} initial={{ opacity: 0.2 }} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6 }} className="h-28 rounded-2xl bg-white/[0.04] p-3 text-[11px] text-muted">
            {s}…
          </motion.div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-dim">Live web search usually takes 15–40 seconds the first time; results are cached afterwards.</p>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-bad/30 bg-bad/5 p-4 text-xs text-bad">
      <span>Search failed: {error}</span>
      <button onClick={onRetry} className="flex items-center gap-1 rounded-full px-3 py-1 hairline">
        <RefreshCw size={11} /> Retry
      </button>
    </div>
  );
}

export function YouTube({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-black">
      <div className="relative aspect-video">
        {play ? (
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <button onClick={() => setPlay(true)} className="group absolute inset-0" aria-label={`Play ${title}`}>
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-80 transition group-hover:scale-105 group-hover:opacity-100" />
            <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-black shadow-[0_0_40px_rgba(255,90,31,.6)] transition group-hover:scale-110">
              <Play size={20} className="fill-black" />
            </span>
          </button>
        )}
      </div>
      <div className="line-clamp-2 p-3 text-xs">{title}</div>
    </div>
  );
}

export function SourceLink({ url, label }: { url: string; label?: string }) {
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {}
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink">
      {label ?? host} <ExternalLink size={10} />
    </a>
  );
}
