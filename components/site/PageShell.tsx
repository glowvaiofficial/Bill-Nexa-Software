import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronRight } from 'lucide-react';
import { SiteHeader, SiteFooter, PrimaryCTA, GhostCTA, Eyebrow, FloatingWhatsApp } from './Site';
import { siteStyles } from './siteConfig';
import { Art } from './Art';
import { Shot } from './Shot';
import type { ShotName } from '@/lib/marketing/shots';
import type { Fact, QA, Section } from '@/lib/marketing/catalog';
import { PLAN } from '@/lib/marketing/catalog';
import { SITE_URL } from '@/lib/constants';

// Shared frame for the public pages: header, footer, WhatsApp button and the site's own styling.
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#F3EEE4] text-[#17130F] font-sans antialiased selection:bg-[#C8102E] selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: siteStyles }} />
      <SiteHeader />
      {children}
      <SiteFooter />
      <FloatingWhatsApp />
    </main>
  );
}

// Structured data for search engines.
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-[13px] text-[#17130F]/55">
        {items.map((it, i) => (
          <span key={it.label} className="inline-flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
            {it.href ? <Link href={it.href} className="hover:text-[#C8102E]">{it.label}</Link> : <span className="text-[#17130F]/80">{it.label}</span>}
          </span>
        ))}
      </nav>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, ...(it.href ? { item: `${SITE_URL}${it.href}` } : {}) })),
      }} />
    </>
  );
}

// The top of an inner page: a heading and a line of text on the left, a screenshot or picture on the right.
export function PageHero({
  eyebrow, title, intro, artSlug, artLabel, shot, primary = 'Start free', secondary, crumbs, children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  artSlug: string;
  artLabel: string;
  shot?: ShotName;
  primary?: string;
  secondary?: { href: string; label: string };
  crumbs?: { label: string; href?: string }[];
  children?: React.ReactNode;
}) {
  return (
    <section className="pt-[124px]">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-6 lg:grid-cols-[1fr_1.05fr] lg:px-12">
        <div className="hfc-rise min-w-0">
          {crumbs && <Breadcrumbs items={crumbs} />}
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-8 font-display text-[clamp(40px,5.4vw,84px)] leading-[0.97] tracking-[-0.02em]">{title}</h1>
          <p className="mt-8 max-w-[560px] text-[18px] leading-[1.6] text-[#17130F]/75">{intro}</p>
          <div className="mt-10 flex flex-wrap items-center gap-7">
            <PrimaryCTA>{primary}</PrimaryCTA>
            {secondary && <GhostCTA href={secondary.href}>{secondary.label}</GhostCTA>}
          </div>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#17130F]/50">{PLAN.trialDays} days free · No card needed · ₹{PLAN.monthly}/month after</p>
          {children}
        </div>
        <div className="hfc-rise min-w-0" style={{ animationDelay: '160ms' }}>
          {shot ? <Shot name={shot} preload sizes="(min-width: 1024px) 52vw, 100vw" /> : <Art slug={artSlug} label={artLabel} />}
        </div>
      </div>
    </section>
  );
}

export function Band({ children, tone = 'plain', id }: { children: React.ReactNode; tone?: 'plain' | 'paper' | 'dark'; id?: string }) {
  const bg = tone === 'dark' ? 'bg-[#17130F] text-white' : tone === 'paper' ? 'bg-[#FBF8F2]' : '';
  return (
    <section id={id} className={`mt-24 py-20 ${bg}`}>
      <div className="mx-auto max-w-[1320px] px-6 lg:px-12">{children}</div>
    </section>
  );
}

