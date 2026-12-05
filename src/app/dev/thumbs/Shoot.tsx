"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { WHEELS } from "@/lib/catalog";
import { Wheel3D } from "@/components/three/Wheel3D";
import { useWheelModels } from "@/components/three/WheelRim";

// Renders on a timer instead of requestAnimationFrame, so it also works while the tab is in the background.
function Snap({ onGl }: { onGl: (c: HTMLCanvasElement) => void }) {
  const { gl, advance } = useThree();
  useEffect(() => { onGl(gl.domElement); }, [gl, onGl]);
  useEffect(() => {
    const t = setInterval(() => advance(performance.now() / 1000), 250);
    return () => clearInterval(t);
  }, [advance]);
  return null;
}

export function Shoot() {
  const models = useWheelModels();
  const [i, setI] = useState(-1);
  const [log, setLog] = useState<string[]>([]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const w = WHEELS[i];
  useEffect(() => {
    if (i < 0 || !w) return;
    const m = models[w.id];
    const t = setTimeout(async () => {
      const png = (canvas.current ?? document.querySelector("canvas"))?.toDataURL("image/png");
      const r = png ? await fetch("/api/thumbs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: w.id, png }) }).then((x) => x.json()).catch((e) => ({ error: String(e) })) : { error: "no canvas" };
      setLog((l) => [...l, `${w.id}: ${r.ok ? "ok" : r.error}`]);
      (window as unknown as { __thumbs: string[] }).__thumbs = [...((window as unknown as { __thumbs?: string[] }).__thumbs ?? []), `${w.id}: ${r.ok ? "ok" : r.error}`];
      setI(i + 1);
    }, m ? 14000 : 2500);
    return () => clearTimeout(t);
  }, [i, w, models]);
  useEffect(() => { if (i >= WHEELS.length) (window as unknown as { __thumbsDone: boolean }).__thumbsDone = true; }, [i]);
  const m = w ? models[w.id] : undefined;
  return (
    <div className="mt-6 flex gap-6">
      <div className="h-[384px] w-[384px] rounded-2xl border border-line">
        <Canvas frameloop="never" dpr={1} gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }} camera={{ position: [2.6, 0.04, 0.22], fov: 17 }}>
          <Snap onGl={(c) => (canvas.current = c)} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[3, 3, 2]} intensity={1.6} />
          <Environment resolution={256} frames={1}>
            <color attach="background" args={["#8f9097"]} />
            <Lightformer form="rect" intensity={5} position={[4, 4, 2]} scale={[6, 6, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3} position={[4, -3, -3]} scale={[5, 2, 1]} target={[0, 0, 0]} />
            <Lightformer form="ring" intensity={4} position={[5, 0, 0]} scale={3} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2} position={[2, 0, 5]} scale={[3, 6, 1]} target={[0, 0, 0]} />
          </Environment>
          <Suspense fallback={null}>{w && <Wheel3D key={w.id} dia={19} design={w.design} finish={w.finishes[0]} caliper="#55585e" bbk={false} rimModel={m ? { url: m.glb_url, flip: !!m.analysis?.flip } : undefined} />}</Suspense>
        </Canvas>
      </div>
      <div className="text-xs">
        <button id="go" onClick={() => setI(0)} className="rounded-full bg-accent px-4 py-2 text-black">Shoot all ({WHEELS.length})</button>
        <div className="mt-3">{i >= 0 ? `${Math.min(i, WHEELS.length)}/${WHEELS.length}` : "idle"} {w ? w.id : ""}</div>
        <pre className="mt-3 max-h-[300px] overflow-auto text-muted">{log.join("\n")}</pre>
      </div>
    </div>
  );
}
