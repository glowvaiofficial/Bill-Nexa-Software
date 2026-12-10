import type { Metadata } from 'next';
import Link from 'next/link';
import { INTEGRATIONS } from '@/lib/marketing/catalog';
import { PageShell, Breadcrumbs, ClosingCTA } from '@/components/site/PageShell';
import { PrimaryCTA, GhostCTA, Eyebrow } from '@/components/site/Site';
import { iconFor, toneFor } from '@/components/site/Art';

export const metadata: Metadata = {
  title: 'Integrations | Bill Nexa',
  description: 'Google sign-in, Razorpay, UPI QR on bills, WhatsApp, thermal printers, Google Gemini, Zomato and Swiggy entry, barcode scanners and CSV and GSTR-1 export.',
  alternates: { canonical: '/integrations' },
};

export default function IntegrationsPage() {
  const loop = [...INTEGRATIONS, ...INTEGRATIONS];
  return (
    <PageShell>
      <section className="nx-gridbg relative overflow-hidden border-b-[1.5px] border-nx-ink pb-0 pt-[136px]">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Integrations' }]} />
          <div className="nx-rise mx-auto max-w-[900px] text-center">
            <div className="flex justify-center"><Eyebrow>Integrations</Eyebrow></div>
            <h1 className="mt-6 text-[clamp(42px,6.4vw,92px)] font-extrabold leading-[0.95]">Works with what you <span className="nx-mark">already use</span>.</h1>
            <p className="mx-auto mt-6 max-w-[600px] text-[18px] leading-[1.6] text-nx-ink/75">Sign-in, payments, printers, scanners, WhatsApp and the delivery platforms. Each one says plainly how it connects.</p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
              <PrimaryCTA>Start free</PrimaryCTA>
              <GhostCTA href="/hardware">Hardware that works</GhostCTA>
            </div>
          </div>
        </div>
        <div className="nx-marquee mt-14 overflow-hidden border-t-[1.5px] border-nx-ink bg-nx-ink py-4 text-white" aria-hidden="true">
          <div className="nx-marquee-track">
            {loop.map((i, k) => (
              <span key={k} className="mx-6 flex items-center gap-3 whitespace-nowrap font-head text-[22px] font-bold">
                <span className="h-2.5 w-2.5 rotate-45 bg-nx-gold" />{i.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-[1280px] px-5 lg:px-10">
        <p className="nx-kicker">Connected today</p>
        <h2 className="mt-4 max-w-[760px] text-[clamp(30px,3.8vw,52px)] font-extrabold leading-[1.02]">{INTEGRATIONS.length} things it works with today.</h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {INTEGRATIONS.map((i, k) => {
            const t = toneFor(i.slug);
            const Icon = iconFor(i.slug);
            const wide = [0, 1, 5, 6, 7, 8].includes(k) || k > 8;
            return (
              <div key={i.name} className={`nx-card nx-card-hover flex min-w-0 flex-col p-6 ${wide ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
                <span className="grid h-14 w-14 place-items-center rounded-xl border-[1.5px] border-nx-ink shadow-[3px_3px_0_#0B1026]" style={{ background: t.bg, color: t.fg }}><Icon className="h-6 w-6" /></span>
                <h3 className="mt-5 text-[24px] font-bold leading-tight">{i.name}</h3>
                <p className="mt-2 inline-block self-start rounded-md px-2 py-0.5 text-[13.5px] font-bold" style={{ background: t.bg, color: t.fg }}>{i.what}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-nx-ink/75">{i.detail}</p>
              </div>
            );
          })}
        </div>
        <div className="nx-dark mt-12 flex flex-col items-start justify-between gap-4 rounded-[18px] border-[1.5px] border-nx-ink p-7 shadow-[6px_6px_0_#FFB81C] sm:flex-row sm:items-center">
          <p className="max-w-[720px] text-[17px]">Need something else connected? <Link href="/contact" className="font-bold text-nx-gold underline underline-offset-4">Tell us</Link>, and we will say honestly whether it is possible.</p>
          <Link href="/contact" className="nx-btn nx-btn-gold nx-btn-sm">Contact us</Link>
        </div>
      </section>
      <ClosingCTA title="Connect your printer and your phone, and go." />
    </PageShell>
  );
}
