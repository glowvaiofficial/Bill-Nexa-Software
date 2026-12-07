import type { Metadata } from 'next';
import Link from 'next/link';
import { INTEGRATIONS } from '@/lib/marketing/catalog';
import { PageShell, PageHero, Band, SectionTitle, ClosingCTA } from '@/components/site/PageShell';
import { Art } from '@/components/site/Art';

export const metadata: Metadata = {
  title: 'Integrations | Vyapar Deepam',
  description: 'Google sign-in, Razorpay, UPI QR on bills, WhatsApp, thermal printers, Google Gemini, Zomato and Swiggy entry, barcode scanners and CSV and GSTR-1 export.',
  alternates: { canonical: '/integrations' },
};

export default function IntegrationsPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Integrations"
        title={<>Works with what you <em className="text-[#C8102E]">already use</em>.</>}
        intro="Sign-in, payments, printers, scanners, WhatsApp and the delivery platforms. Each one says plainly how it connects."
        artSlug="online-ordering"
        artLabel="Integrations"
        secondary={{ href: '/hardware', label: 'Hardware that works' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Integrations' }]}
      />
      <Band>
        <SectionTitle kicker="Connected today" title={`${INTEGRATIONS.length} things it works with today.`} />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATIONS.map((i) => (
            <div key={i.name} className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-6">
              <Art slug={i.slug} label={i.name} className="!rounded-2xl" />
              <h3 className="mt-5 font-display text-[26px] leading-tight">{i.name}</h3>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C8102E]">{i.what}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-[#17130F]/70">{i.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-12 max-w-[720px] text-[15px] text-[#17130F]/65">
          Need something else connected? <Link href="/contact" className="text-[#C8102E] underline underline-offset-4">Tell us</Link>, and we will say honestly whether it is possible.
        </p>
      </Band>
      <ClosingCTA title="Connect your printer and your phone, and go." />
    </PageShell>
  );
}
