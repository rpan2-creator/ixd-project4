// Assets lifted from games keep tell-tale names (CSR2_, Forza "Reward…", FH5, NFS …) in their materials / nodes.
export const GAME_RE = /(csr2|csr_|forza|reward(recycled)?|fh[345]_|gt7|gtsport|nfs_|needforspeed|assetto|thecrew|asphalt9|_mtl_ext_|carx)/i;
export function glbNames(buf: Uint8Array): string {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.length < 20 || dv.getUint32(0, true) !== 0x46546c67) return "";
  const len = dv.getUint32(12, true);
  try {
    const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + Math.min(len, buf.length - 20))));
    return [...(json.materials ?? []).map((m: { name?: string }) => m.name ?? ""), ...(json.nodes ?? []).slice(0, 400).map((n: { name?: string }) => n.name ?? "")].join(" ");
  } catch {
    return "";
  }
}
export const gameMarker = (buf: Uint8Array) => glbNames(buf).match(GAME_RE)?.[0] ?? null;
