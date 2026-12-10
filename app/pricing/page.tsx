import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { PageShell, Band, SectionTitle, FAQList, ClosingCTA, Breadcrumbs } from '@/components/site/PageShell';
import { PrimaryCTA, GhostCTA, Eyebrow } from '@/components/site/Site';
import { Shot } from '@/components/site/Shot';
import { iconFor, toneFor } from '@/components/site/Art';
import { SITE } from '@/components/site/siteConfig';
import { FEATURES, FEATURE_GROUPS, PLAN } from '@/lib/marketing/catalog';

export const metadata: Metadata = {
  title: 'Pricing | Bill Nexa',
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
  { q: 'How do I pay?', a: 'From the Billing page in the app, through Cashfree’s payment page, by UPI, card or net banking. We never see your card or UPI details.' },
  { q: 'What happens when my plan ends?', a: 'Billing pauses until you pay again, and your online ordering page stops taking orders. Your data stays in your account.' },
  { q: 'Do I need to buy hardware from you?', a: 'No. Use the phone, tablet or computer you have. A thermal printer and a barcode scanner are optional; the hardware page lists what works.' },
  { q: 'I have several branches. How is that priced?', a: 'Each branch is its own outlet account with its own plan, and branches can share their figures with a group owner.' },
];

const INCLUDED = ['Every feature', 'Unlimited bills and staff', 'No commission', 'No autopay'];

