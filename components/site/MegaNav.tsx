"use client";

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { MEGA_MENU } from '@/lib/marketing/catalog';
import { SITE } from './siteConfig';
import { iconFor, toneFor } from './Art';

type Key = 'industry' | 'features' | 'company' | 'resources';
interface Entry { label: string; href: string; blurb: string }
interface Group { group: string; items: Entry[] }

const MENUS: { key: Key; label: string; wide: boolean; heading: string; groups: Group[] }[] = [
  { key: 'industry', label: 'Industries', wide: true, heading: 'Built for food businesses', groups: MEGA_MENU.industry },
  { key: 'features', label: 'Features', wide: true, heading: 'Everything the counter, kitchen and office need', groups: MEGA_MENU.features },
  { key: 'company', label: 'Company', wide: false, heading: 'Company', groups: [{ group: '', items: MEGA_MENU.company }] },
  { key: 'resources', label: 'Resources', wide: false, heading: 'Resources', groups: [{ group: '', items: MEGA_MENU.resources }] },
];

const slugOf = (href: string) => href.split('/').filter(Boolean).pop() || '';

function IconTile({ href, size = 34 }: { href: string; size?: number }) {
  const slug = slugOf(href);
  const Icon = iconFor(slug);
  const tone = toneFor(slug);
  return (
    <span className="grid shrink-0 place-items-center rounded-[10px] border-[1.5px] border-nx-ink" style={{ width: size, height: size, background: tone.bg, color: tone.fg }}>
      <Icon className="h-[52%] w-[52%]" />
    </span>
  );
}

const triggerCls = (active: boolean) =>
  `inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[14.5px] font-semibold text-nx-ink transition-colors ${active ? 'bg-nx-blue-tint' : 'hover:bg-nx-canvas'}`;

// Desktop: a row of triggers; Industries and Features open a wide panel under the header.
export function DesktopNav() {
  const [open, setOpen] = useState<Key | null>(null);
  const pathname = usePathname();
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  const hold = (k: Key) => { if (timer.current) clearTimeout(timer.current); setOpen(k); };
  const release = () => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(null), 160); };

  const current = MENUS.find((m) => m.key === open);
  const trigger = (m: (typeof MENUS)[number]) => (
    <button
      key={m.key}
      type="button"
      aria-expanded={open === m.key}
      onMouseEnter={() => hold(m.key)}
      onClick={() => setOpen(open === m.key ? null : m.key)}
      className={triggerCls(open === m.key)}
    >
      {m.label}
      <ChevronDown className={`h-4 w-4 transition-transform ${open === m.key ? 'rotate-180' : ''}`} />
    </button>
  );

  return (
    <div ref={wrap} className="relative hidden lg:block" onMouseLeave={release}>
      <nav className="flex items-center gap-1" aria-label="Main">
        {MENUS.slice(0, 2).map(trigger)}
        <Link href="/pricing" className={triggerCls(pathname === '/pricing')}>Pricing</Link>
        {MENUS.slice(2).map(trigger)}
      </nav>

      {current && (
        <div
          onMouseEnter={() => hold(current.key)}
          className={`fixed left-1/2 top-[var(--nav-b,102px)] z-50 -translate-x-1/2 rounded-[20px] border-[1.5px] border-nx-ink bg-white p-6 shadow-[0_8px_0_#0B1026] ${current.wide ? 'w-[min(1180px,calc(100vw-40px))]' : 'w-[min(440px,calc(100vw-40px))]'}`}
        >
          <p className="nx-kicker text-nx-ink/70">{current.heading}</p>
          {current.wide ? (
            <div className={`mt-5 grid gap-x-5 gap-y-6 ${current.key === 'features' ? 'grid-cols-3' : 'grid-cols-[1fr_1fr_1fr_270px]'}`}>
              {current.groups.map((g) => (
                <div key={g.group} className="min-w-0">
                  <p className="mb-1 px-2 font-head text-[13.5px] font-bold text-nx-blue">{g.group}</p>
                  <div>
                    {g.items.map((it) => (
                      <Link key={it.href} href={it.href} className="group flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-nx-blue-tint">
                        <IconTile href={it.href} size={32} />
                        <span className="min-w-0">
                          <span className="block text-[14.5px] font-semibold text-nx-ink">{it.label}</span>
                          {current.key === 'industry' && <span className="block truncate text-[12px] text-nx-ink/55">{it.blurb}</span>}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              {current.key === 'industry' && (
                <div className="nx-dark self-start rounded-2xl p-6">
                  <p className="font-head text-[22px] font-extrabold leading-tight tracking-[-0.03em]">Not sure what fits your outlet?</p>
                  <p className="mt-3 text-[14px] leading-relaxed text-white/70">Tell us what you sell and we will show the right setup.</p>
                  <Link href="/demo" className="nx-btn nx-btn-gold nx-btn-sm mt-5">Book a demo <ArrowRight className="h-4 w-4" /></Link>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-1">
              {current.groups[0].items.map((it) => (
                <Link key={it.href} href={it.href} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-nx-blue-tint">
                  <IconTile href={it.href} size={36} />
                  <span>
                    <span className="block text-[15px] font-semibold text-nx-ink">{it.label}</span>
                    <span className="block text-[13px] leading-snug text-nx-ink/60">{it.blurb}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
          {current.wide && (
            <div className="mt-5 border-t border-nx-line pt-4">
              <Link href={current.key === 'industry' ? '/industries' : '/features'} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-nx-blue hover:underline">
                See all {current.key === 'industry' ? 'industries' : 'features'} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Phone and tablet: the same sections as lists that open and close.
export function MobileNav({ onNavigate }: { onNavigate?: () => void }) {
  const [open, setOpen] = useState<Key | null>(null);
  const head = 'flex w-full items-center justify-between py-3.5 font-head text-[26px] font-extrabold tracking-[-0.03em] text-nx-ink';

  const section = (m: (typeof MENUS)[number]) => (
    <div key={m.key} className="border-b border-nx-line">
      <button type="button" onClick={() => setOpen(open === m.key ? null : m.key)} className={head} aria-expanded={open === m.key}>
        {m.label}
        <ChevronDown className={`h-6 w-6 transition-transform ${open === m.key ? 'rotate-180' : ''}`} />
      </button>
      {open === m.key && (
        <ul className="pb-4">
          {m.groups.flatMap((g) => [
            ...(g.group ? [<li key={g.group} className="pb-1 pt-3 font-head text-[13px] font-bold text-nx-blue">{g.group}</li>] : []),
            ...g.items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} onClick={onNavigate} className="flex items-center gap-3 py-2 text-[16px] text-nx-ink/85">
                  <IconTile href={it.href} size={30} />{it.label}
                </Link>
              </li>
            )),
          ])}
        </ul>
      )}
    </div>
  );

  return (
    <div>
      {MENUS.slice(0, 2).map(section)}
      <Link href="/pricing" onClick={onNavigate} className={`${head} border-b border-nx-line`}>Pricing</Link>
      {MENUS.slice(2).map(section)}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href={SITE.appUrl} onClick={onNavigate} className="nx-btn nx-btn-light">Sign in</Link>
        <Link href={SITE.registerUrl} onClick={onNavigate} className="nx-btn nx-btn-primary">Start free</Link>
      </div>
    </div>
  );
}
