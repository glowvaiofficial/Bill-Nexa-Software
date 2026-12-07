import type { Metadata } from 'next';
import Link from 'next/link';
import { ROLES } from '@/lib/marketing/posts';
import { SITE } from '@/components/site/siteConfig';
import { PageShell, PageHero, Band, SectionTitle } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Careers | Vyapar Deepam',
  description: 'Work with Vyapar Deepam Consultancy Services on practical software for food businesses.',
};

export default function CareersPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Careers"
        title={<>Build software for <em className="text-[#C8102E]">real counters</em>.</>}
        intro="We make practical software for food businesses across India. If that sounds like your kind of work, we would like to hear from you."
        artSlug="caterer"
        artLabel="Careers"
        primary="Start free"
        secondary={{ href: '/about', label: 'About us' }}
      />
      <Band>
        <SectionTitle kicker="Open roles" title={ROLES.length ? 'Where we are hiring.' : 'No open roles right now.'} />
        {ROLES.length === 0 ? (
          <div className="mt-8 max-w-[640px] rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-8">
            <p className="text-[17px] leading-[1.6] text-[#17130F]/75">
              We are not hiring at the moment. If you would still like to introduce yourself, call us on{' '}
              <a href={SITE.phoneTel} className="text-[#C8102E] underline underline-offset-4">{SITE.phoneDisplay}</a> or message us on{' '}
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] underline underline-offset-4">WhatsApp</a>.
              You can also use the <Link href="/contact" className="text-[#C8102E] underline underline-offset-4">contact page</Link>.
            </p>
          </div>
        ) : (
          <ul className="mt-10 divide-y divide-[#17130F]/10 rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2]">
            {ROLES.map((r) => (
              <li key={r.title} className="px-8 py-7">
                <p className="font-display text-[28px] leading-tight">{r.title}</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C8102E]">{r.place} · {r.type}</p>
                <p className="mt-3 max-w-[680px] text-[16px] leading-relaxed text-[#17130F]/70">{r.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </Band>
    </PageShell>
  );
}