export function SectionTitle({ kicker, title, intro }: { kicker?: string; title: string; intro?: string }) {
  return (
    <div className="max-w-[760px]">
      {kicker && <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-inherit opacity-60">{kicker}</p>}
      <h2 className="mt-3 font-display text-[clamp(32px,4vw,56px)] leading-[1.02] tracking-[-0.015em]">{title}</h2>
      {intro && <p className="mt-5 text-[17px] leading-[1.6] text-inherit opacity-75">{intro}</p>}
    </div>
  );
}

// A card with a picture (a screenshot when there is one), a name, one line, and a link.
export function TopicCard({ href, slug, title, blurb, photo, shot }: { href: string; slug: string; title: string; blurb: string; photo?: string; shot?: ShotName }) {
  return (
    <Link href={href} className="group block min-w-0">
      <div className="transition-transform duration-500 group-hover:-translate-y-1">
        {shot ? <Shot name={shot} crop sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" /> : <Art slug={slug} label={title} photo={photo} />}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[24px] leading-tight">{title}</h3>
          <p className="mt-1.5 text-[15px] leading-snug text-[#17130F]/65">{blurb}</p>
        </div>
        <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#17130F]/20 transition-colors group-hover:bg-[#C8102E] group-hover:text-white">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

export function CheckList({ items, tone = 'dark' }: { items: string[]; tone?: 'dark' | 'light' }) {
  return (
    <ul className="space-y-3">
      {items.map((p) => (
        <li key={p} className="flex gap-3 text-[16px] leading-snug">
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${tone === 'light' ? 'bg-white/15' : 'bg-[#C8102E]/10 text-[#C8102E]'}`}><Check className="h-3 w-3" /></span>
          <span className={tone === 'light' ? 'text-white/85' : 'text-[#17130F]/85'}>{p}</span>
        </li>
      ))}
    </ul>
  );
}

// A row of short facts, each one checked against the product.
export function FactRow({ facts }: { facts: Fact[] }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-3xl border border-[#17130F]/10 bg-[#17130F]/10 sm:grid-cols-3">
      {facts.map((f) => (
        <div key={f.label} className="bg-[#FBF8F2] px-7 py-8">
          <p className="font-display text-[clamp(32px,3.6vw,48px)] leading-none text-[#C8102E]">{f.value}</p>
          <p className="mt-3 text-[15px] leading-snug text-[#17130F]/70">{f.label}</p>
        </div>
      ))}
    </div>
  );
}

// Text on one side, a screenshot on the other, alternating down the page.
export function SplitSection({ section, flip = false, kicker }: { section: Section; flip?: boolean; kicker?: string }) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2">
      <div className={`min-w-0 ${flip ? 'lg:order-2' : ''}`}>
        {kicker && <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8102E]">{kicker}</p>}
        <h3 className="mt-3 font-display text-[clamp(30px,3.4vw,48px)] leading-[1.02] tracking-tight">{section.title}</h3>
        <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-[#17130F]/75">{section.text}</p>
        {section.points && section.points.length > 0 && <div className="mt-7"><CheckList items={section.points} /></div>}
      </div>
      <div className={`min-w-0 ${flip ? 'lg:order-1' : ''}`}>
        {section.shot ? <Shot name={section.shot} /> : null}
      </div>
    </div>
  );
}

export function FAQList({ items, schema = true }: { items: QA[]; schema?: boolean }) {
  return (
    <>
      <div className="divide-y divide-[#17130F]/15 border-y border-[#17130F]/15">
        {items.map((f) => (
          <details key={f.q} className="group py-6">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-[22px] leading-snug sm:text-[24px]">
              {f.q}
              <span className="mt-1 font-mono text-[18px] text-[#C8102E] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-4 max-w-3xl text-[16px] leading-relaxed text-[#17130F]/70">{f.a}</p>
          </details>
        ))}
      </div>
      {schema && items.length > 0 && (
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }} />
      )}
    </>
  );
}

export function ClosingCTA({ title = 'See it in your own outlet.' }: { title?: string }) {
  return (
    <section className="mt-24">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
        <div className="rounded-[36px] bg-[#C8102E] px-8 py-16 text-white md:px-16">
          <h2 className="max-w-[820px] font-display text-[clamp(36px,5vw,72px)] leading-[0.98] tracking-tight">{title}</h2>
          <p className="mt-6 max-w-[560px] text-[17px] text-white/80">The first {PLAN.trialDays} days are free, with no card needed. Sign in with Google and load your menu in a few minutes.</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/register" className="rounded-full bg-white px-7 py-3.5 text-[15px] font-medium text-[#C8102E] hover:bg-[#F3EEE4]">Start free</Link>
            <Link href="/demo" className="rounded-full border border-white/50 px-7 py-3.5 text-[15px] text-white hover:bg-white/10">Book a demo</Link>
          </div>
          <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.16em] text-white/60">No installation · Works on phone, tablet and computer · Cancel by simply not renewing</p>
        </div>
      </div>
    </section>
  );
}
