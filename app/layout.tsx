import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans, JetBrains_Mono, Bebas_Neue } from 'next/font/google';
import "./globals.css";
import { AppStateProvider } from "@/lib/store";
import { AppShell } from "@/components/layout/AppShell";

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

const bebas = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-bebas',
  display: 'swap',
});

export const metadata: Metadata = {
  // The actual Vercel hosting URL/domain is left as-is — renaming the brand name doesn't rename
  // where the app is actually deployed, and pointing this at a URL that doesn't exist would break
  // Open Graph link previews.
  metadataBase: new URL('https://vyaparadeepam.in'),
  title: "Vyapar Deepam — Restaurant POS for food outlets",
  description: "Counter billing, kitchen tickets, table QR ordering, stock and money tracking for restaurants, cafés and food outlets in India. Call +91 99127 99855",
  keywords: "restaurant billing software india, POS system restaurant, cafe billing app, thermal printer billing, restaurant management app",
  // The favicon/OG image still points at the old logo file (hfc_red_logo.png) — it has "HFC"
  // baked into the picture itself, not editable text, so it can't be renamed without a new image
  // asset. Everywhere else in the app uses the text wordmark (BrandMark) instead of this file.
  icons: {
    icon: "/hfc_red_logo.png",
    apple: "/hfc_red_logo.png",
  },
  openGraph: {
    title: "Vyapar Deepam — Restaurant POS Software India",
    description: "Billing, kitchen tickets, table and online ordering, stock, cash, khata and staff control for food outlets. 7 days free.",
    url: "https://vyaparadeepam.in",
    siteName: "Vyapar Deepam",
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
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} ${mono.variable} ${bebas.variable}`}>
      <head>
        <link rel="icon" href="/hfc_red_logo.png" />
        <link rel="apple-touch-icon" href="/hfc_red_logo.png" />
      </head>
      <body className="bg-white text-[#0A0A0A] antialiased font-jakarta">
        <AppStateProvider>
          <AppShell>{children}</AppShell>
        </AppStateProvider>
      </body>
    </html>
  );
}
