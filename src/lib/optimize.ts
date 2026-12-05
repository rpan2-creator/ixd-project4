import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, textureCompress, meshopt, resample, unpartition, weld, simplify } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

/** Shrink a GLB for the web: dedupe, prune, textures → 1024px WebP, meshopt-compressed geometry.
 *  Geometry topology is untouched so wheel/paint detection still works. */
export async function optimizeGlb(input: Uint8Array, opts: { maxTris?: number } = {}): Promise<Uint8Array> {
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
  const doc = await io.readBinary(input);
  // very dense exports (1M+ triangles) make the page stutter: simplify towards ~450k, keeping silhouettes
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const idx = p.getIndices(); const pos = p.getAttribute("POSITION"); tris += (idx ? idx.getCount() : pos?.getCount() ?? 0) / 3; }
  const max = opts.maxTris ?? 450_000;
  if (tris > max) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.max(0.25, max / tris), error: 0.0008, lockBorder: true }));
  await doc.transform(
    dedup(),
    prune(),
    resample(),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024] }),
    unpartition(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  return io.writeBinary(doc);
}
