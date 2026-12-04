"use client";
import dynamic from "next/dynamic";
const Shoot = dynamic(() => import("./Shoot").then((m) => m.Shoot), { ssr: false });
// Internal: renders every wheel face-on and stores the picture as its thumbnail.
export default function Thumbs() {
  return <div className="min-h-screen px-6 pt-28"><h1 className="font-display text-3xl">Wheel thumbnails</h1><Shoot /></div>;
}
