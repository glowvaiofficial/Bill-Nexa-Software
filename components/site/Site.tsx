"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight, Phone, MessageCircle } from 'lucide-react';
import { SITE } from './siteConfig';
import { DesktopNav, MobileNav } from './MegaNav';
import { INDUSTRIES, FEATURES, PLAN } from '@/lib/marketing/catalog';

// The Bill Nexa mark: a rounded square holding an "N" drawn as one connected line, with a gold node at its top corner.
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Bill Nexa" className="shrink-0">
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#3347FF" stroke="#0B1026" strokeWidth="3" />
      <path d="M15 33V15l18 18V15" fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="33" cy="15" r="4.2" fill="#FFB81C" stroke="#0B1026" strokeWidth="2.2" />
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-head text-[22px] font-extrabold leading-none tracking-[-0.04em] ${className}`}>
      Bill <span className="text-nx-blue">Nexa</span>
    </span>
  );
}

// The home page passes tone="light" for a plain white bar without the offer strip. Every other page gets the full header.
export function SiteHeader({ tone }: { tone?: "light" | "dark" }) {
  const plain = tone === 'light';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="fixed inset-x-0 top-0 z-50" style={plain ? { '--nav-b': '74px' } as React.CSSProperties : undefined}>
      {!plain && <div className="nx-dark flex h-9 items-center justify-center gap-3 px-4 text-[12.5px] font-semibold">
        <span className="hidden h-1.5 w-1.5 rounded-full bg-nx-gold sm:inline-block" />
        <span className="truncate"><span className="text-nx-gold">{PLAN.trialDays} days free</span> for every feature · no card · ₹{PLAN.monthly}/month after</span>
        <Link href={SITE.registerUrl} className="hidden items-center gap-1 text-white underline underline-offset-4 hover:text-nx-gold sm:inline-flex">Start now <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>}
      <header className={`${plain ? 'bg-white' : 'border-b-[1.5px] border-nx-ink bg-white/95 backdrop-blur-md'} transition-shadow ${scrolled ? 'shadow-[0_6px_0_-2px_rgba(11,16,38,0.08)]' : ''}`}>
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-6 px-5 lg:px-10">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Bill Nexa home">
            <BrandMark size={38} />
            <Wordmark />
          </Link>

          <DesktopNav />

          <div className="hidden items-center gap-3 lg:flex">
            <Link href={SITE.appUrl} className="rounded-lg px-3 py-2 text-[14.5px] font-semibold text-nx-ink hover:bg-nx-blue-tint">Sign in</Link>
            <Link href={SITE.registerUrl} className="nx-btn nx-btn-primary nx-btn-sm">Start free <ArrowRight className="h-4 w-4" /></Link>
          </div>

          <button type="button" onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-white lg:hidden" aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="max-h-[calc(100vh-104px)] overflow-y-auto border-t-[1.5px] border-nx-ink bg-white px-5 py-5 lg:hidden">
            <MobileNav onNavigate={() => setOpen(false)} />
          </div>
        )}
      </header>
    </div>
  );
}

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

export function SiteFooter({ cta = true }: { cta?: boolean }) {
  const col = 'font-head text-[15px] font-bold text-nx-gold';
  const link = 'text-[14.5px] text-white/75 transition-colors hover:text-white hover:underline underline-offset-4';
  return (
    <footer className="nx-dark relative mt-8 overflow-hidden">
      <div className="mx-auto max-w-[1280px] px-5 pt-20 lg:px-10">
        {/* call to action */}
        {cta && <div className="nx-blue-bg nx-gridbg-dark relative -mb-2 flex flex-col items-start justify-between gap-8 rounded-[24px] border-[1.5px] border-white/80 p-8 shadow-[0_8px_0_#FFB81C] md:flex-row md:items-center md:p-12">
          <div>
            <p className="font-head text-[clamp(30px,4vw,52px)] font-extrabold leading-[1] tracking-[-0.04em]">Your first bill is <span className="text-nx-gold">seven days free</span>.</p>
            <p className="mt-3 max-w-[520px] text-[16px] text-white/80">No card. No installation. Sign in with Google and load your menu from a photo.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={SITE.registerUrl} className="nx-btn nx-btn-gold">Start free <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/demo" className="nx-btn nx-btn-light">Book a demo</Link>
          </div>
        </div>}

        <div className={`${cta ? 'mt-16' : 'mt-0'} grid gap-12 sm:grid-cols-2 lg:grid-cols-12`}>
          <div className="space-y-5 lg:col-span-4">
            <div className="flex items-center gap-3">
              <BrandMark size={44} />
              <span className="font-head text-[24px] font-extrabold tracking-[-0.04em]">Bill <span className="text-nx-gold">Nexa</span><sup className="ml-0.5 align-super text-[10px] font-semibold text-white/60">™</sup></span>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-white/70">
              Billing, kitchen tickets, table ordering, stock and money tracking for food outlets across India. {SITE.budgetLine}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a href={SITE.phoneTel} className="nx-chip"><Phone className="h-4 w-4" />{SITE.phoneDisplay}</a>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="nx-chip"><MessageCircle className="h-4 w-4 text-nx-mint" />WhatsApp</a>
            </div>
            {SITE.fssai && <p className="text-[13px] text-white/55">FSSAI {SITE.fssai}</p>}
          </div>

          <div className="space-y-4 lg:col-span-3">
            <p className={col}>Explore</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
              {PAGES.map((p) => <li key={p.label}><Link href={p.href} className={link}>{p.label}</Link></li>)}
            </ul>
          </div>

          <div className="space-y-4 lg:col-span-2">
            <p className={col}>Industries</p>
            <ul className="space-y-2.5">
              {INDUSTRIES.slice(0, 7).map((i) => <li key={i.slug}><Link href={`/industries/${i.slug}`} className={link}>{i.name}</Link></li>)}
              <li><Link href="/industries" className="text-[14.5px] font-semibold text-nx-gold hover:underline">All industries →</Link></li>
            </ul>
          </div>

          <div className="space-y-4 lg:col-span-3">
            <p className={col}>Features</p>
            <ul className="space-y-2.5">
              {FEATURES.slice(0, 7).map((f) => <li key={f.slug}><Link href={`/features/${f.slug}`} className={link}>{f.name}</Link></li>)}
              <li><Link href="/features" className="text-[14.5px] font-semibold text-nx-gold hover:underline">All features →</Link></li>
            </ul>
          </div>
        </div>

        <p aria-hidden="true" className="nx-stroke-text mt-16 select-none text-center font-head text-[clamp(64px,17vw,250px)] font-extrabold leading-[0.8] tracking-[-0.06em]">BILL NEXA</p>

        <div className="flex flex-col gap-3 border-t border-white/15 py-6 text-[12.5px] text-white/60 md:flex-row md:justify-between">
          <p>{SITE.name}™ is a trademark of {SITE.company}. © {new Date().getFullYear()} {SITE.company}. All rights reserved.</p>
          <p className="flex flex-wrap gap-5"><Link href="/privacy" className="hover:text-white">Privacy</Link><Link href="/terms" className="hover:text-white">Terms</Link><Link href="/refund-policy" className="hover:text-white">Refunds</Link><span>Made in India</span></p>
        </div>
      </div>
    </footer>
  );
}

export function PrimaryCTA({ children = 'Start free', href = SITE.registerUrl }: { children?: React.ReactNode; href?: string }) {
  return (
    <Link href={href} className="nx-btn nx-btn-primary">
      {children}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function GhostCTA({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 text-[15px] font-bold text-nx-ink underline decoration-nx-gold decoration-[3px] underline-offset-[6px] transition-colors hover:text-nx-blue">
      {children} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="nx-kicker">{children}</p>;
}

export function SectionNumber({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-center gap-3 border-b-[1.5px] border-nx-ink pb-3">
      <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-nx-ink px-1.5 font-head text-[13px] font-bold text-nx-gold">{n}</span>
      <span className="font-head text-[17px] font-bold tracking-[-0.02em]">{label}</span>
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
      className="nx-btn fixed bottom-5 right-5 z-50 !gap-2 !bg-nx-mint !px-4 !py-3 !text-[14px] text-nx-ink sm:bottom-6 sm:right-6"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp us</span>
    </a>
  );
}
