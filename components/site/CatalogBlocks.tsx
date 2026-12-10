import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { iconFor, toneFor } from './Art';
import { Shot } from './Shot';
import type { Section } from '@/lib/marketing/catalog';

// Small building blocks shared by the feature and industry pages.

export function IconTile({ slug, size = 44 }: { slug: string; size?: number }) {
  const Icon = iconFor(slug);
  const t = toneFor(slug);
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl border-[1.5px] border-nx-ink"
      style={{ width: size, height: size, background: t.bg, color: t.fg }}
      aria-hidden="true"
    >
      <Icon className="h-1/2 w-1/2" />
    </span>
  );
}

export function NumBadge({ n, tone = 'ink' }: { n: number | string; tone?: 'ink' | 'gold' | 'blue' }) {
  const c = tone === 'gold' ? 'bg-nx-gold text-nx-ink' : tone === 'blue' ? 'bg-nx-blue text-white' : 'bg-nx-ink text-nx-gold';
  return (
    <span className={`inline-grid h-9 min-w-9 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink px-1.5 font-head text-[15px] font-extrabold ${c}`}>
      {typeof n === 'number' ? String(n).padStart(2, '0') : n}
    </span>
  );
}

// A compact link tile: icon, name, one line.
export function MiniLink({ href, slug, title, blurb }: { href: string; slug: string; title: string; blurb?: string }) {
  return (
    <Link href={href} className="nx-card nx-card-hover group flex h-full items-start gap-4 p-5 !shadow-[4px_4px_0_#0B1026]">
      <IconTile slug={slug} />
      <span className="min-w-0 flex-1">
        <span className="block font-head text-[18px] font-bold leading-tight tracking-[-0.02em]">{title}</span>
        {blurb && <span className="mt-1.5 block text-[14.5px] leading-snug text-nx-ink/70">{blurb}</span>}
      </span>
      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
    </Link>
  );
}

// One content section: text in a card on one side and a screenshot on the other. With no screenshot the text sits beside its checklist.
export function SectionRow({ section, n, flip = false, tag }: { section: Section; n: number; flip?: boolean; tag: string }) {
  const points = section.points ?? [];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
      <div className={`min-w-0 ${section.shot ? 'lg:col-span-5' : 'lg:col-span-6'} ${flip ? 'lg:order-2' : ''}`}>
        <div className="flex items-center gap-3">
          <NumBadge n={n} tone="blue" />
          <span className="nx-kicker">{tag}</span>
        </div>
        <h3 className="mt-5 text-[clamp(28px,3.1vw,42px)] font-extrabold leading-[1.04]">{section.title}</h3>
        <p className="mt-4 max-w-[520px] text-[17px] leading-[1.6] text-nx-ink/75">{section.text}</p>
        {section.shot && points.length > 0 && <Points items={points} />}
      </div>
      <div className={`min-w-0 ${section.shot ? 'lg:col-span-7' : 'lg:col-span-6'} ${flip ? 'lg:order-1' : ''}`}>
        {section.shot ? (
          <Shot name={section.shot} />
        ) : points.length > 0 ? (
          <div className="nx-card bg-nx-mint-tint p-7"><Points items={points} flush /></div>
        ) : null}
      </div>
    </div>
  );
}

function Points({ items, flush = false }: { items: string[]; flush?: boolean }) {
  return (
    <ul className={`space-y-3 ${flush ? '' : 'mt-7'}`}>
      {items.map((p) => (
        <li key={p} className="flex gap-3 text-[16px] leading-snug">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.5px] border-nx-ink bg-nx-mint text-nx-ink"><Check className="h-3 w-3" strokeWidth={3} /></span>
          <span className="text-nx-ink/85">{p}</span>
        </li>
      ))}
    </ul>
  );
}
