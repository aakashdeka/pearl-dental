import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-xl font-semibold">This page does not exist</h1>
      <p className="text-muted">The link may be old or mistyped.</p>
      <Link href="/dashboard" className="mt-3 rounded-lg bg-teal-600 px-4 py-2.5 font-medium text-white hover:bg-teal-700">Go to dashboard</Link>
    </main>
  );
}
