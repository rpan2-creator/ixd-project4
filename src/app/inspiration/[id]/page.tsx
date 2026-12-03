import { notFound } from "next/navigation";
import { BUILDS } from "@/lib/inspiration";
import { BuildDetail } from "./BuildDetail";

export function generateStaticParams() {
  return BUILDS.map((b) => ({ id: b.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!BUILDS.some((b) => b.id === id)) notFound();
  return <BuildDetail id={id} />;
}
