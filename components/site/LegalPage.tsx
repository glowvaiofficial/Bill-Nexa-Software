import React from 'react';
import Link from 'next/link';
import { PageShell } from './PageShell';
import { LEGAL_UPDATED } from '@/lib/marketing/posts';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

// A plain reading page for the privacy policy and the terms.
export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <PageShell>
      <article className="nx-gridbg border-b-[1.5px] border-nx-ink pb-4 pt-[136px]">
        <div className="mx-auto max-w-[780px] px-5">
          <p className="nx-chip">Last updated {LEGAL_UPDATED}</p>
          <h1 className="mt-5 text-[clamp(38px,5.2vw,66px)] font-extrabold leading-[0.98]">{title}</h1>
          <p className="mt-6 text-[18px] leading-[1.6] text-nx-ink/75">{intro}</p>

          <div className="mt-14 space-y-6 pb-10">
            {sections.map((s, i) => (
              <section key={s.heading} className="nx-card p-6 sm:p-8">
                <h2 className="flex items-center gap-3 text-[24px] font-bold leading-tight"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nx-ink text-[15px] text-nx-gold">{i + 1}</span>{s.heading}</h2>
                {s.paragraphs?.map((p) => <p key={p} className="mt-4 text-[16px] leading-[1.75] text-nx-ink/80">{p}</p>)}
                {s.bullets && (
                  <ul className="mt-4 list-disc space-y-2 pl-6 text-[16px] leading-[1.7] text-nx-ink/80">
                    {s.bullets.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <p className="mt-10 pb-12 text-[14px] text-nx-ink/65">
            Questions about this page? <Link href="/contact" className="font-bold text-nx-blue underline underline-offset-4">Contact us</Link>.
            See also <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>, <Link href="/terms" className="underline underline-offset-4">Terms</Link>, <Link href="/refund-policy" className="underline underline-offset-4">Refunds</Link> and <Link href="/security" className="underline underline-offset-4">Security</Link>.
          </p>
        </div>
      </article>
    </PageShell>
  );
}
