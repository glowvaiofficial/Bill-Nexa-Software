import type { Metadata } from 'next';
import Link from 'next/link';
import { SETUP_STEPS } from '@/lib/marketing/catalog';
import { PageShell, Breadcrumbs, ClosingCTA } from '@/components/site/PageShell';
import { PrimaryCTA, GhostCTA, Eyebrow } from '@/components/site/Site';
import { Art, iconFor, toneFor } from '@/components/site/Art';
import { Shot } from '@/components/site/Shot';

export const metadata: Metadata = {
  title: 'How it works | Bill Nexa',
  description: 'From sign-in to your first bill in six steps: outlet details, menu, printer, staff and billing.',
  alternates: { canonical: '/how-it-works' },
};

export default function HowItWorksPage() {
  return (
    <PageShell>
      <section className="nx-dark nx-gridbg-dark relative overflow-hidden pb-20 pt-[136px]">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <div className="[&_nav]:text-white/70 [&_nav_a:hover]:text-nx-gold"><Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'How it works' }]} /></div>
          <div className="grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div className="nx-rise">
              <Eyebrow>How it works</Eyebrow>
              <h1 className="mt-6 text-[clamp(44px,6.6vw,96px)] font-extrabold leading-[0.94]">From sign-in to your <span className="text-nx-gold">first bill</span>.</h1>
              <p className="mt-6 max-w-[560px] text-[18px] leading-[1.6] text-white/80">No installation and no IT team. Six steps, in the order you will do them, and most outlets are billing the same day.</p>
              <div className="mt-9 flex flex-wrap items-center gap-6">
                <PrimaryCTA>Start free</PrimaryCTA>
                <Link href="/help" className="inline-flex items-center gap-2 font-bold text-white underline decoration-nx-gold decoration-[3px] underline-offset-[6px] hover:text-nx-gold">Step-by-step guides</Link>
              </div>
            </div>
            <ol className="hidden grid-cols-3 gap-3 lg:grid" aria-hidden="true">
              {SETUP_STEPS.map((s, i) => {
                const Icon = iconFor(s.slug);
                return <li key={s.title} className="grid aspect-square place-items-center rounded-2xl border-[1.5px] border-white/80 bg-white/5 text-nx-gold"><span className="text-center"><Icon className="mx-auto h-7 w-7" /><span className="mt-2 block font-head text-[22px] font-extrabold text-white">0{i + 1}</span></span></li>;
              })}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-[1280px] px-5 lg:px-10">
        <p className="nx-kicker">Six steps</p>
        <h2 className="mt-4 max-w-[760px] text-[clamp(30px,3.8vw,52px)] font-extrabold leading-[1.02]">Set up once, then <span className="nx-mark">just bill</span>.</h2>
        <ol className="relative mt-16 space-y-16 lg:space-y-24">
          <span className="absolute bottom-0 left-[27px] top-0 hidden w-[3px] bg-nx-ink/15 sm:block lg:left-1/2 lg:-ml-[1.5px]" aria-hidden="true" />
          {SETUP_STEPS.map((s, i) => {
            const t = toneFor(s.slug);
            const flip = i % 2 === 1;
            return (
              <li key={s.title} className="relative grid items-center gap-8 sm:pl-20 lg:grid-cols-2 lg:gap-24 lg:pl-0">
                <span className="absolute left-0 top-0 z-10 grid h-14 w-14 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold font-head text-[24px] font-extrabold shadow-[4px_4px_0_#0B1026] lg:left-1/2 lg:-ml-7 lg:top-1/2 lg:-mt-7">{i + 1}</span>
                <div className={`min-w-0 ${flip ? 'lg:order-2' : ''}`}>
                  <p className="font-head text-[clamp(80px,10vw,140px)] font-extrabold leading-[0.8] tracking-[-0.06em]" style={{ color: t.soft }} aria-hidden="true">0{i + 1}</p>
                  <h3 className="mt-3 text-[clamp(28px,3.4vw,44px)] font-extrabold leading-[1.04]">{s.title}</h3>
                  <p className="mt-4 max-w-[500px] text-[17px] leading-[1.6] text-nx-ink/75">{s.text}</p>
                </div>
                <div className={`min-w-0 ${flip ? 'lg:order-1' : ''}`}>{s.shot ? <Shot name={s.shot} /> : <Art slug={s.slug} label={s.title} />}</div>
              </li>
            );
          })}
        </ol>
        <div className="mt-16 flex justify-center"><GhostCTA href="/help">Step-by-step guides for each part</GhostCTA></div>
      </section>
      <ClosingCTA title="Six steps. Start with the first." />
    </PageShell>
  );
}
