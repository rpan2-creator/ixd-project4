import Link from "next/link";
export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center text-center">
      <div className="font-display text-7xl">404</div>
      <p className="mt-3 text-muted">This page doesn&apos;t exist — the build may have been removed.</p>
      <Link href="/" className="mt-6 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black">Back home</Link>
    </div>
  );
}
