"use client";
import { useState } from "react";
import type { RimDesign } from "@/lib/catalog";

const P = (r: number, a: number) => [Math.sin(a) * r, -Math.cos(a) * r] as const;
const quad = (r0: number, r1: number, a0: number, a1: number, b0: number, b1: number) => {
  const p = [P(r0, a0), P(r1, b0), P(r1, b1), P(r0, a1)];
  return `M${p.map((q) => q.join(",")).join("L")}Z`;
};

function paths(d: RimDesign) {
  const out: string[] = [];
  const R = 40, h = 9;
  const ring = (n: number, f: (b: number) => void) => Array.from({ length: n }).forEach((_, i) => f((i / n) * Math.PI * 2));
  const w = (x: number, r: number) => x / r;
  switch (d) {
    case "six": ring(6, (b) => out.push(quad(h, R, b - w(4, h), b + w(4, h), b - w(7, R), b + w(7, R)))); break;
    case "five": ring(5, (b) => out.push(quad(h, R, b - w(5, h), b + w(5, h), b - w(8.5, R), b + w(8.5, R)))); break;
    case "seven": ring(7, (b) => out.push(quad(h, R, b - w(3.5, h), b + w(3.5, h), b - w(5.5, R), b + w(5.5, R)))); break;
    case "multi10": ring(10, (b) => out.push(quad(h, R, b - w(1.8, h), b + w(1.8, h), b - w(2.8, R), b + w(2.8, R)))); break;
    case "twin5": ring(5, (b) => { out.push(quad(h, R, b - w(4.5, h), b - w(1, h), b - w(8.5, R), b - w(3.5, R))); out.push(quad(h, R, b + w(1, h), b + w(4.5, h), b + w(3.5, R), b + w(8.5, R))); }); break;
    case "mesh": ring(10, (b) => { out.push(quad(h, R, b - 0.12, b + 0.12, b + 0.3, b + 0.36)); out.push(quad(h, R, b - 0.12, b + 0.12, b - 0.36, b - 0.3)); }); break;
    case "split5": ring(5, (b) => { out.push(quad(h, 22, b - w(3, h), b + w(3, h), b - w(3, 22), b + w(3, 22))); out.push(quad(21, R, b - w(3, 21), b, b - 0.28, b - 0.22)); out.push(quad(21, R, b, b + w(3, 21), b + 0.22, b + 0.28)); }); break;
    case "y5": ring(5, (b) => { out.push(quad(h, 18, b - w(4, h), b + w(4, h), b - w(4, 18), b + w(4, 18))); out.push(quad(17, R, b - w(3.5, 17), b, b - 0.4, b - 0.32)); out.push(quad(17, R, b, b + w(3.5, 17), b + 0.32, b + 0.4)); }); break;
  }
  return out;
}

export function RimIcon({ design, color = "#c9ccd1", size = 72, lip }: { design: RimDesign; color?: string; size?: number | string; lip?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden>
      <circle r="49" fill="#0b0b0c" />
      <circle r="42" fill="#16171a" />
      <circle r="27" fill="#2a2b2f" />
      {paths(design).map((d, i) => (
        <path key={i} d={d} fill={color} />
      ))}
      <circle r="42" fill="none" stroke={lip ?? color} strokeWidth="2.6" />
      <circle r="10" fill={color} />
      <circle r="5" fill="#0b0b0c" />
    </svg>
  );
}

const THUMB_BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/car-models/thumbs/wheel-v3-`;
/** Rendered picture of the real wheel (falls back to the line icon until a thumbnail exists). */
export function WheelThumb({ id, design, color = "#9a9da3", size = 56, className = "" }: { id: string; design: RimDesign; color?: string; size?: number; className?: string }) {
  const [bad, setBad] = useState(false);
  if (bad || !process.env.NEXT_PUBLIC_SUPABASE_URL) return <RimIcon design={design} color={color} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${THUMB_BASE}${id}.png`} alt="" width={size} height={size} loading="lazy" onError={() => setBad(true)} className={`object-contain ${className}`} style={{ width: size, height: size }} />;
}
