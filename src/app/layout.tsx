import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { ConfirmHost, TipProvider } from "@/components/ui/base";
import { Hydrate } from "@/components/layout/hydrate";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Pearl Dental – Clinic Management System", template: "%s · Pearl Dental" },
  description: "Practice management for Pearl Dental Care, Chennai. Demonstration environment with fictional data.",
};
export const viewport: Viewport = { themeColor: "#0c2a38" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <Hydrate />
        <TipProvider>{children}</TipProvider>
        <ConfirmHost />
        <Toaster position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: "inherit", borderRadius: 12 } }} />
      </body>
    </html>
  );
}
