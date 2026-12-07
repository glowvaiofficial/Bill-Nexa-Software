import type { Metadata } from 'next';
import { Phone, MessageCircle } from 'lucide-react';
import { PageShell, Band, SectionTitle, Breadcrumbs, CheckList } from '@/components/site/PageShell';
import { Eyebrow } from '@/components/site/Site';
import { Shot } from '@/components/site/Shot';
import { DemoForm } from '@/components/site/DemoForm';
import { SITE } from '@/components/site/siteConfig';
import { INDUSTRIES, FEATURE_GROUPS } from '@/lib/marketing/catalog';

export const metadata: Metadata = {
  title: 'Book a free demo | Vyapar Deepam',
  description: 'See Vyapar Deepam running for your outlet. Tell us what you sell and we will show you the parts that matter to you.',
  alternates: { canonical: '/demo' },
};

const STEPS = [
  { t: 'You send your details', d: 'Your name, number and a line about your outlet, on WhatsApp or by phone.' },
  { t: 'We get in touch', d: 'We ask what you sell, how many counters and tables you have, and what bothers you today.' },
  { t: 'You see it for your outlet', d: 'We show the screens that matter to you, answer questions and help you set up your menu and printer.' },
];

export default function DemoPage() {
  const number = SITE.whatsapp.match(/wa\.me\/(\d+)/)?.[1] || '919912799855';
  return (
    <PageShell>
      <section className="pt-[124px]">
        <div className="mx-auto grid max-w-[1320px] gap-14 px-6 lg:grid-cols-[1fr_1.1fr] lg:px-12">
          <div className="min-w-0">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Book a demo' }]} />
            <Eyebrow>Free demo</Eyebrow>
            <h1 className="mt-8 font-display text-[clamp(44px,5.6vw,88px)] leading-[0.95] tracking-tight">See it running for <em className="text-[#C8102E]">your</em> outlet.</h1>
            <p className="mt-8 max-w-[520px] text-[18px] leading-[1.6] text-[#17130F]/75">Tell us what you sell and how you work. We will show you what matters to you, on a call or on WhatsApp.</p>
            <div className="mt-8"><CheckList items={['Free, with no obligation', 'Shown for your kind of business', 'Help with your menu, printer and staff setup']} /></div>
            <div className="mt-10 flex flex-wrap gap-4">
              <a href={SITE.phoneTel} className="inline-flex items-center gap-2 rounded-full border border-[#17130F]/20 bg-white px-6 py-3 text-[15px] hover:border-[#C8102E]"><Phone className="h-4 w-4" />Call {SITE.phoneDisplay}</a>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#17130F]/20 bg-white px-6 py-3 text-[15px] hover:border-[#C8102E]"><MessageCircle className="h-4 w-4" />WhatsApp</a>
            </div>
          </div>
          <div className="min-w-0">
            <DemoForm
              businesses={INDUSTRIES.map((i) => i.name)}
              interests={FEATURE_GROUPS.map((g) => g.name)}
              whatsappNumber={number}
            />
          </div>
        </div>
      </section>

      <Band tone="paper">
        <SectionTitle kicker="What happens next" title="Simple, no-pressure steps." />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-3xl border border-[#17130F]/10 bg-white p-7">
              <span className="font-mono text-[12px] text-[#C8102E]">0{i + 1}</span>
              <p className="mt-3 font-display text-[26px] leading-tight">{s.t}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#17130F]/65">{s.d}</p>
            </li>
          ))}
        </ol>
      </Band>

      <Band>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <SectionTitle kicker="Or try it yourself" title="Start free and explore." intro="Sign in with Google and a sample menu is ready to bill from. Seven days, every feature, no card." />
          <Shot name="dashboard" />
        </div>
      </Band>
    </PageShell>
  );
}
