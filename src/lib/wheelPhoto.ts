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
  // a studio cut-out has the same colour in every corner; a lifestyle photo (car, stairs…) does not
  if (cs.some((p) => Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 45)) return null;
  const isFg = (p: number[]) => Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 54;
  let x0 = N, x1 = 0, y0 = N, y1 = 0, cnt = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (isFg(px(x, y))) { cnt++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (cnt < 1500 || x1 - x0 < 60 || y1 - y0 < 60) return null;
  const cy = (y0 + y1) / 2;
  const ry0 = (y1 - y0) / 2;
  if ((x1 - x0) / (y1 - y0) < 0.35) return null; // edge-on side view
  const S = 360;
  const read = (cx: number, cy: number, rx: number, ry: number, radii: number[]) => {
    const sig = new Float64Array(S);
    for (let i = 0; i < S; i++) {
      const t = (i / S) * Math.PI * 2;
      let s = 0;
      for (const r of radii) { const p = px(cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r); s += lumOf(p[0], p[1], p[2]); }
      sig[i] = s / radii.length;
    }
    const mean = sig.reduce((a, b) => a + b, 0) / S;
    const M: number[] = [];
    for (let f = 0; f <= 26; f++) {
      if (f < 1) { M.push(0); continue; }
      let re = 0, im = 0;
      for (let i = 0; i < S; i++) { const t = (i / S) * Math.PI * 2 * f; re += (sig[i] - mean) * Math.cos(t); im += (sig[i] - mean) * Math.sin(t); }
      M.push(Math.hypot(re, im) / S);
    }
    return { M, mean };
  };
  // Product shots are usually 3/4 views: the face is an ellipse at one end of the silhouette, the barrel
  // trails behind it. Search for the face ellipse that makes the spoke pattern most periodic.
  const radii = [0.46, 0.53, 0.6, 0.67, 0.74];
  let best: { cx: number; cy: number; rx: number; ry: number; M: number[]; mean: number; sc: number } | null = null;
  for (const side of [1, -1]) {
    for (let q = 0.3; q <= 1.0001; q += 0.03) for (const dy of [-0.04, 0, 0.04]) {
      const rxf = ry0 * q;
      const cx = side === 1 ? x1 - rxf : x0 + rxf;
      const cyy = cy + dy * ry0;
      if (cx - rxf < x0 - 2 || cx + rxf > x1 + 2) continue;
      let ry = ry0;
      let rx = rxf;
      // a tyre is a dark outer band: read the rim inside it
      const outer = (() => { let s = 0; for (let a2 = 0; a2 < 48; a2++) { const t = (a2 / 48) * Math.PI * 2; const p = px(cx + Math.cos(t) * rx * 0.93, cyy + Math.sin(t) * ry * 0.93); s += lumOf(p[0], p[1], p[2]); } return s / 48; })();
      if (outer < 50) { rx *= 0.74; ry *= 0.74; }
      const { M, mean } = read(cx, cyy, rx, ry, radii);
      const tot = M.slice(1).reduce((a2, b2) => a2 + b2, 0) || 1;
      const peak = Math.max(...[5, 6, 7, 8, 9, 10, 12].map((f) => M[f] + 0.5 * (M[2 * f] ?? 0)));
      const sc = peak / tot;
      if (!best || sc > best.sc) best = { cx, cy: cyy, rx, ry, M, mean, sc };
    }
  }
  if (!best) return null;
  const { M } = best;
  let n = 5, bs = -1;
  for (const f of [5, 6, 7, 8, 9, 10, 12]) { const sc = M[f] + 0.3 * (M[2 * f] ?? 0); if (sc > bs) { bs = sc; n = f; } }
  const hi = Math.max(...[14, 15, 16, 18, 20, 22, 24].map((f) => M[f]));
  let style: WheelLook["style"] = "straight";
  if (hi > M[n] * 1.25 && hi > 3) { style = "mesh"; n = 10; }
  else if (n >= 8 && n % 2 === 0 && M[n / 2] > M[n] * 0.55) { n = n / 2; style = "twin"; }
  else if (n <= 7 && M[n * 2] > M[n] * 0.45) style = "split";
  const cols: number[][] = [];
  for (let i = 0; i < 180; i++) { const t = (i / 180) * Math.PI * 2; for (const r of [0.45, 0.6, 0.75]) cols.push(px(best.cx + Math.cos(t) * best.rx * r, best.cy + Math.sin(t) * best.ry * r)); }
  // finish colour: median of the face pixels (spokes + gaps that aren't background)
  const face = cols.filter(isFg).map((p) => [p[0], p[1], p[2], lumOf(p[0], p[1], p[2])]).sort((a, b) => a[3] - b[3]);
  if (!face.length) return null;
  const upper = face.slice(Math.floor(face.length * 0.45), Math.floor(face.length * 0.85)); // the spokes are the lit part
  const avg = [0, 1, 2].map((c) => Math.round(upper.reduce((a, p) => a + p[c], 0) / Math.max(1, upper.length)));
  const hex = `#${avg.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const conf = Math.min(1, best.sc * 4);
  return { n: Math.max(4, Math.min(12, n)), style, hex, lum: lumOf(avg[0], avg[1], avg[2]) / 255, conf };
}

export function wheelLook(url: string): Promise<WheelLook | null> {
  let p = memo.get(url);
  if (!p) {
    const key = `wl3|${url}`;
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

if (typeof window !== "undefined") (window as unknown as { __wheelLook?: (u: string) => Promise<WheelLook | null> }).__wheelLook = (u: string) => analyse(u);

/** what the product name says beats what the pixels suggest */
export function withNameHints(l: WheelLook | null, name?: string): WheelLook | null {
  if (!name) return l;
  const n = name.toLowerCase();
  const num = Number(n.match(/\b(\d{1,2})[- ]?spoke/)?.[1] ?? 0);
  const split = /split|y-spoke|\by spoke|twin|double[- ]spoke/.test(n);
  const mesh = /mesh|\bbbs\b.*\b(rs|lm|ci-r|ch-r)\b|cross[- ]spoke/.test(n);
  if (!l && !num && !split && !mesh) return null;
  const base: WheelLook = l ?? { n: 5, style: "straight", hex: "#8a8d93", lum: 0.55, conf: 1 };
  return { ...base, n: num >= 4 && num <= 12 ? num : base.n, style: mesh ? "mesh" : split ? "split" : base.style, conf: Math.max(base.conf, num || split || mesh ? 1 : 0) };
}
