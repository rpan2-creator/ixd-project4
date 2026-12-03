import { notFound } from "next/navigation";
import { CASES } from "@/lib/data";
import { CaseDetail } from "./CaseDetail";

export function generateStaticParams() {
  return CASES.map((c) => ({ id: c.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = CASES.find((x) => x.id === id);
  if (!c) notFound();
  return <CaseDetail id={c.id} />;
}
