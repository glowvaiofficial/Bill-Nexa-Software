import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { PageShell, Band, SectionTitle, FAQList, ClosingCTA, Breadcrumbs } from '@/components/site/PageShell';
import { PrimaryCTA, GhostCTA, Eyebrow } from '@/components/site/Site';
import { Shot } from '@/components/site/Shot';
import { SITE } from '@/components/site/siteConfig';
import { FEATURES, FEATURE_GROUPS, PLAN } from '@/lib/marketing/catalog';

export const metadata: Metadata = {
  title: 'Pricing | Vyapar Deepam',
  description: `${PLAN.trialDays} days free, then ₹${PLAN.monthly} a month or ₹${PLAN.yearly.toLocaleString('en-IN')} a year. Every feature included, paid in advance, nothing renews by itself.`,
  alternates: { canonical: '/pricing' },
};

const perMonth = (o: { months: number; price: number }) => Math.round(o.price / o.months);

const SETUPS = [
  { title: 'Tiffin centre or juice counter', has: ['One phone or tablet for billing', 'A 58 mm Bluetooth printer, or WhatsApp bills', 'Khata for regulars'], plan: '1 or 3 months to start' },
  { title: 'Restaurant with 12 tables', has: ['A counter computer or tablet', 'An 80 mm USB printer for bill and KOT', 'Table QR codes and a kitchen screen', 'Staff PINs and Theft Control'], plan: '12 months, best value' },
  { title: 'Cloud kitchen', has: ['A counter laptop', 'Kitchen display on a tablet', 'Online ordering link', 'Zomato and Swiggy entry'], plan: '6 or 12 months' },
  { title: 'Bakery or kirana with a shelf', has: ['A counter computer and a USB barcode scanner', 'Products, purchases and expiry batches', 'Khata and loyalty'], plan: '12 months, best value' },
];

const FAQS = [
  { q: 'Is there a free trial?', a: `Yes. Every new outlet gets ${PLAN.trialDays} days free from sign-up, with every feature and no card needed.` },
  { q: 'Does my plan renew by itself?', a: 'No. You pay for 1, 3, 6 or 12 months at a time. Nothing is charged again unless you choose to pay again.' },
  { q: 'What if I pay before my current period ends?', a: 'The new months are added to the end of your current period, so you never lose days you have paid for.' },
  { q: 'Are some features only in a higher plan?', a: 'No. There is one plan, and every feature is in it.' },
  { q: 'Do you charge a commission on orders?', a: 'No. Not on counter bills, table orders or your online ordering page.' },
  { q: 'How do I pay?', a: 'From the Billing page in the app, through Razorpay’s payment page, by UPI, card or net banking. We never see your card or UPI details.' },
  { q: 'What happens when my plan ends?', a: 'Billing pauses until you pay again, and your online ordering page stops taking orders. Your data stays in your account.' },
  { q: 'Do I need to buy hardware from you?', a: 'No. Use the phone, tablet or computer you have. A thermal printer and a barcode scanner are optional; the hardware page lists what works.' },
  { q: 'I have several branches. How is that priced?', a: 'Each branch is its own outlet account with its own plan, and branches can share their figures with a group owner.' },
];

