"use client";
import { useEffect, useState } from "react";

/* Read a wheel's design from its product photo — free, in the browser.
   The photo comes through our same-origin image proxy so the canvas can read its pixels. We find the wheel,
   sample a ring through the spokes and take the strongest angular frequency: that's the spoke count.
   A strong half-frequency means paired (split / twin) spokes; a very high one means a mesh face.
   The finish colour is the median colour of the wheel face. */

export type WheelLook = { n: number; style: "straight" | "split" | "twin" | "mesh"; hex: string; lum: number; conf: number };

const memo = new Map<string, Promise<WheelLook | null>>();

function lumOf(r: number, g: number, b: number) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

async function analyse(url: string): Promise<WheelLook | null> {
  const img = new Image();
  img.decoding = "async";
  img.src = `/api/img?u=${encodeURIComponent(url)}`;
  await img.decode();
  const N = 220;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const cx0 = cv.getContext("2d", { willReadFrequently: true })!;
  cx0.fillStyle = "#ffffff";
  cx0.fillRect(0, 0, N, N);
  const k = Math.min(N / img.naturalWidth, N / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  cx0.drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
  const d = cx0.getImageData(0, 0, N, N).data;
  const px = (x: number, y: number) => { const i = (Math.round(y) * N + Math.round(x)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  // background = average of the four corners
  const cs = [px(2, 2), px(N - 3, 2), px(2, N - 3), px(N - 3, N - 3)];
  const bg = [0, 1, 2].map((c) => cs.reduce((a, p) => a + p[c], 0) / 4);
  const isFg = (p: number[]) => Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 54;
  let x0 = N, x1 = 0, y0 = N, y1 = 0, cnt = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (isFg(px(x, y))) { cnt++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (cnt < 1500 || x1 - x0 < 60 || y1 - y0 < 60) return null;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  // a 3/4 product shot is an ellipse; a very wide one is a side view we can't read
  if (rx / ry < 0.55 || ry / rx < 0.55) return null;
  // a tyre is a dark outer band: read the rim inside it
  const ringLum = (r: number) => { let s = 0; for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; const p = px(cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r); s += lumOf(p[0], p[1], p[2]); } return s / 64; };
  if (ringLum(0.93) < 55 && ringLum(0.86) < 70) { rx *= 0.74; ry *= 0.74; }
  const S = 720;
  const sig = new Float64Array(S);
  const cols: number[][] = [];
  for (let i = 0; i < S; i++) {
    const t = (i / S) * Math.PI * 2;
    let s = 0;
    for (const r of [0.48, 0.54, 0.6, 0.66, 0.72]) {
      const p = px(cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r);
      s += lumOf(p[0], p[1], p[2]);
      if (i % 6 === 0) cols.push(p);
    }
    sig[i] = s / 5;
  }
  const mean = sig.reduce((a, b) => a + b, 0) / S;
  const mag = (f: number) => { let re = 0, im = 0; for (let i = 0; i < S; i++) { const t = (i / S) * Math.PI * 2 * f; re += (sig[i] - mean) * Math.cos(t); im += (sig[i] - mean) * Math.sin(t); } return Math.hypot(re, im) / S; };
  const M: Record<number, number> = {};
  for (let f = 3; f <= 26; f++) M[f] = mag(f);
  let best = 5, bs = -1;
  for (let f = 4; f <= 12; f++) { const sc = M[f] + 0.35 * (M[2 * f] ?? 0); if (sc > bs) { bs = sc; best = f; } }
  const hi = Math.max(...[14, 15, 16, 18, 20, 22, 24].map((f) => M[f]));
  let style: WheelLook["style"] = "straight";
  let n = best;
  if (hi > M[best] * 1.25 && hi > 3) { style = "mesh"; n = 10; }
  else if (best >= 8 && best % 2 === 0 && M[best / 2] > M[best] * 0.55) { n = best / 2; style = "twin"; }
  else if (best <= 7 && M[best * 2] > M[best] * 0.7) style = "split";
  // finish colour: median of the face pixels (spokes + gaps that aren't background)
  const face = cols.filter(isFg).map((p) => [p[0], p[1], p[2], lumOf(p[0], p[1], p[2])]).sort((a, b) => a[3] - b[3]);
  if (!face.length) return null;
  const upper = face.slice(Math.floor(face.length * 0.45), Math.floor(face.length * 0.85)); // the spokes are the lit part
  const avg = [0, 1, 2].map((c) => Math.round(upper.reduce((a, p) => a + p[c], 0) / Math.max(1, upper.length)));
  const hex = `#${avg.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const conf = Math.min(1, bs / Math.max(1, mean * 0.08));
  return { n: Math.max(4, Math.min(12, n)), style, hex, lum: lumOf(avg[0], avg[1], avg[2]) / 255, conf };
}

export function wheelLook(url: string): Promise<WheelLook | null> {
  let p = memo.get(url);
  if (!p) {
    const key = `wl1|${url}`;
    try { const c = localStorage.getItem(key); if (c) { p = Promise.resolve(JSON.parse(c) as WheelLook | null); memo.set(url, p); return p; } } catch { /* no storage */ }
    p = analyse(url).catch(() => null).then((r) => { try { localStorage.setItem(key, JSON.stringify(r)); } catch { /* quota */ } return r; });
    memo.set(url, p);
  }
  return p;
}

export function useWheelLook(url?: string | null) {
  const [look, setLook] = useState<WheelLook | null>(null);
  useEffect(() => {
    let dead = false;
    setLook(null);
    if (!url) return;
    wheelLook(url).then((l) => !dead && setLook(l));
    return () => { dead = true; };
  }, [url]);
  return look;
}
