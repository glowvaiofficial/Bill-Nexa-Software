"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowUpRight, Phone } from 'lucide-react';
import { SITE } from './siteConfig';
import { DesktopNav, MobileNav } from './MegaNav';
import { INDUSTRIES, FEATURES } from '@/lib/marketing/catalog';

// Text wordmark badge, used everywhere the old hfc_red_logo.png image was — that image had "HFC"
// baked into the picture itself, not editable text, so it couldn't be renamed. This renders the
// same circular badge treatment with "BN" in the site's own display face instead of an image file.
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center rounded-full bg-[#C8102E] text-white ring-1 ring-black/5"
      style={{ width: size, height: size }}
    >
      <span className="font-display tracking-tight" style={{ fontSize: size * 0.42 }}>BN</span>
    </span>
  );
}

const NAV = [
  { href: '/features', label: 'Features' },
  { href: '/printing', label: 'Printing' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
];

// `tone` is accepted for backward compatibility with existing call sites but no longer changes
// anything — every section of the site is a bright/light background now, so the header never
// needs a dark variant to sit on top of a dark hero.
export function SiteHeader({ tone }: { tone?: "light" | "dark" }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${scrolled ? "bg-[#F3EEE4]/95 backdrop-blur-md border-b border-[#17130F]/10" : "bg-[#F3EEE4]/80 backdrop-blur-sm"}`}>
      <div className="mx-auto max-w-[1320px] px-6 lg:px-12 h-[76px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <BrandMark size={40} />
          <span className="text-[#17130F] leading-none">
            <span className="block font-display text-[21px] tracking-tight">{SITE.name}</span>
            <span className="mt-1 block font-mono text-[9.5px] uppercase tracking-[0.22em] text-[#17130F]/55">Restaurant POS</span>
          </span>
        </Link>

        <DesktopNav />

        <div className="hidden lg:flex items-center gap-7">
          <Link href={SITE.appUrl} className="text-[14px] text-[#17130F] opacity-80 hover:opacity-100">Sign in</Link>
          <Link href={SITE.registerUrl} className="group inline-flex items-center gap-2 rounded-full bg-[#C8102E] pl-5 pr-2 py-2 text-[14px] text-white hover:bg-[#A50D24] transition-colors">
            Start free
            <span className="grid place-items-center w-7 h-7 rounded-full bg-white text-[#C8102E] group-hover:rotate-45 transition-transform"><ArrowUpRight className="w-4 h-4" /></span>
          </Link>
        </div>

        <button type="button" onClick={() => setOpen(!open)} className="lg:hidden text-[#17130F] p-2" aria-label="Toggle menu">
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden max-h-[calc(100vh-76px)] overflow-y-auto bg-[#F3EEE4] border-t border-[#17130F]/10 px-6 py-6">
          <MobileNav onNavigate={() => setOpen(false)} />
        </div>
      )}
    </header>
  );
}

// Real section anchors on /features — kept in one place so this list can never link to an id
// that doesn't actually exist on that page.
const SERVICES = [
  { id: 'billing', label: 'Counter billing' },
  { id: 'kitchen', label: 'Kitchen & KOT' },
  { id: 'qr', label: 'Table QR ordering' },
  { id: 'menu', label: 'Menu & AI photo import' },
  { id: 'stock', label: 'Stock & raw materials' },
  { id: 'money', label: 'Cash, khata & expenses' },
  { id: 'reports', label: 'Sales reports & exports' },
  { id: 'safety', label: 'Your data, safely' },
];

const PAGES = [
  { href: '/features', label: 'Features' },
  { href: '/industries', label: 'Industries' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/demo', label: 'Book a demo' },
  { href: '/hardware', label: 'Hardware' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/help', label: 'Help centre' },
  { href: '/faq', label: 'FAQ' },
  { href: '/printing', label: 'Printing setup' },
  { href: '/integrations', label: 'Integrations' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
  { href: '/careers', label: 'Careers' },
  { href: '/contact', label: 'Contact' },
  { href: '/security', label: 'Security' },
  { href: SITE.appUrl, label: 'Sign in' },
];

export function SiteFooter() {
  return (
    <footer className="w-full bg-gradient-to-br from-[#C8102E] via-[#E8553F] to-[#C8102E] text-white">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-12 pt-24 pb-10">
        <p className="font-display text-[clamp(40px,7vw,104px)] leading-[0.95] tracking-tight">
          Your growth, <em className="text-[#17130F]">our</em> responsibility.
        </p>

        <div className="mt-16 grid gap-10 border-t border-white/25 pt-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark size={44} />
              <span className="font-display text-xl tracking-tight">{SITE.name}<sup className="ml-0.5 text-[11px] align-super">™</sup></span>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-white/80">
              Billing, kitchen tickets, table ordering, stock and money tracking for food outlets across India. {SITE.budgetLine}
            </p>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">Pages</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[15px] lg:grid-cols-1">
              {PAGES.map((p) => (
                <li key={p.label}><Link href={p.href} className="text-white/85 hover:text-[#17130F] transition-colors">{p.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">Industries</p>
            <ul className="space-y-2.5 text-[15px]">
              {INDUSTRIES.slice(0, 7).map((i) => (
                <li key={i.slug}><Link href={`/industries/${i.slug}`} className="text-white/85 hover:text-[#17130F] transition-colors">{i.name}</Link></li>
              ))}
              <li><Link href="/industries" className="text-white/85 underline underline-offset-4 hover:text-[#17130F]">All industries</Link></li>
            </ul>
            <p className="pt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">Features</p>
            <ul className="space-y-2.5 text-[15px]">
              {FEATURES.slice(0, 7).map((f) => (
                <li key={f.slug}><Link href={`/features/${f.slug}`} className="text-white/85 hover:text-[#17130F] transition-colors">{f.name}</Link></li>
              ))}
              <li><Link href="/features" className="text-white/85 underline underline-offset-4 hover:text-[#17130F]">All features</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">Talk to us</p>
              <a href={SITE.phoneTel} className="flex items-center gap-2 text-[15px] text-white/85 hover:text-[#17130F] transition-colors"><Phone className="w-4 h-4" />{SITE.phoneDisplay}</a>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="block text-[15px] text-white/85 hover:text-[#17130F] transition-colors">WhatsApp support →</a>
            </div>
            {SITE.fssai && (
              <div className="space-y-1.5 text-[13px] text-white/60">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em]">FSSAI</p>
                <p>{SITE.fssai}</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-2 border-t border-white/25 pt-6 text-[12px] text-white/65 md:flex-row md:justify-between">
          <p>{SITE.name}™ is a trademark of {SITE.company}. © {new Date().getFullYear()} {SITE.company}. All rights reserved.</p>
          <p className="flex gap-5"><Link href="/privacy" className="hover:text-white">Privacy</Link><Link href="/terms" className="hover:text-white">Terms</Link><Link href="/refund-policy" className="hover:text-white">Refunds</Link><span>Made in India</span></p>
        </div>
      </div>
    </footer>
  );
}

export function PrimaryCTA({ children = 'Start free', href = SITE.registerUrl }: { children?: React.ReactNode; href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-3 rounded-full bg-[#C8102E] pl-7 pr-2 py-2 text-[15px] font-medium text-white hover:bg-[#A50D24] transition-colors">
      {children}
      <span className="grid place-items-center w-9 h-9 rounded-full bg-white text-[#C8102E] group-hover:rotate-45 transition-transform"><ArrowUpRight className="w-4 h-4" /></span>
    </Link>
  );
}

export function GhostCTA({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 border-b border-[#17130F] pb-1 text-[15px] text-[#17130F] hover:text-[#C8102E] hover:border-[#C8102E] transition-colors">
      {children} <ArrowUpRight className="w-4 h-4" />
    </Link>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#17130F]/60">
      <span className="h-px w-10 bg-[#C8102E]" />
      {children}
    </p>
  );
}

export function SectionNumber({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-baseline gap-4 border-t border-[#17130F]/20 pt-4 font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#17130F]/60">
      <span className="text-[#C8102E]">{n}</span>
      <span>{label}</span>
    </div>
  );
}

export function FloatingWhatsApp() {
  return (
    <a
      href={SITE.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${SITE.name} on WhatsApp`}
      className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full bg-[#16A34A] pl-4 pr-5 py-3 text-[13px] font-semibold text-white shadow-[0_18px_40px_-12px_rgba(22,163,74,0.7)] hover:bg-[#15803D] transition-colors"
    >
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      WhatsApp us
    </a>
  );
}
