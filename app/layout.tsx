import type { Metadata, Viewport } from "next";
import { Baloo_2, Baloo_Tamma_2 } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// One type family drawn for all three scripts, so the languages look related.
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--baloo", display: "swap" });
const tamma = Baloo_Tamma_2({ subsets: ["kannada"], variable: "--tamma", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Padhao: tonight, she's the teacher",
  description: "A voice coach for parents who can't read, so they can help their child understand a page of a book.",
};
export const viewport: Viewport = { themeColor: "#1d3f94", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${tamma.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
