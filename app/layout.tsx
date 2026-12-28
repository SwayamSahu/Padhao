import type { Metadata, Viewport } from "next";
import {
  Baloo_2, Baloo_Bhai_2, Baloo_Bhaina_2, Baloo_Chettan_2, Baloo_Da_2, Baloo_Paaji_2, Baloo_Tamma_2, Baloo_Tammudu_2, Baloo_Thambi_2,
} from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// One type family drawn for every script, so the languages look related.
// Only the first is preloaded; a phone fetches another when its script appears.
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--baloo", display: "swap" });
const tamma = Baloo_Tamma_2({ subsets: ["kannada"], variable: "--tamma", display: "swap", preload: false });
const da = Baloo_Da_2({ subsets: ["bengali"], variable: "--da", display: "swap", preload: false });
const thambi = Baloo_Thambi_2({ subsets: ["tamil"], variable: "--thambi", display: "swap", preload: false });
const tammudu = Baloo_Tammudu_2({ subsets: ["telugu"], variable: "--tammudu", display: "swap", preload: false });
const bhai = Baloo_Bhai_2({ subsets: ["gujarati"], variable: "--bhai", display: "swap", preload: false });
const chettan = Baloo_Chettan_2({ subsets: ["malayalam"], variable: "--chettan", display: "swap", preload: false });
const paaji = Baloo_Paaji_2({ subsets: ["gurmukhi"], variable: "--paaji", display: "swap", preload: false });
const bhaina = Baloo_Bhaina_2({ subsets: ["oriya"], variable: "--bhaina", display: "swap", preload: false });
const fonts = [baloo, tamma, da, thambi, tammudu, bhai, chettan, paaji, bhaina].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Padhao: tonight, she's the teacher",
  description: "A voice coach for parents who can't read, so they can help their child understand a page of a book.",
};
export const viewport: Viewport = { themeColor: "#1d3f94", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts} suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
