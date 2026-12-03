import { notFound } from "next/navigation";
import { TIRES, WHEELS } from "@/lib/catalog";
import { PartDetail } from "./PartDetail";

export function generateStaticParams() {
  return [...WHEELS, ...TIRES].map((p) => ({ id: p.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (![...WHEELS, ...TIRES].some((p) => p.id === id)) notFound();
  return <PartDetail id={id} />;
}
