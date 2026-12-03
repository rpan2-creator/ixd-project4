import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PARTS } from "@/lib/data";
import { PartDetail } from "./PartDetail";

export function generateStaticParams() {
  return PARTS.map((p) => ({ id: p.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!PARTS.some((p) => p.id === id)) notFound();
  return (
    <Suspense>
      <PartDetail id={id} />
    </Suspense>
  );
}
