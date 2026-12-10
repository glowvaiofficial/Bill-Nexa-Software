'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Shot } from './Shot';
import { CheckList } from './PageShell';
import type { ShotName } from '@/lib/marketing/shots';

export interface ShowcaseItem {
  tab: string;
  title: string;
  text: string;
  points: string[];
  shot: ShotName;
  phone?: ShotName;
  href: string;
  link: string;
}

// One screen at a time: pick a job on the left, see the real screen and what it does on the right.
export function ShowcaseTabs({ items }: { items: ShowcaseItem[] }) {
  const [i, setI] = useState(0);
  const cur = items[i];
  return (
    <div className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-10">
      <div role="tablist" aria-label="Product areas" className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
        {items.map((it, n) => {
          const on = n === i;
          return (
            <button
              key={it.tab}
              type="button"
              role="tab"
              id={`showcase-tab-${n}`}
              aria-selected={on}
              aria-controls="showcase-panel"
              onClick={() => setI(n)}
              className={`group flex shrink-0 items-center gap-3 rounded-xl border-[1.5px] border-nx-ink px-4 py-3 text-left transition-all lg:w-full ${on ? 'bg-nx-ink text-white shadow-[4px_4px_0_#FFB81C]' : 'bg-white shadow-[3px_3px_0_#0B1026] hover:-translate-y-0.5'}`}
            >
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md text-[13px] font-extrabold ${on ? 'bg-nx-gold text-nx-ink' : 'bg-nx-blue-tint text-nx-blue'}`}>{n + 1}</span>
              <span className="font-head text-[17px] font-bold tracking-[-0.02em]">{it.tab}</span>
            </button>
          );
        })}
      </div>

      <div id="showcase-panel" role="tabpanel" aria-labelledby={`showcase-tab-${i}`} key={cur.tab} className="nx-pop grid min-w-0 gap-8 xl:grid-cols-[0.9fr_1.25fr]">
        <div className="min-w-0 self-center">
          <h3 className="text-[clamp(26px,2.8vw,38px)] font-extrabold leading-[1.04]">{cur.title}</h3>
          <p className="mt-4 text-[16.5px] leading-[1.6] text-nx-ink/75">{cur.text}</p>
          <div className="mt-6"><CheckList items={cur.points} /></div>
          <Link href={cur.href} className="nx-btn nx-btn-light nx-btn-sm mt-7">{cur.link} <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className={`relative min-w-0 ${cur.phone ? 'pb-6' : ''}`}>
          <Shot name={cur.shot} sizes="(min-width: 1280px) 46vw, 100vw" />
          {cur.phone && (
            <div className="absolute -bottom-2 -left-3 hidden w-[28%] max-w-[170px] sm:block">
              <Shot name={cur.phone} sizes="170px" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
