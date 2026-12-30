import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Mukta } from "next/font/google";
import { MotionConfig } from "motion/react";
import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { MandiProvider } from "@/lib/mandi-store";
import { LanguageProvider } from "@/lib/language";
import { Assistant } from "@/components/assistant";
import { ScrollManager } from "@/components/scroll-manager";

// One friendly sans-serif that covers both Latin and Devanagari.
const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "FreshCrate — which crate to sell first", template: "%s · FreshCrate" },
  description:
    "FreshCrate turns a colour-changing crate patch, time in stock and heat into a selling order: sell now, sell soon or can wait.",
};

export const viewport: Viewport = {
  themeColor: "#fbf7f0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mukta.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <MotionConfig reducedMotion="user">
          <LanguageProvider>
          <MandiProvider>
            <SiteHeader />
            <main id="main" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <SiteFooter />
            <Suspense fallback={null}>
              <ScrollManager />
            </Suspense>
            <Suspense fallback={null}>
              <Assistant />
            </Suspense>
          </MandiProvider>
          </LanguageProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
