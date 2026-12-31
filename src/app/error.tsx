"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-xl font-semibold">This page could not be shown</h1>
      <p className="max-w-sm text-muted">Your saved data is safe. Try again, or go back to the dashboard.</p>
      <div className="mt-3 flex gap-2">
        <button onClick={reset} className="rounded-lg bg-teal-600 px-4 py-2.5 font-medium text-white hover:bg-teal-700">Try again</button>
        <Link href="/dashboard" className="rounded-lg border bg-white px-4 py-2.5 font-medium text-ink">Dashboard</Link>
      </div>
    </main>
  );
}