export default function PricingPage() {
  return (
    <PageShell>
      <section className="pt-[124px]">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Pricing' }]} />
          <div className="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Eyebrow>Pricing</Eyebrow>
              <h1 className="mt-8 font-display text-[clamp(44px,6.4vw,100px)] leading-[0.95] tracking-tight">One plan. <em className="text-[#C8102E]">{SITE.budgetLine}</em></h1>
            </div>
            <p className="text-[18px] leading-[1.6] text-[#17130F]/75">
              Try everything free for {PLAN.trialDays} days, no card needed. Then pay for as many months as you like, in advance. Every feature is included, there is no commission, and nothing renews by itself.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLAN.options.map((o) => {
              const best = o.months === 12;
              return (
                <div key={o.months} className={`relative flex flex-col rounded-[28px] p-7 ${best ? 'bg-[#C8102E] text-white shadow-[0_40px_80px_-40px_rgba(200,16,46,0.6)]' : 'border border-[#17130F]/10 bg-white'}`}>
                  {best && <span className="absolute -top-3 left-7 rounded-full bg-[#17130F] px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white">Best value</span>}
                  <p className={`font-mono text-[11px] uppercase tracking-[0.18em] ${best ? 'text-white/75' : 'text-[#17130F]/55'}`}>{o.label}</p>
                  <p className={`mt-5 font-display text-[54px] leading-none ${best ? 'text-white' : ''}`}>₹{o.price.toLocaleString('en-IN')}</p>
                  <p className={`mt-3 text-[14px] ${best ? 'text-white/80' : 'text-[#17130F]/60'}`}>
                    {o.months === 1 ? 'Paid for one month' : `₹${perMonth(o)} a month, paid once`}
                  </p>
                  {best && <p className="mt-1 text-[14px] font-medium text-white">Save ₹{(PLAN.monthly * 12 - PLAN.yearly).toLocaleString('en-IN')} against monthly</p>}
                  <ul className={`mt-6 space-y-2 border-t pt-5 text-[14px] ${best ? 'border-white/25' : 'border-[#17130F]/10'}`}>
                    {['Every feature', 'Unlimited bills and staff', 'No commission', 'No autopay'].map((t) => (
                      <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0" />{t}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-7">
            <PrimaryCTA>Start your {PLAN.trialDays}-day free trial</PrimaryCTA>
            <GhostCTA href="/billing">Already with us? Pay in the app</GhostCTA>
          </div>
          <p className="mt-5 text-[13px] text-[#17130F]/55">Prices in Indian rupees. Payments are processed by Razorpay. See the <Link href="/refund-policy" className="underline underline-offset-4">refund policy</Link>.</p>
        </div>
      </section>

      <Band tone="paper">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionTitle kicker="How paying works" title="Pay for the months you want, from inside the app." intro="Open Billing Plan, choose 1, 3, 6 or 12 months, and pay on Razorpay’s page. The months are added to the end of your current period, so paying early never wastes a day." />
          </div>
          <Shot name="billing" />
        </div>
      </Band>

      <Band>
        <SectionTitle kicker="Included in every plan" title={`All ${FEATURES.length} features. No add-ons.`} />
        <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_GROUPS.map((g) => (
            <div key={g.id}>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C8102E]">{g.name}</p>
              <ul className="mt-4 space-y-2">
                {FEATURES.filter((f) => f.group === g.id).map((f) => (
                  <li key={f.slug} className="flex items-start gap-2 text-[16px]">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#C8102E]" />
                    <Link href={`/features/${f.slug}`} className="hover:text-[#C8102E]">{f.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Band>

      <Band tone="dark">
        <SectionTitle kicker="Example setups" title="What outlets like yours use." intro="The plan is the same for everyone. What changes is the hardware you put on the counter." />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {SETUPS.map((s) => (
            <div key={s.title} className="rounded-3xl border border-white/12 p-7">
              <p className="font-display text-[26px] leading-tight text-white">{s.title}</p>
              <ul className="mt-4 space-y-2 text-[15px] text-white/75">
                {s.has.map((h) => <li key={h} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-[#E8553F]" />{h}</li>)}
              </ul>
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E8553F]">{s.plan}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-[14px] text-white/60"><Link href="/hardware" className="underline underline-offset-4">See the hardware that works</Link></p>
      </Band>

      <Band tone="paper">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <SectionTitle kicker="Questions" title="About pricing." />
          <FAQList items={FAQS} />
        </div>
        <p className="mt-10 text-[15px] text-[#17130F]/65">Still have a question? Call <a href={SITE.phoneTel} className="text-[#C8102E] underline underline-offset-4">{SITE.phoneDisplay}</a> or <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] underline underline-offset-4">message us on WhatsApp</a>.</p>
      </Band>

      <ClosingCTA title="Seven days, every feature, no card." />
    </PageShell>
  );
}
