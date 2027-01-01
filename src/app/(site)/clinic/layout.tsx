import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
export const metadata: Metadata = { title: { absolute: "Pearl Dental Care, Chennai" }, description: "Request an appointment or message the clinic. Demonstration site for a fictional clinic." };
export default function SiteLayout({ children }: { children: React.ReactNode }) { return <SiteShell>{children}</SiteShell>; }
