"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LMap, Marker } from "leaflet";

export type Pin = { id: string; lat: number; lon: number; label: string; n: number };

/** Free dark map (OpenStreetMap data, CARTO tiles) with numbered pins. */
export function ShopMap({ center, pins, active, onPick }: { center: [number, number]; pins: Pin[]; active?: string | null; onPick?: (id: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const marks = useRef<Record<string, Marker>>({});
  const L = useRef<typeof import("leaflet") | null>(null);

  useEffect(() => {
    let dead = false;
    (async () => {
      const mod = await import("leaflet");
      if (dead || !el.current || map.current) return;
      L.current = mod;
      const m = mod.map(el.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false }).setView(center, 11);
      mod.control.zoom({ position: "bottomright" }).addTo(m);
      mod.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 19, subdomains: "abcd", attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/">CARTO</a>' }).addTo(m);
      map.current = m;
      draw();
    })();
    return () => { dead = true; map.current?.remove(); map.current = null; marks.current = {}; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = () => {
    const mod = L.current, m = map.current;
    if (!mod || !m) return;
    Object.values(marks.current).forEach((k) => k.remove());
    marks.current = {};
    const pts: [number, number][] = [center];
    for (const p of pins) {
      const on = p.id === active;
      const icon = mod.divIcon({ className: "", iconSize: [28, 28], iconAnchor: [14, 14], html: `<div style="width:28px;height:28px;border-radius:999px;display:flex;align-items:center;justify-content:center;font:600 11px/1 system-ui;background:${on ? "#ff5a1f" : "#16161a"};color:${on ? "#000" : "#fff"};border:1.5px solid ${on ? "#ff5a1f" : "rgba(255,255,255,.55)"};box-shadow:0 4px 14px rgba(0,0,0,.5)">${p.n}</div>` });
      const k = mod.marker([p.lat, p.lon], { icon, title: p.label, zIndexOffset: on ? 1000 : 0 }).addTo(m);
      k.on("click", () => onPick?.(p.id));
      marks.current[p.id] = k;
      pts.push([p.lat, p.lon]);
    }
    const you = mod.circleMarker(center, { radius: 6, color: "#fff", weight: 2, fillColor: "#3b82f6", fillOpacity: 1 }).addTo(m);
    marks.current.__you = you as unknown as Marker;
    if (pts.length > 1) m.fitBounds(mod.latLngBounds(pts), { padding: [36, 36], maxZoom: 13 });
    else m.setView(center, 11);
  };

  useEffect(draw, [pins.map((p) => p.id).join(), center[0], center[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!active || !map.current) return;
    draw();
    const p = pins.find((x) => x.id === active);
    if (p) map.current.panTo([p.lat, p.lon], { animate: true });
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="h-full w-full bg-[#0e0e10]" />;
}
