import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, Globe, QrCode, Bike, MessageCircle, Smartphone, Store, Plus, Phone } from 'lucide-react';
import { SiteHeader, SiteFooter, FloatingWhatsApp } from '@/components/site/Site';
import { SITE } from '@/components/site/siteConfig';
import { JsonLd } from '@/components/site/PageShell';
import { TryCounter } from '@/components/site/landing/TryCounter';
import { Motion } from '@/components/site/landing/Motion';
import { Graphic, type GraphicName } from '@/components/site/landing/Graphics';
import s from '@/components/site/landing/landing.module.css';
import { INDUSTRIES, INDUSTRY_GROUPS, FEATURES, FEATURE_GROUPS, SETUP_STEPS, PLAN } from '@/lib/marketing/catalog';
import { shot, type ShotName } from '@/lib/marketing/shots';
import { TESTIMONIALS } from '@/lib/marketing/posts';
import { SITE_URL } from '@/lib/constants';

const APK = 'https://github.com/glowvaiofficial/Bill-Nexa-Software/releases/latest/download/bill-nexa-release.apk';
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const PANELS: { title: string; text: string; shot: ShotName; href: string; link: string; look: string; graphic: GraphicName }[] = [
  { title: 'The kitchen gets the ticket', text: 'Counter, table and online orders arrive oldest first, with a chime. After 15 minutes the ticket’s clock turns red.', shot: 'kitchen', href: '/features/kitchen-display', link: 'Kitchen display', look: 'bg-nx-gold', graphic: 'kitchen' },
  { title: 'The floor shows the table', text: 'Free, ordering or asking for the bill, with the running total. Guests can order from a QR code at their seat.', shot: 'floor', href: '/features/floor-plan', link: 'Floor plan and tables', look: 'bg-[#CFD6FF]', graphic: 'floor' },
  { title: 'The store room warns you early', text: 'Set a minimum for rice, oil or chicken, and see what needs a refill before the rush starts.', shot: 'raw-materials', href: '/features/inventory', link: 'Stock and ingredients', look: 'bg-[#A9E8D3]', graphic: 'stock' },
  { title: 'The cash drawer adds itself up', text: 'Opening cash, every cash bill and every rupee taken out, in one running total. You see who is on shift and what should be left.', shot: 'cash-drawer', href: '/features/cash-and-khata', link: 'Cash drawer and khata', look: 'bg-nx-ink text-white', graphic: 'cash' },
  { title: 'You close the day on one page', text: 'Bills, the cash, UPI and card split, and the cash that should be in the drawer. Print it or share it on WhatsApp.', shot: 'z-report', href: '/features/day-end-report', link: 'Day-end report', look: 'bg-nx-blue text-white', graphic: 'day' },
];

const CHANNELS = [
  { icon: Store, title: 'Counter', text: 'Billed on a computer, tablet or phone.', href: '/features/counter-billing' },
  { icon: QrCode, title: 'Table QR', text: 'Guests scan, order and ask for the bill.', href: '/features/table-ordering' },
  { icon: Smartphone, title: 'Waiter’s phone', text: 'Each waiter signs in with their own PIN.', href: '/features/staff-and-security' },
  { icon: Globe, title: 'Your online page', text: 'Your own link, with no commission to us.', href: '/features/online-ordering' },
  { icon: Bike, title: 'Zomato, Swiggy', text: 'Typed in once at the counter, with the commission worked out.', href: '/features/aggregator-orders' },
  { icon: MessageCircle, title: 'WhatsApp', text: 'Send the bill and your offers to the customer.', href: '/features/whatsapp-bills' },
];

