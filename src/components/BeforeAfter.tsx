"use client";
import { motion } from "framer-motion";
import { ReactNode, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";

export function BeforeAfter({ before, after, beforeLabel = "BEFORE", afterLabel = "AFTER", className = "" }: { before: ReactNode; after: ReactNode; beforeLabel?: string; afterLabel?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(50);
  const [drag, setDrag] = useState(false);
  const set = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    setP(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={ref}
      className={`relative select-none overflow-hidden ${className}`}
      onPointerDown={(e) => {
        setDrag(true);
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        set(e.clientX);
      }}
      onPointerMove={(e) => drag && set(e.clientX)}
      onPointerUp={() => setDrag(false)}
      style={{ touchAction: "pan-y" }}
    >
      <div className="relative">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - p}% 0 0)` }}>
        {before}
      </div>
      <div className="absolute inset-y-0" style={{ left: `${p}%` }}>
        <div className="absolute inset-y-0 -translate-x-1/2 w-px bg-white/80 shadow-[0_0_12px_rgba(255,255,255,.8)]" />
        <motion.button
          type="button"
          role="slider"
          aria-label="拖动对比前后效果"
          aria-valuenow={Math.round(p)}
          aria-valuemin={0}
          aria-valuemax={100}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setP((x) => Math.max(0, x - 5));
            if (e.key === "ArrowRight") setP((x) => Math.min(100, x + 5));
          }}
          animate={{ scale: drag ? 1.15 : 1 }}
          className="absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-xl"
          data-cursor="hover"
        >
          <MoveHorizontal size={16} />
        </motion.button>
      </div>
      <span className="absolute left-4 bottom-4 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] backdrop-blur">{beforeLabel}</span>
      <span className="absolute right-4 bottom-4 rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] text-black">{afterLabel}</span>
    </div>
  );
}
