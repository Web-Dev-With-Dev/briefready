import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Figtree, Source_Serif_4 } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const sans = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const quote = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-quote",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BriefReady — Project brief builder",
  description:
    "Review a client request against its original wording, edit the project brief, and copy the questions you still need answered.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const hasTurnstile = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  );
  return (
    <html lang="en" className={`${sans.variable} ${quote.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-green focus:shadow-soft"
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
