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
      <article className="pt-[132px]">
        <div className="mx-auto max-w-[760px] px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#17130F]/50">Last updated {LEGAL_UPDATED}</p>
          <h1 className="mt-3 font-display text-[clamp(40px,5.5vw,72px)] leading-[0.98] tracking-tight">{title}</h1>
          <p className="mt-6 text-[18px] leading-[1.6] text-[#17130F]/75">{intro}</p>

          <div className="mt-14 space-y-12">
            {sections.map((s, i) => (
              <section key={s.heading}>
                <h2 className="font-display text-[28px] leading-tight">{i + 1}. {s.heading}</h2>
                {s.paragraphs?.map((p) => <p key={p} className="mt-4 text-[16px] leading-[1.75] text-[#17130F]/80">{p}</p>)}
                {s.bullets && (
                  <ul className="mt-4 list-disc space-y-2 pl-6 text-[16px] leading-[1.7] text-[#17130F]/80">
                    {s.bullets.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <p className="mt-16 mb-4 border-t border-[#17130F]/15 pt-6 text-[14px] text-[#17130F]/60">
            Questions about this page? <Link href="/contact" className="text-[#C8102E] underline underline-offset-4">Contact us</Link>.
            See also <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>, <Link href="/terms" className="underline underline-offset-4">Terms</Link>, <Link href="/refund-policy" className="underline underline-offset-4">Refunds</Link> and <Link href="/security" className="underline underline-offset-4">Security</Link>.
          </p>
        </div>
      </article>
    </PageShell>
  );
}
