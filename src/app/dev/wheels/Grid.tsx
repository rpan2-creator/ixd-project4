"use client";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, OrbitControls } from "@react-three/drei";
import { WHEELS } from "@/lib/catalog";
import { Wheel3D } from "@/components/three/Wheel3D";

export function Grid({ rows, focus }: { rows: { id: string; wheel_id: string; glb_url: string; analysis?: { flip?: boolean } | null }[]; focus?: number }) {
  const cols = 5;
  if (focus !== undefined && rows[focus]) {
    const r = rows[focus];
    const w = WHEELS.find((x) => x.id === r.wheel_id)!;
    return (
      <Canvas key={r.id + String(r.analysis?.flip)} camera={{ position: [1.5, 0.15, 0.5], fov: 32 }}>
        <color attach="background" args={["#0b0c0f"]} />
        <Environment preset="studio" />
        <OrbitControls target={[0, 0, 0]} />
        <Wheel3D dia={19} design={w.design} finish={w.finishes[0]} caliper="#c0141b" bbk={false} rimModel={{ url: r.glb_url, flip: !!r.analysis?.flip }} />
      </Canvas>
    );
  }
  return (
    <Canvas camera={{ position: [9, 0, 0], fov: 32 }}>
      <color attach="background" args={["#0b0c0f"]} />
      <Environment preset="studio" />
      <OrbitControls target={[0, 0, 0]} />
      {rows.map((r, i) => {
        const w = WHEELS.find((x) => x.id === r.wheel_id);
        if (!w) return null;
        const y = 1.6 - Math.floor(i / cols) * 0.85;
        const z = -1.8 + (i % cols) * 0.9;
        return (
          <group key={r.id} position={[0, y, z]} rotation={[0, 0, 0]}>
            <Wheel3D dia={19} design={w.design} finish={w.finishes[0]} caliper="#c0141b" bbk={false} rimModel={{ url: r.glb_url, flip: !!r.analysis?.flip }} />
            <Html position={[0, -0.42, 0]} center>
              <div className="whitespace-nowrap text-[10px] text-white/70">#{i + 1} {w.brand} {w.model}</div>
            </Html>
          </group>
        );
      })}
    </Canvas>
  );
}