export default function PricingPage() {
  const best = PLAN.options.find((o) => o.months === 12)!;
  const others = PLAN.options.filter((o) => o.months !== 12);
  return (
    <PageShell>
      <section className="nx-gridbg relative border-b-[1.5px] border-nx-ink pb-20 pt-[136px]">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Pricing' }]} />
          <div className="grid items-end gap-8 lg:grid-cols-[1.35fr_1fr]">
            <div className="nx-rise">
              <Eyebrow>Pricing</Eyebrow>
              <h1 className="mt-6 text-[clamp(42px,6.4vw,92px)] font-extrabold leading-[0.95]">One plan. <span className="nx-mark">{SITE.budgetLine}</span></h1>
            </div>
            <p className="nx-rise text-[18px] leading-[1.6] text-nx-ink/75" style={{ animationDelay: '120ms' }}>
              Try everything free for {PLAN.trialDays} days, no card needed. Then pay for as many months as you like, in advance. Every feature is included, there is no commission, and nothing renews by itself.
            </p>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-12">
            {/* best value */}
            <div className="nx-pop nx-blue-bg relative flex flex-col rounded-[22px] border-[1.5px] border-nx-ink p-8 shadow-[8px_8px_0_#FFB81C] lg:col-span-5 lg:p-10">
              <span className="absolute -top-4 left-8 rounded-lg border-[1.5px] border-nx-ink bg-nx-gold px-3 py-1 font-head text-[14px] font-extrabold text-nx-ink">Best value</span>
              <p className="font-head text-[20px] font-bold">{best.label}</p>
              <p className="mt-4 font-head text-[clamp(64px,8vw,104px)] font-extrabold leading-none tracking-[-0.05em]">₹{best.price.toLocaleString('en-IN')}</p>
              <p className="mt-3 text-[16px] text-white/85">₹{perMonth(best)} a month, paid once</p>
              <p className="mt-2 inline-block self-start rounded-lg bg-nx-gold px-3 py-1 text-[15px] font-bold text-nx-ink">Save ₹{(PLAN.monthly * 12 - PLAN.yearly).toLocaleString('en-IN')} against monthly</p>
              <ul className="mt-8 grid gap-3 border-t border-white/30 pt-6 text-[15.5px] sm:grid-cols-2">
                {INCLUDED.map((t) => (
                  <li key={t} className="flex items-center gap-2.5"><span className="grid h-5 w-5 place-items-center rounded-md border-[1.5px] border-nx-ink bg-nx-gold text-nx-ink"><Check className="h-3 w-3" strokeWidth={3} /></span>{t}</li>
                ))}
              </ul>
            </div>

            {/* the other three */}
            <div className="flex flex-col gap-4 lg:col-span-7">
              {others.map((o, i) => (
                <div key={o.months} className="nx-card nx-card-hover nx-rise grid items-center gap-4 p-6 sm:grid-cols-[auto_1fr_auto] sm:gap-7" style={{ animationDelay: `${i * 90 + 100}ms` }}>
                  <span className="grid h-14 w-14 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold-tint font-head text-[26px] font-extrabold">{o.months}</span>
                  <div>
                    <p className="font-head text-[22px] font-bold leading-tight">{o.label}</p>
                    <p className="mt-1 text-[14.5px] text-nx-ink/70">{o.months === 1 ? 'Paid for one month' : `₹${perMonth(o)} a month, paid once`}</p>
                    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-nx-ink/75">
                      {INCLUDED.map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-nx-blue" strokeWidth={3} />{t}</li>)}
                    </ul>
                  </div>
                  <p className="font-head text-[40px] font-extrabold leading-none tracking-[-0.04em]">₹{o.price.toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-7">
            <PrimaryCTA>Start your {PLAN.trialDays}-day free trial</PrimaryCTA>
            <GhostCTA href="/billing">Already with us? Pay in the app</GhostCTA>
          </div>
          <p className="mt-5 text-[13px] text-nx-ink/65">Prices in Indian rupees. Payments are processed by Cashfree. See the <Link href="/refund-policy" className="underline underline-offset-4">refund policy</Link>.</p>
        </div>
      </section>

      <Band>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionTitle kicker="How paying works" title="Pay for the months you want, from inside the app." intro="Open Billing Plan, choose 1, 3, 6 or 12 months, and pay on Cashfree’s page. The months are added to the end of your current period, so paying early never wastes a day." />
            <ol className="mt-8 flex flex-wrap gap-3 text-[14px] font-semibold">
              {['Open Billing Plan', 'Choose your months', 'Pay on Cashfree'].map((t, i) => (
                <li key={t} className="flex items-center gap-2 rounded-lg border-[1.5px] border-nx-ink bg-white px-3 py-2"><span className="grid h-6 w-6 place-items-center rounded-md bg-nx-ink text-[12px] text-nx-gold">{i + 1}</span>{t}</li>
              ))}
            </ol>
          </div>
          <div className="relative">
            <div className="absolute -bottom-3 -left-3 hidden h-full w-full rounded-[18px] bg-nx-gold lg:block" aria-hidden="true" />
            <div className="relative"><Shot name="billing" /></div>
          </div>
        </div>
      </Band>

      <Band tone="paper">
        <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionTitle kicker="Included in every plan" title={`All ${FEATURES.length} features. No add-ons.`} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {FEATURE_GROUPS.map((g, gi) => {
              const t = toneFor(g.id);
              return (
                <div key={g.id} className={`nx-card p-6 ${gi % 5 === 0 ? 'sm:col-span-2' : ''}`}>
                  <p className="inline-block rounded-md px-2.5 py-1 font-head text-[15px] font-bold" style={{ background: t.bg, color: t.fg }}>{g.name}</p>
                  <ul className={`mt-4 grid gap-x-6 gap-y-2.5 ${gi % 5 === 0 ? 'sm:grid-cols-2' : ''}`}>
                    {FEATURES.filter((f) => f.group === g.id).map((f) => {
                      const Icon = iconFor(f.slug);
                      return (
                        <li key={f.slug} className="flex items-center gap-2.5 text-[15.5px]">
                          <Icon className="h-4 w-4 shrink-0 text-nx-blue" />
                          <Link href={`/features/${f.slug}`} className="hover:text-nx-blue hover:underline">{f.name}</Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </Band>

      <Band tone="dark">
        <SectionTitle kicker="Example setups" title="What outlets like yours use." intro="The plan is the same for everyone. What changes is the hardware you put on the counter." />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {SETUPS.map((s, i) => (
            <div key={s.title} className="relative rounded-[18px] border-[1.5px] border-white/80 p-7 shadow-[5px_5px_0_#3347FF]">
              <span className="font-head text-[56px] font-extrabold leading-none text-nx-gold/90">0{i + 1}</span>
              <p className="mt-2 font-head text-[26px] font-bold leading-tight">{s.title}</p>
              <ul className="mt-4 space-y-2 text-[15px] text-white/80">
                {s.has.map((h) => <li key={h} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-nx-gold" />{h}</li>)}
              </ul>
              <p className="mt-5 inline-block rounded-lg bg-nx-gold px-3 py-1 text-[13.5px] font-bold text-nx-ink">{s.plan}</p>
            </div>
          ))}
        </div>
        <p className="mt-10"><Link href="/hardware" className="inline-flex items-center gap-2 font-semibold text-nx-gold underline underline-offset-4">See the hardware that works <ArrowRight className="h-4 w-4" /></Link></p>
      </Band>

      <Band>
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div className="lg:sticky lg:top-32 lg:self-start"><SectionTitle kicker="Questions" title="About pricing." /></div>
          <FAQList items={FAQS} />
        </div>
        <p className="mt-10 text-[15px] text-nx-ink/75">Still have a question? Call <a href={SITE.phoneTel} className="text-nx-blue underline underline-offset-4">{SITE.phoneDisplay}</a> or <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="text-nx-blue underline underline-offset-4">message us on WhatsApp</a>.</p>
      </Band>

      <ClosingCTA title="Seven days, every feature, no card." />
    </PageShell>
  );
}
