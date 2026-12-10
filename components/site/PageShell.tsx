import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Plus } from 'lucide-react';
import { SiteHeader, SiteFooter, PrimaryCTA, GhostCTA, Eyebrow, FloatingWhatsApp } from './Site';
import { Art } from './Art';
import { Shot } from './Shot';
import type { ShotName } from '@/lib/marketing/shots';
import type { Fact, QA, Section } from '@/lib/marketing/catalog';
import { PLAN } from '@/lib/marketing/catalog';
import { SITE_URL } from '@/lib/constants';

// Shared frame for the public pages: header, footer, WhatsApp button and the site's own styling.
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="nx-site min-h-screen overflow-x-clip antialiased">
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
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-[13px] font-medium text-nx-ink/60">
        {items.map((it, i) => (
          <span key={it.label} className="inline-flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
            {it.href ? <Link href={it.href} className="hover:text-nx-blue hover:underline">{it.label}</Link> : <span className="rounded-md bg-nx-gold-tint px-2 py-0.5 text-nx-ink">{it.label}</span>}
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
    <section className="nx-gridbg relative border-b-[1.5px] border-nx-ink pb-16 pt-[136px] lg:pb-20">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-nx-canvas to-transparent" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 lg:grid-cols-[1fr_1.05fr] lg:px-10">
        <div className="nx-rise min-w-0">
          {crumbs && <Breadcrumbs items={crumbs} />}
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-6 text-[clamp(38px,5vw,70px)] font-extrabold leading-[0.98]">{title}</h1>
          <p className="mt-6 max-w-[560px] text-[18px] leading-[1.6] text-nx-ink/75">{intro}</p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <PrimaryCTA>{primary}</PrimaryCTA>
            {secondary && <GhostCTA href={secondary.href}>{secondary.label}</GhostCTA>}
          </div>
          <p className="mt-6 flex flex-wrap gap-2 text-[13px] font-semibold text-nx-ink/75">
            <span className="nx-chip">{PLAN.trialDays} days free</span>
            <span className="nx-chip">No card needed</span>
            <span className="nx-chip">₹{PLAN.monthly}/month after</span>
          </p>
          {children}
        </div>
        <div className="nx-rise relative min-w-0" style={{ animationDelay: '140ms' }}>
          <div className="absolute -right-3 -top-3 hidden h-full w-full rounded-[18px] bg-nx-blue lg:block" aria-hidden="true" />
          <div className="relative">
            {shot ? <Shot name={shot} preload sizes="(min-width: 1024px) 52vw, 100vw" /> : <Art slug={artSlug} label={artLabel} />}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Band({ children, tone = 'plain', id }: { children: React.ReactNode; tone?: 'plain' | 'paper' | 'dark'; id?: string }) {
  const style =
    tone === 'dark' ? 'nx-dark mt-20 py-16 lg:py-20'
    : tone === 'paper' ? 'mt-20 border-y-[1.5px] border-nx-ink bg-white py-16 lg:py-20'
    : 'mt-20 py-2';
  return (
    <section id={id} className={style}>
      <div className="mx-auto max-w-[1280px] px-5 lg:px-10">{children}</div>
    </section>
  );
}

export function SectionTitle({ kicker, title, intro }: { kicker?: string; title: string; intro?: string }) {
  return (
    <div className="max-w-[760px]">
      {kicker && <p className="nx-kicker">{kicker}</p>}
      <h2 className="mt-4 text-[clamp(30px,3.8vw,52px)] font-extrabold leading-[1.02]">{title}</h2>
      {intro && <p className="mt-5 text-[17px] leading-[1.6] opacity-75">{intro}</p>}
    </div>
  );
}

// A card with a picture (a screenshot when there is one), a name, one line, and a link.
export function TopicCard({ href, slug, title, blurb, photo, shot }: { href: string; slug: string; title: string; blurb: string; photo?: string; shot?: ShotName }) {
  return (
    <Link href={href} className="nx-card nx-card-hover group flex min-w-0 flex-col overflow-hidden !rounded-[18px] p-3">
      <div className="overflow-hidden rounded-xl">
        {shot ? <Shot name={shot} crop className="!shadow-none !border-0 !rounded-none" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" /> : <Art slug={slug} label={title} photo={photo} className="!border-0 !rounded-xl" />}
      </div>
      <div className="mt-4 flex flex-1 items-start justify-between gap-3 px-1.5 pb-1.5">
        <div>
          <h3 className="text-[21px] font-bold leading-tight">{title}</h3>
          <p className="mt-1.5 text-[14.5px] leading-snug text-nx-ink/65">{blurb}</p>
        </div>
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold transition-transform group-hover:rotate-45">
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
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.5px] ${tone === 'light' ? 'border-white/70 bg-nx-mint text-nx-ink' : 'border-nx-ink bg-nx-mint-tint text-nx-ink'}`}><Check className="h-3 w-3" strokeWidth={3} /></span>
          <span className={tone === 'light' ? 'text-white/90' : 'text-nx-ink/85'}>{p}</span>
        </li>
      ))}
    </ul>
  );
}

// A row of short facts, each one checked against the product.
export function FactRow({ facts }: { facts: Fact[] }) {
  const tops = ['bg-nx-blue', 'bg-nx-gold', 'bg-nx-mint'];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {facts.map((f, i) => (
        <div key={f.label} className="nx-card overflow-hidden">
          <div className={`h-2 border-b-[1.5px] border-nx-ink ${tops[i % 3]}`} />
          <div className="px-6 py-6">
            <p className="font-head text-[clamp(32px,3.6vw,46px)] font-extrabold leading-none tracking-[-0.04em]">{f.value}</p>
            <p className="mt-3 text-[15px] leading-snug text-nx-ink/70">{f.label}</p>
          </div>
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
        {kicker && <p className="nx-kicker">{kicker}</p>}
        <h3 className="mt-4 text-[clamp(28px,3.2vw,44px)] font-extrabold leading-[1.04]">{section.title}</h3>
        <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-nx-ink/75">{section.text}</p>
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
      <div className="space-y-3">
        {items.map((f) => (
          <details key={f.q} className="group nx-card !shadow-[3px_3px_0_#0B1026] open:!shadow-[5px_5px_0_#3347FF]">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-5 px-5 py-4 font-head text-[18px] font-bold leading-snug tracking-[-0.02em] sm:px-6 sm:text-[20px] [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold transition-transform group-open:rotate-45" aria-hidden="true"><Plus className="h-4 w-4" /></span>
            </summary>
            <p className="max-w-3xl px-5 pb-5 text-[16px] leading-relaxed text-nx-ink/75 sm:px-6">{f.a}</p>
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
      <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
        <div className="nx-blue-bg nx-gridbg-dark relative overflow-hidden rounded-[26px] border-[1.5px] border-nx-ink px-7 py-14 shadow-[8px_8px_0_#0B1026] md:px-14 md:py-16">
          <div className="absolute -right-10 -top-10 h-44 w-44 rotate-12 rounded-3xl border-[1.5px] border-nx-ink bg-nx-gold" aria-hidden="true" />
          <h2 className="relative max-w-[780px] text-[clamp(34px,4.8vw,64px)] font-extrabold leading-[0.98]">{title}</h2>
          <p className="relative mt-5 max-w-[560px] text-[17px] text-white/85">The first {PLAN.trialDays} days are free, with no card needed. Sign in with Google and load your menu in a few minutes.</p>
          <div className="relative mt-9 flex flex-wrap gap-4">
            <Link href="/register" className="nx-btn nx-btn-gold">Start free <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/demo" className="nx-btn nx-btn-light">Book a demo</Link>
          </div>
          <p className="relative mt-8 text-[13px] font-semibold text-white/75">No installation · Works on phone, tablet and computer · Cancel by simply not renewing</p>
        </div>
      </div>
    </section>
  );
}
