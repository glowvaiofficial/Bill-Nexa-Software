import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans, JetBrains_Mono, Bebas_Neue, Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import "./globals.css";
import { AppStateProvider } from "@/lib/store";
import { AppShell } from "@/components/layout/AppShell";
import { SITE_URL } from "@/lib/constants";

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

// The public site's own faces: Bricolage Grotesque for headings, Instrument Sans for reading text.
const head = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-head',
  display: 'swap',
});

const body = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const bebas = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-bebas',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bill Nexa — Restaurant POS for food outlets",
  description: "Counter billing, kitchen tickets, table QR ordering, stock and money tracking for restaurants, cafés and food outlets in India. Call +91 99127 99855",
  keywords: "restaurant billing software india, POS system restaurant, cafe billing app, thermal printer billing, restaurant management app",
  openGraph: {
    title: "Bill Nexa — Restaurant POS Software India",
    description: "Billing, kitchen tickets, table and online ordering, stock, cash, khata and staff control for food outlets. 7 days free.",
    url: SITE_URL,
    siteName: "Bill Nexa",
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} ${mono.variable} ${bebas.variable} ${head.variable} ${body.variable}`}>
      <body className="bg-white text-[#0A0A0A] antialiased font-jakarta">
        <AppStateProvider>
          <AppShell>{children}</AppShell>
        </AppStateProvider>
      </body>
    </html>
  );
}