const FAQS = [
  { q: 'Do I need to install anything?', a: 'No. Bill Nexa runs in the browser. Sign in with Google on a computer, tablet or phone. Guests scanning a table code need nothing at all.' },
  { q: 'Does it work without internet?', a: 'No. Bills are saved to the cloud as they are made, so the counter needs an internet connection. A phone hotspot is enough.' },
  { q: 'What does it cost?', a: `The first ${PLAN.trialDays} days are free, with no card needed. After that it is ₹${PLAN.monthly} for a month or ₹${PLAN.yearly.toLocaleString('en-IN')} for twelve months, paid in advance. Every feature is included, and nothing renews by itself.` },
  { q: 'Which printers work?', a: 'Thermal printers that use the standard ESC/POS commands, on 58, 72 or 80 mm paper, over USB or Bluetooth from Chrome or Edge. Any printer works through the browser’s print window.' },
  { q: 'Can I load my menu from a photo?', a: 'Yes. Photograph your menu card and the dishes and prices are read for you. You check every item before it is saved.' },
  { q: 'Do Zomato and Swiggy orders come in automatically?', a: 'No. They are entered at the counter with the platform order ID, then go to the kitchen and your reports. The same order cannot be entered twice.' },
  { q: 'Is my business data safe?', a: 'You sign in with Google, staff use PINs, and each outlet’s records are kept apart from every other outlet’s by checks on our servers. The security page explains how.' },
];

const wrap = 'mx-auto max-w-[1280px] px-5 lg:px-10';
const textLink = 'inline-flex min-h-11 items-center gap-2 font-bold underline decoration-2 underline-offset-[6px] hover:decoration-4';

// Each word rises out of its own line. Screen readers still get one sentence.
function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <React.Fragment key={i}>{i > 0 && ' '}<span className={s.word}><span style={{ '--d': i } as React.CSSProperties}>{w}</span></span></React.Fragment>)}</>;
}

