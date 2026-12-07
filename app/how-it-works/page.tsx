import type { Metadata } from 'next';
import { SETUP_STEPS } from '@/lib/marketing/catalog';
import { PageShell, PageHero, Band, SectionTitle, ClosingCTA } from '@/components/site/PageShell';
import { Art } from '@/components/site/Art';
import { Shot } from '@/components/site/Shot';

export const metadata: Metadata = {
  title: 'How it works | Vyapar Deepam',
  description: 'From sign-in to your first bill in six steps: outlet details, menu, printer, staff and billing.',
  alternates: { canonical: '/how-it-works' },
};

export default function HowItWorksPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="How it works"
        title={<>From sign-in to your <em className="text-[#C8102E]">first bill</em>.</>}
        intro="No installation and no IT team. Six steps, in the order you will do them, and most outlets are billing the same day."
        artSlug="counter-billing"
        artLabel="Counter billing"
        secondary={{ href: '/help', label: 'Step-by-step guides' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'How it works' }]}
      />
      <Band>
        <SectionTitle kicker="Six steps" title="Set up once, then just bill." />
        <ol className="mt-14 space-y-20">
          {SETUP_STEPS.map((s, i) => (
            <li key={s.title} className={`grid items-center gap-10 lg:grid-cols-2 ${i % 2 ? 'lg:[&>div:first-child]:order-2' : ''}`}>
              <div className="min-w-0">
                <span className="font-mono text-[12px] text-[#C8102E]">STEP 0{i + 1}</span>
                <h3 className="mt-3 font-display text-[clamp(30px,3.6vw,48px)] leading-[1.02]">{s.title}</h3>
                <p className="mt-4 max-w-[520px] text-[17px] leading-[1.6] text-[#17130F]/75">{s.text}</p>
              </div>
              <div className="min-w-0">{s.shot ? <Shot name={s.shot} /> : <Art slug={s.slug} label={s.title} />}</div>
            </li>
          ))}
        </ol>
      </Band>
      <ClosingCTA title="Six steps. Start with the first." />
    </PageShell>
  );
}
