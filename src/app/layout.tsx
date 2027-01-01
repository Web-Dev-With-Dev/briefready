import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, Inter, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import AmbientAirBackground from "@/components/AmbientAirBackground";
import CursorBlurLine from "@/components/CursorBlurLine";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif-accent",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BriefReady — Project brief builder",
  description:
    "Review a client request against its original wording, edit the project brief, and copy the questions you still need answered.",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const hasTurnstile = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  );
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${instrumentSerif.variable} ${inter.variable}`}
    >
      <body>
        <AmbientAirBackground />
        <CursorBlurLine />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#0B57D0] focus:shadow-md"
        >
          Skip to main content
        </a>
        {children}
        {hasTurnstile && (
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