export default function HomePage() {
  return (
    <main id="home" className={`nx-site ${s.page} min-h-screen overflow-x-clip antialiased`}>
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'Organization', name: SITE.company, brand: SITE.name, url: SITE_URL, logo: `${SITE_URL}/logo.svg`, telephone: '+91-99127-99855', areaServed: 'IN' },
        {
          '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: SITE.name, applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser',
          description: 'Billing, kitchen tickets, table QR ordering, stock, cash, khata, reports and theft control for restaurants and food outlets in India.',
          offers: [
            { '@type': 'Offer', price: String(PLAN.monthly), priceCurrency: 'INR', description: 'One month' },
            { '@type': 'Offer', price: String(PLAN.yearly), priceCurrency: 'INR', description: 'Twelve months' },
          ],
        },
      ]} />
      <Motion root="home" />
      <SiteHeader tone="light" />

      {/* Hero: a counter that works */}
      <section className="bg-nx-blue pb-16 pt-[104px] text-white lg:flex lg:min-h-[min(100vh,960px)] lg:items-center lg:pb-14">
        <div className={`${wrap} grid w-full items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14`}>
          <div className="min-w-0">
            <h1 className={`${s.h1} ${s.now}`}><Words text="Restaurant billing you can learn by tapping" /></h1>
            <p className={`${s.after} mt-6 max-w-[460px] text-[18px] text-white/90`}>Try it here. Tap a few dishes, then print. The bill comes out first and the kitchen ticket follows, as it does at your counter.</p>
            <div className={`${s.after} mt-8 flex flex-wrap gap-4`}>
              <Link href={SITE.registerUrl} className="nx-btn nx-btn-gold">Start {PLAN.trialDays} days free <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/demo" className="nx-btn nx-btn-light">Book a demo</Link>
            </div>
            <p className="mt-8 text-[15.5px] text-white/90">No card needed. {rupees(PLAN.monthly)} a month after the free days.</p>
            <a href={APK} download className={`${textLink} text-[15.5px]`}><Smartphone className="h-4 w-4" />Download the Android app (APK)</a>
          </div>
          <TryCounter />
        </div>
      </section>

      {/* What happens after the bill */}
      <section id="product" className="py-24 lg:py-32">
        <div className={wrap}>
          <h2 data-r className={`${s.h2} max-w-[900px]`}><Words text="One bill at the counter keeps the whole outlet up to date" /></h2>
          <div className={`${s.stack} mt-14`}>
            {PANELS.map((p, i) => {
              const img = shot(p.shot);
              return (
                <article key={p.title} data-panel className={`${s.panel} ${p.look}`} style={{ '--i': i } as React.CSSProperties}>
                  <div className="p-7 pb-0 sm:p-10 sm:pb-0 lg:p-12 lg:pr-8">
                    <h3 className="text-[clamp(28px,3vw,42px)] font-bold leading-[1.05]">{p.title}</h3>
                    <p className="mt-5 max-w-[420px] text-[17.5px]">{p.text}</p>
                    <Link href={p.href} className={`${textLink} mt-5`}>{p.link} <ArrowRight className="h-4 w-4" /></Link>
                    <Graphic name={p.graphic} />
                  </div>
                  <div className={s.screen} data-r><Image src={img.src} width={img.width} height={img.height} alt={img.alt} sizes="(min-width: 1024px) 60vw, 100vw" /></div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Where orders come from */}
      <section className="bg-nx-ink py-24 text-white lg:py-32">
        <div className={wrap}>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <h2 data-r className={`${s.h2} max-w-[760px]`}><Words text="Six ways to reach your customers, one place to run them" /></h2>
            <Link href="/integrations" className={`${textLink} shrink-0`}>What Bill Nexa works with <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className={`${s.rail} mt-14`} data-r>
            <div className={s.tickets}>
              {CHANNELS.map((c, i) => (
                <Link key={c.title} href={c.href} className={s.ticket} style={{ '--d': i } as React.CSSProperties}>
                  <c.icon className="h-8 w-8 text-nx-blue" strokeWidth={1.8} />
                  <h3 className="mt-6 text-[23px] font-bold leading-[1.05]">{c.title}</h3>
                  <p className="mt-3 text-[15.5px] !leading-snug">{c.text}</p>
                  <ArrowUpRight className="mt-auto h-5 w-5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Printing */}
      <section className="bg-[#E6EAF6] py-24 lg:py-32">
        <div className={`${wrap} grid items-center gap-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}>
          <div>
            <h2 className={s.h2}>Keep the thermal printer you already have</h2>
            <p className="mt-6 max-w-[500px] text-[18px]">Bill Nexa prints on 58, 72 and 80 mm rolls over USB or Bluetooth, straight from Chrome or Edge. The bill is cut, the printer waits four seconds for you to tear it off, then the kitchen ticket prints.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link href="/printing" className="nx-btn nx-btn-primary">Set up a printer</Link>
              <Link href="/hardware" className={textLink}>Check your hardware <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
          <div className={s.rolls} data-r role="img" aria-label="The same bill on 58, 72 and 80 mm paper, drawn to scale">
            {[58, 72, 80].map((mm) => (
              <div key={mm} className={s.roll} style={{ '--w': mm, '--d': (mm - 58) / 11 } as React.CSSProperties}>
                <div className={s.slip}>
                  <p>Your Outlet</p>
                  <ul>{[['1 Biryani', '260'], ['2 Naan', '90'], ['1 Lassi', '90'], ['CGST', '11'], ['SGST', '11']].map(([a, b]) => <li key={a}><span>{a}</span><span>{b}.00</span></li>)}</ul>
                  <strong><span>Total</span><span>₹462</span></strong>
                </div>
                <b>{mm} mm</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Outlets */}
      <section className="py-24 lg:py-32">
        <div className={wrap}>
          <h2 className={`${s.h2} max-w-[800px]`}>Find your kind of outlet</h2>
          <div className={`${s.outlets} mt-14 space-y-12`}>
            {INDUSTRY_GROUPS.map((g) => (
              <div key={g.id} data-r className="grid gap-4 lg:grid-cols-[240px_1fr] lg:gap-10">
                <h3 className="text-[18px] font-bold !tracking-normal text-nx-blue lg:pt-3">{g.name}</h3>
                <ul className="flex flex-wrap gap-x-8 gap-y-2 font-head text-[clamp(26px,3.3vw,46px)] font-semibold leading-[1.2] tracking-[-0.035em]">
                  {INDUSTRIES.filter((i) => i.group === g.id).map((i, n) => <li key={i.slug} style={{ '--d': n } as React.CSSProperties}><Link href={`/industries/${i.slug}`} className="inline-block py-1">{i.name}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Price, and everything in it */}
      <section className="bg-nx-gold py-24 lg:py-32">
        <div className={wrap}>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-20">
            <div>
              <h2 className={s.h2}>One plan with all {FEATURES.length} features</h2>
              <p className="mt-6 max-w-[500px] text-[18px]">Use it free for {PLAN.trialDays} days. Then pay for as many months as you like through Cashfree. It never renews by itself, and we take no commission on your orders.</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <Link href={SITE.registerUrl} className="nx-btn nx-btn-primary">Start {PLAN.trialDays} days free</Link>
                <Link href="/pricing" className={textLink}>Read the pricing page <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
            <dl data-r className={`${s.prices} self-center`}>
              {PLAN.options.map((o, i) => {
                const saved = PLAN.monthly * o.months - o.price;
                return (
                  <div key={o.months} className="flex items-baseline justify-between gap-4 py-4" style={{ '--d': i } as React.CSSProperties}>
                    <dt className="text-[18px] font-semibold">{o.label}{saved > 0 && <span className="ml-3 inline-block rounded-md bg-nx-ink px-2.5 py-1 text-[14px] text-white">Save {rupees(saved)}</span>}</dt>
                    <dd className="font-head text-[clamp(32px,4vw,54px)] font-bold leading-none tracking-[-0.045em]">{rupees(o.price)}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
          <div className="mt-20 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_GROUPS.map((g) => (
              <div key={g.id}>
                <h3 className="text-[21px] font-bold">{g.name}</h3>
                <ul className="mt-2">
                  {FEATURES.filter((f) => f.group === g.id).map((f) => <li key={f.slug}><Link href={`/features/${f.slug}`} className="inline-flex min-h-9 items-center text-[16.5px] underline-offset-4 hover:underline max-lg:min-h-11">{f.name}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Setup */}
      <section className="py-24 lg:py-32">
        <div className={wrap}>
          <h2 className={`${s.h2} max-w-[860px]`}>From Google sign-in to your first bill in six steps</h2>
          <ol className={`${s.steps} mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3`}>
            {SETUP_STEPS.map((st, i) => (
              <li key={st.title} data-r style={{ '--d': i % 3 } as React.CSSProperties}>
                <span className="inline-block font-head text-[64px] font-bold leading-none tracking-[-0.05em] text-nx-blue">{i + 1}</span>
                <h3 className="mt-4 text-[24px] font-bold leading-tight">{st.title}</h3>
                <p className="mt-3 max-w-[380px] text-[16.5px] text-nx-ink/80">{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Shown only when real quotes have been added to lib/marketing/posts.ts */}
      {TESTIMONIALS.length > 0 && (
        <section className="bg-[#E6EAF6] py-24">
          <div className={`${wrap} grid gap-10 md:grid-cols-2 lg:grid-cols-3`}>
            {TESTIMONIALS.map((t) => (
              <figure key={t.name + t.outlet}>
                <blockquote className="font-head text-[24px] font-semibold leading-snug">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 text-[15px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {t.photo && <img src={t.photo} alt={t.name} className="h-11 w-11 rounded-full object-cover" />}
                  <span><b>{t.name}</b><br />{t.outlet}{t.place ? `, ${t.place}` : ''}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Questions */}
      <section className="bg-[#E6EAF6] py-24 lg:py-32">
        <div className={`${wrap} grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]`}>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className={s.h2}>Questions owners ask</h2>
            <Link href="/faq" className={`${textLink} mt-6`}>All questions <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className={`${s.faq} border-t border-nx-ink/30`}>
            {FAQS.map((f) => (
              <details key={f.q} className="group border-b border-nx-ink/30">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-head text-[21px] font-semibold leading-snug tracking-[-0.02em]">{f.q}<Plus className="h-6 w-6 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" /></summary>
                <p className="max-w-[680px] pb-6 text-[17px]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />

      {/* Close */}
      <section className="bg-nx-blue py-24 text-white lg:py-36">
        <div className={wrap}>
          <h2 data-r className="max-w-[1100px] text-[clamp(48px,8.4vw,128px)] font-bold leading-[.92] !tracking-[-0.055em]"><Words text="Open your first bill today" /></h2>
          <div className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-5">
            <Link href={SITE.registerUrl} className="nx-btn nx-btn-gold">Start {PLAN.trialDays} days free <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/demo" className="nx-btn nx-btn-light">Book a demo</Link>
            <a href={SITE.phoneTel} className={`${textLink} sm:ml-3`}><Phone className="h-4 w-4" />Call {SITE.phoneDisplay}</a>
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className={textLink}><MessageCircle className="h-4 w-4" />WhatsApp us</a>
          </div>
        </div>
      </section>

      <SiteFooter cta={false} />
      {/* On phones and tablets the button would sit on the demo keys; the closing section has the link instead. */}
      <div className="hidden lg:block"><FloatingWhatsApp /></div>
    </main>
  );
}
