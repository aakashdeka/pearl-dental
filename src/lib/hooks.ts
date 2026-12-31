"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
export function useMedia(query: string) {
  return React.useSyncExternalStore(
    (cb) => { const m = window.matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(query).matches, () => false,
  );
}
/** State kept in the address bar, so tabs and filters survive refresh and can be linked to. */
export function useQueryState(key: string, fallback: string) {
  const sp = useSearchParams(), path = usePathname(), router = useRouter();
  const set = (v: string) => { const q = new URLSearchParams(sp); if (v === fallback) q.delete(key); else q.set(key, v); router.replace(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }); };
  return [sp.get(key) ?? fallback, set] as const;
}
/** The record a page is showing. It is in the query string, not the path, so a static host can serve records created after the build. */
export function useRecordId() { return useSearchParams().get("id") ?? ""; }
