"use client";

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import { MEGA_MENU } from '@/lib/marketing/catalog';
import { SITE } from './siteConfig';

type Key = 'industry' | 'features' | 'company' | 'resources';
interface Entry { label: string; href: string; blurb: string }
interface Group { group: string; items: Entry[] }

const MENUS: { key: Key; label: string; wide: boolean; heading: string; groups: Group[] }[] = [
  { key: 'industry', label: 'Industry', wide: true, heading: 'Built for food businesses', groups: MEGA_MENU.industry },
  { key: 'features', label: 'Features', wide: true, heading: 'Everything the counter, kitchen and office need', groups: MEGA_MENU.features },
  { key: 'company', label: 'Company', wide: false, heading: 'Company', groups: [{ group: '', items: MEGA_MENU.company }] },
  { key: 'resources', label: 'Resources', wide: false, heading: 'Resources', groups: [{ group: '', items: MEGA_MENU.resources }] },
];

// Desktop: Industry, Features, Pricing, Company, Resources. A wide panel opens under the header for the first two.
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

  return (
    <div ref={wrap} className="relative hidden lg:block" onMouseLeave={release}>
      <nav className="flex items-center gap-8" aria-label="Main">
        {MENUS.slice(0, 2).map((m) => (
          <button
            key={m.key}
            type="button"
            aria-expanded={open === m.key}
            onMouseEnter={() => hold(m.key)}
            onClick={() => setOpen(open === m.key ? null : m.key)}
            className={`inline-flex items-center gap-1 text-[14px] text-[#17130F] transition-opacity ${open === m.key ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
          >
            {m.label}
            <ChevronDown className={`h-4 w-4 transition-transform ${open === m.key ? 'rotate-180' : ''}`} />
          </button>
        ))}
        <Link href="/pricing" className={`text-[14px] text-[#17130F] transition-opacity ${pathname === '/pricing' ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}>Pricing</Link>
        {MENUS.slice(2).map((m) => (
          <button
            key={m.key}
            type="button"
            aria-expanded={open === m.key}
            onMouseEnter={() => hold(m.key)}
            onClick={() => setOpen(open === m.key ? null : m.key)}
            className={`inline-flex items-center gap-1 text-[14px] text-[#17130F] transition-opacity ${open === m.key ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
          >
            {m.label}
            <ChevronDown className={`h-4 w-4 transition-transform ${open === m.key ? 'rotate-180' : ''}`} />
          </button>
        ))}
      </nav>

      {current && (
        <div
          onMouseEnter={() => hold(current.key)}
          className={`fixed left-1/2 top-[76px] z-50 -translate-x-1/2 rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-8 shadow-[0_40px_80px_-30px_rgba(23,19,15,0.45)] ${current.wide ? 'w-[min(1160px,calc(100vw-48px))]' : 'w-[min(420px,calc(100vw-48px))]'}`}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#17130F]/55">{current.heading}</p>
          {current.wide ? (
            <div className={`mt-5 grid gap-x-6 gap-y-6 ${current.key === 'features' ? 'grid-cols-3' : 'grid-cols-[1fr_1fr_1fr_260px]'}`}>
              {current.groups.map((g) => (
                <div key={g.group} className="min-w-0">
                  <p className="px-3 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#C8102E]">{g.group}</p>
                  <div className="mt-1">
                    {g.items.map((it) => (
                      <Link key={it.href} href={it.href} className="group block rounded-xl px-3 py-2 transition-colors hover:bg-[#F3EEE4]">
                        <span className="block text-[14.5px] font-medium text-[#17130F] group-hover:text-[#C8102E]">{it.label}</span>
                        {current.key === 'industry' && <span className="mt-0.5 block text-[12.5px] leading-snug text-[#17130F]/55">{it.blurb}</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              {current.key === 'industry' && (
                <div className="rounded-2xl bg-[#17130F] p-6 text-white">
                  <p className="font-display text-[22px] leading-tight text-white">Not sure which fits you?</p>
                  <p className="mt-3 text-[14px] leading-relaxed text-white/70">Tell us about your outlet and we will show you the right setup.</p>
                  <Link href="/demo" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#C8102E] px-5 py-2.5 text-[14px] hover:bg-[#A50D24]">
                    Book a demo <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-y-1">
              {current.groups[0].items.map((it) => (
                <Link key={it.href} href={it.href} className="group block rounded-2xl px-3 py-3 transition-colors hover:bg-[#F3EEE4]">
                  <span className="block text-[15px] font-medium text-[#17130F] group-hover:text-[#C8102E]">{it.label}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[#17130F]/60">{it.blurb}</span>
                </Link>
              ))}
            </div>
          )}
          {current.wide && (
            <div className="mt-5 border-t border-[#17130F]/10 pt-4 text-[13px] text-[#17130F]/65">
              <Link href={current.key === 'industry' ? '/industries' : '/features'} className="font-medium text-[#C8102E] hover:underline">
                See all {current.key === 'industry' ? 'industries' : 'features'} →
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
  return (
    <div className="space-y-1">
      {MENUS.slice(0, 2).map((m) => (
        <div key={m.key} className="border-b border-[#17130F]/10">
          <button type="button" onClick={() => setOpen(open === m.key ? null : m.key)} className="flex w-full items-center justify-between py-3 font-display text-3xl text-[#17130F]">
            {m.label}
            <ChevronDown className={`h-6 w-6 transition-transform ${open === m.key ? 'rotate-180' : ''}`} />
          </button>
          {open === m.key && (
            <ul className="pb-4">
              {m.groups.flatMap((g) => [
                ...(g.group ? [<li key={g.group} className="pt-3 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#C8102E]">{g.group}</li>] : []),
                ...g.items.map((it) => (
                  <li key={it.href}><Link href={it.href} onClick={onNavigate} className="block py-2 text-[16px] text-[#17130F]/80">{it.label}</Link></li>
                )),
              ])}
            </ul>
          )}
        </div>
      ))}
      <Link href="/pricing" onClick={onNavigate} className="block border-b border-[#17130F]/10 py-3 font-display text-3xl text-[#17130F]">Pricing</Link>
      {MENUS.slice(2).map((m) => (
        <div key={m.key} className="border-b border-[#17130F]/10">
          <button type="button" onClick={() => setOpen(open === m.key ? null : m.key)} className="flex w-full items-center justify-between py-3 font-display text-3xl text-[#17130F]">
            {m.label}
            <ChevronDown className={`h-6 w-6 transition-transform ${open === m.key ? 'rotate-180' : ''}`} />
          </button>
          {open === m.key && (
            <ul className="pb-4">
              {m.groups.flatMap((g) => [
                ...(g.group ? [<li key={g.group} className="pt-3 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#C8102E]">{g.group}</li>] : []),
                ...g.items.map((it) => (
                  <li key={it.href}><Link href={it.href} onClick={onNavigate} className="block py-2 text-[16px] text-[#17130F]/80">{it.label}</Link></li>
                )),
              ])}
            </ul>
          )}
        </div>
      ))}
      <div className="mt-8 flex gap-3">
        <Link href={SITE.appUrl} className="flex-1 rounded-full border border-[#17130F]/25 py-3 text-center text-[#17130F]">Sign in</Link>
        <Link href={SITE.registerUrl} className="flex-1 rounded-full bg-[#C8102E] py-3 text-center text-white">Start free</Link>
      </div>
    </div>
  );
}
