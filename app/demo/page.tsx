import type { Metadata } from 'next';
import Link from 'next/link';
import { Phone, MessageCircle, ArrowRight } from 'lucide-react';
import { PageShell, Band, SectionTitle, Breadcrumbs, CheckList } from '@/components/site/PageShell';
import { Eyebrow } from '@/components/site/Site';
import { Shot } from '@/components/site/Shot';
import { DemoForm } from '@/components/site/DemoForm';
import { SITE } from '@/components/site/siteConfig';
import { INDUSTRIES, FEATURE_GROUPS } from '@/lib/marketing/catalog';

export const metadata: Metadata = {
  title: 'Book a free demo | Bill Nexa',
  description: 'See Bill Nexa running for your outlet. Tell us what you sell and we will show you the parts that matter to you.',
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
      <section className="nx-gridbg border-b-[1.5px] border-nx-ink pb-16 pt-[124px] lg:pb-24">
        <div className="mx-auto grid max-w-[1280px] gap-14 px-5 lg:grid-cols-[1fr_1.1fr] lg:px-10">
          <div className="nx-rise min-w-0">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Book a demo' }]} />
            <Eyebrow>Free demo</Eyebrow>
            <h1 className="mt-6 text-[clamp(42px,5.6vw,84px)] font-extrabold leading-[0.95]">See it running for <span className="nx-mark">your</span> outlet.</h1>
            <p className="mt-7 max-w-[520px] text-[18px] leading-[1.6] text-nx-ink/75">Tell us what you sell and how you work. We will show you what matters to you, on a call or on WhatsApp.</p>
            <div className="nx-card mt-8 max-w-[520px] bg-nx-mint-tint p-6"><CheckList items={['Free, with no obligation', 'Shown for your kind of business', 'Help with your menu, printer and staff setup']} /></div>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href={SITE.phoneTel} className="nx-btn nx-btn-light"><Phone className="h-4 w-4" />Call {SITE.phoneDisplay}</a>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-light"><MessageCircle className="h-4 w-4" />WhatsApp</a>
            </div>
          </div>
          <div className="nx-rise min-w-0" style={{ animationDelay: '140ms' }}>
            <DemoForm
              businesses={INDUSTRIES.map((i) => i.name)}
              interests={FEATURE_GROUPS.map((g) => g.name)}
              whatsappNumber={number}
            />
          </div>
        </div>
      </section>

      <Band>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-32 lg:self-start"><SectionTitle kicker="What happens next" title="Simple, no-pressure steps." /></div>
          <ol className="relative space-y-6 before:absolute before:bottom-4 before:left-[23px] before:top-4 before:w-[2px] before:bg-nx-ink/20 before:content-['']">
            {STEPS.map((s, i) => (
              <li key={s.t} className="relative flex gap-5">
                <span className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold font-head text-[18px] font-extrabold shadow-[3px_3px_0_#0B1026]">{i + 1}</span>
                <div className="nx-card min-w-0 flex-1 p-6">
                  <h3 className="text-[22px] font-bold leading-tight">{s.t}</h3>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-nx-ink/70">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      <Band tone="dark">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="nx-kicker">Or try it yourself</p>
            <h2 className="mt-4 text-[clamp(30px,3.8vw,52px)] font-extrabold leading-[1.02]">Start free and <span className="text-nx-gold">explore.</span></h2>
            <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-white/80">Sign in with Google and a sample menu is ready to bill from. Seven days, every feature, no card.</p>
            <Link href="/register" className="nx-btn nx-btn-gold mt-8">Start free <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <Shot name="dashboard" />
        </div>
      </Band>
    </PageShell>
  );
}
