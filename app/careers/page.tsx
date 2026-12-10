import type { Metadata } from 'next';
import Link from 'next/link';
import { Phone, MessageCircle, Mail } from 'lucide-react';
import { ROLES } from '@/lib/marketing/posts';
import { SITE } from '@/components/site/siteConfig';
import { PageShell, PageHero, Band, SectionTitle } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Careers | Bill Nexa',
  description: 'Work with Glowvai on Bill Nexa — practical software for food businesses.',
};

export default function CareersPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Careers"
        title={<>Build software for <span className="nx-mark">real counters</span>.</>}
        intro="We make practical software for food businesses across India. If that sounds like your kind of work, we would like to hear from you."
        artSlug="caterer"
        artLabel="Careers"
        primary="Start free"
        secondary={{ href: '/about', label: 'About us' }}
      />
      <Band>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionTitle kicker="Open roles" title={ROLES.length ? 'Where we are hiring.' : 'No open roles right now.'} />
          </div>
          {ROLES.length === 0 ? (
            <div className="nx-card nx-dots relative p-8 md:p-10">
              <p className="text-[18px] leading-[1.65] text-nx-ink/85">
                We are not hiring at the moment. If you would still like to introduce yourself, call us on{' '}
                <a href={SITE.phoneTel} className="font-bold text-nx-blue underline decoration-nx-gold decoration-[3px] underline-offset-4">{SITE.phoneDisplay}</a> or message us on{' '}
                <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="font-bold text-nx-blue underline decoration-nx-gold decoration-[3px] underline-offset-4">WhatsApp</a>.
                You can also use the <Link href="/contact" className="font-bold text-nx-blue underline decoration-nx-gold decoration-[3px] underline-offset-4">contact page</Link>.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={SITE.phoneTel} className="nx-btn nx-btn-light nx-btn-sm"><Phone className="h-4 w-4" />{SITE.phoneDisplay}</a>
                <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-gold nx-btn-sm"><MessageCircle className="h-4 w-4" />WhatsApp</a>
                <Link href="/contact" className="nx-btn nx-btn-light nx-btn-sm"><Mail className="h-4 w-4" />Contact page</Link>
              </div>
            </div>
          ) : (
            <ul className="space-y-5">
              {ROLES.map((r) => (
                <li key={r.title} className="nx-card nx-card-hover p-7">
                  <p className="text-[28px] font-extrabold leading-tight font-head">{r.title}</p>
                  <p className="mt-3 flex flex-wrap gap-2 text-[13px] font-bold"><span className="nx-chip bg-nx-blue-tint">{r.place}</span><span className="nx-chip bg-nx-gold-tint">{r.type}</span></p>
                  <p className="mt-4 max-w-[680px] text-[16px] leading-relaxed text-nx-ink/75">{r.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Band>
    </PageShell>
  );
}
