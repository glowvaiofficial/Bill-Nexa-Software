import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Globe, QrCode, Bike, MessageCircle, Smartphone, Store, ShieldCheck, Camera, Printer, LogIn, BadgeIndianRupee, Wifi, Check, X as XIcon, BellRing, PackageSearch, Send } from 'lucide-react';
import { SiteHeader, SiteFooter, PrimaryCTA, GhostCTA, Eyebrow, FloatingWhatsApp } from '@/components/site/Site';
import { SITE } from '@/components/site/siteConfig';
import { TopicCard, FAQList, JsonLd } from '@/components/site/PageShell';
import { Shot } from '@/components/site/Shot';
import { ShowcaseTabs, type ShowcaseItem } from '@/components/site/ShowcaseTabs';
import { iconFor, toneFor } from '@/components/site/Art';
import { INDUSTRIES, INDUSTRY_GROUPS, FEATURES, FEATURE_GROUPS, SETUP_STEPS, PLAN } from '@/lib/marketing/catalog';
import { TESTIMONIALS } from '@/lib/marketing/posts';
import { SITE_URL } from '@/lib/constants';

const FACTS = [
  { value: String(FEATURES.length), label: 'features, all in one plan' },
  { value: String(INDUSTRIES.length), label: 'kinds of outlet it is built for' },
  { value: '₹0', label: 'to install: it runs in the browser' },
  { value: `${PLAN.trialDays} days`, label: 'free, with no card needed' },
];

const WORKS_WITH = ['Google sign-in', 'Cashfree', 'UPI QR', 'WhatsApp', 'Google Gemini', 'Zomato*', 'Swiggy*', 'USB printers', 'Bluetooth printers', 'Barcode scanners', 'CSV & GSTR-1'];

const SHOWCASE: ShowcaseItem[] = [
  {
    tab: 'Billing', title: 'A counter your staff learn in a day.', href: '/features/counter-billing', link: 'Counter billing',
    text: 'Dishes by category with half and full prices, search and barcode scan. Cash, UPI, card, split or khata, with coupons, points and tips at checkout.',
    points: ['GST split into CGST and SGST', 'Invoice numbers that never repeat across counters', 'Bill and kitchen ticket in one tap'], shot: 'pos', phone: 'receipt',
  },
  {
    tab: 'Kitchen', title: 'The kitchen sees every order, oldest first.', href: '/features/kitchen-display', link: 'Kitchen display',
    text: 'Orders from the counter, the tables, your online page and the delivery platforms arrive as tickets, with a chime and the minutes since each order.',
    points: ['Kitchen and bar stations', 'Late tickets turn red after 15 minutes', 'Printed tickets too, if you prefer paper'], shot: 'kitchen',
  },
  {
    tab: 'Tables', title: 'Guests order from the table. You see it on the floor.', href: '/features/table-ordering', link: 'Table QR ordering',
    text: 'One QR code per table. Guests order in rounds and ask for the bill from their phone, and the floor plan shows which tables need you.',
    points: ['No app for guests', 'Free, ordering and bill requested, live', 'Running total for every table'], shot: 'floor', phone: 'guest-table',
  },
  {
    tab: 'Stock', title: 'Know what is running low before the rush.', href: '/features/inventory', link: 'Stock & ingredients',
    text: 'Ingredients with minimum levels, dish stock that sells down, packaged goods with barcodes and batches with expiry dates.',
    points: ['Low-stock and expiry alerts', 'Supplier bills that create dated batches', 'Evening count checked against sales'], shot: 'raw-materials',
  },
  {
    tab: 'Control', title: 'Know who voided what, and why.', href: '/features/theft-control', link: 'Theft Control',
    text: 'Voids, big discounts and cash out can need a manager’s PIN. Every sensitive action is recorded where nobody can edit it, and unusual patterns are flagged for the owner.',
    points: ['Audit log that cannot be edited', 'Daily exceptions per cashier', 'Alerts shared to WhatsApp in one tap'], shot: 'theft',
  },
  {
    tab: 'Reports', title: 'Close the day in a minute.', href: '/features/day-end-report', link: 'Day-end Z-report',
    text: 'Sales, the payment split, expected cash, voids, exceptions and top items on one page, for today or any day, with a WhatsApp summary.',
    points: ['Today, this week, this month', 'CSV and GSTR-1 style exports', 'A dashboard that refreshes itself'], shot: 'z-report',
  },
];

const CHANNELS = [
  { icon: Store, title: 'At the counter', text: 'Billing screen on a computer, tablet or phone.', href: '/features/counter-billing' },
  { icon: QrCode, title: 'From the table', text: 'Guests scan, order and ask for the bill.', href: '/features/table-ordering' },
  { icon: Globe, title: 'Your online page', text: 'Your own link, with no commission on orders.', href: '/features/online-ordering' },
  { icon: Bike, title: 'Zomato & Swiggy', text: 'Entered once, sent to the kitchen, commission worked out.', href: '/features/aggregator-orders' },
  { icon: MessageCircle, title: 'On WhatsApp', text: 'Bills, offers and the day’s summary.', href: '/features/whatsapp-bills' },
  { icon: Smartphone, title: 'From a waiter’s phone', text: 'Each person signs in with their own PIN.', href: '/features/staff-and-security' },
];

const WHY = [
  { icon: Wifi, title: 'Nothing to install', text: 'Runs in Chrome or Edge on what you already have. It needs an internet connection; a phone hotspot is enough.' },
  { icon: LogIn, title: 'Sign in with Google', text: 'No password to keep. Staff use their own four-digit PIN.' },
  { icon: ShieldCheck, title: 'Theft Control built in', text: 'Approvals, an audit log and daily exceptions, without an add-on.' },
  { icon: Camera, title: 'Menu from a photo', text: 'Photograph your menu card; every dish is checked by you before it is saved.' },
  { icon: Printer, title: 'Bill and KOT on one printer', text: 'The bill is cut, the printer waits four seconds, then the kitchen ticket prints.' },
  { icon: BadgeIndianRupee, title: 'One price, every feature', text: `₹${PLAN.monthly} a month or ₹${PLAN.yearly.toLocaleString('en-IN')} a year. No add-ons, no commission, no autopay.` },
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

const STEP_ICONS = [LogIn, Camera, Printer, Send, BellRing, PackageSearch];

function Section({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={className}>
      <div className="mx-auto max-w-[1280px] px-5 lg:px-10">{children}</div>
    </section>
  );
}

function H2({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-[clamp(34px,4.6vw,62px)] font-extrabold leading-[0.98] ${className}`}>{children}</h2>;
}

function FloatChip({ className, tone, icon: Icon, children, delay = '0s' }: { className: string; tone: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; delay?: string }) {
  return (
    <div className={`nx-bob absolute z-10 hidden items-center gap-2.5 rounded-xl border-[1.5px] border-nx-ink px-3.5 py-2.5 text-[13px] font-bold shadow-[0_4px_0_#0B1026] md:flex ${tone} ${className}`} style={{ animationDelay: delay }}>
      <Icon className="h-4 w-4" />{children}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="nx-site min-h-screen overflow-x-clip antialiased">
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
      <SiteHeader />

      {/* HERO */}
      <section className="nx-gridbg relative overflow-hidden border-b-[1.5px] border-nx-ink pb-20 pt-[132px] lg:pb-28 lg:pt-[148px]">
        <div className="pointer-events-none absolute -left-32 top-24 h-[420px] w-[420px] rounded-full bg-nx-blue/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-[360px] w-[360px] rounded-full bg-nx-gold/30 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1280px] items-center gap-14 px-5 lg:grid-cols-[1fr_1.1fr] lg:px-10">
          <div className="nx-rise min-w-0">
            <Eyebrow>Billing software for food outlets · Made in India</Eyebrow>
            <h1 className="mt-7 text-[clamp(50px,7.4vw,112px)] font-extrabold leading-[0.9] tracking-[-0.05em]">
              Bill it.<br />Cook it.<br /><span className="nx-mark">Count it.</span>
            </h1>
            <p className="mt-8 max-w-[520px] text-[18px] leading-[1.6] text-nx-ink/75">
              One system for billing, kitchen tickets, table and online orders, stock, cash, khata, reports and staff control. Built for outlets that run on a counter and a notebook today.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <PrimaryCTA>Start free</PrimaryCTA>
              <Link href="/demo" className="nx-btn nx-btn-light">Book a demo</Link>
              <a
                href="https://github.com/glowvaiofficial/Bill-Nexa-Software/releases/latest/download/bill-nexa-release.apk"
                className="nx-btn nx-btn-light inline-flex items-center gap-2"
                download
              >
                <Smartphone className="h-4 w-4" />
                Download Android App (APK)
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              <span className="nx-chip"><Check className="h-4 w-4 text-nx-mint" strokeWidth={3} />{PLAN.trialDays} days free</span>
              <span className="nx-chip"><Check className="h-4 w-4 text-nx-mint" strokeWidth={3} />No card</span>
              <span className="nx-chip"><Check className="h-4 w-4 text-nx-mint" strokeWidth={3} />₹{PLAN.monthly}/month after</span>
              <span className="nx-chip"><Check className="h-4 w-4 text-nx-mint" strokeWidth={3} />Android Mobile POS</span>
            </div>
          </div>

          <div className="nx-rise relative min-w-0 pb-12 pt-4" style={{ animationDelay: '160ms' }}>
            <div className="nx-stage relative" data-tilt>
            <div className="absolute inset-x-6 bottom-6 top-8 -rotate-2 rounded-[22px] bg-nx-blue" aria-hidden="true" />
            <div className="relative [transform:translateZ(30px)]">
              <Shot name="pos" preload sizes="(min-width: 1024px) 56vw, 100vw" />
            </div>
            <div className="absolute -bottom-2 -right-2 hidden w-[28%] max-w-[190px] [transform:translateZ(90px)] sm:block lg:-right-6">
              <Shot name="receipt" sizes="190px" />
            </div>
            </div>
            <FloatChip className="-left-4 top-0 lg:-left-8" tone="bg-nx-mint text-nx-ink" icon={BellRing}>Table 4 · sent to kitchen</FloatChip>
            <FloatChip className="-right-2 top-14 lg:-right-8" tone="bg-nx-gold text-nx-ink" icon={MessageCircle} delay="1.2s">Bill shared on WhatsApp</FloatChip>
            <FloatChip className="-bottom-1 left-6 lg:left-2" tone="bg-white text-nx-ink" icon={PackageSearch} delay="2.4s">Low stock alert</FloatChip>
          </div>
        </div>
      </section>

      {/* WORKS WITH marquee */}
      <section className="nx-marquee overflow-hidden border-b-[1.5px] border-nx-ink bg-nx-gold py-4" aria-label="Works with">
        <div className="nx-marquee-track">
          {[0, 1].map((n) => (
            <ul key={n} className="flex shrink-0 items-center gap-10 pr-10 font-head text-[18px] font-bold tracking-[-0.02em]" aria-hidden={n === 1}>
              {WORKS_WITH.map((w) => (
                <li key={w} className="flex items-center gap-10 whitespace-nowrap">{w}<span className="h-2 w-2 rotate-45 bg-nx-ink" /></li>
              ))}
            </ul>
          ))}
        </div>
      </section>
      <p className="mx-auto max-w-[1280px] px-5 pt-3 text-[12.5px] text-nx-ink/60 lg:px-10">* Zomato and Swiggy orders are entered at the counter, not received automatically. <Link href="/integrations" className="font-bold text-nx-blue underline underline-offset-4">All integrations</Link></p>

      {/* FACTS */}
      <Section className="pt-14">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {FACTS.map((f, i) => (
            <div key={f.label} className={`nx-card p-6 ${['', 'bg-nx-blue-tint', 'bg-nx-gold-tint', 'bg-nx-mint-tint'][i % 4]}`}>
              <p className="font-head text-[clamp(38px,4.4vw,62px)] font-extrabold leading-none tracking-[-0.05em]">{f.value}</p>
              <p className="mt-3 text-[15px] font-medium leading-snug text-nx-ink/75">{f.label}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* SHOWCASE */}
      <Section className="pt-28" id="product">
        <Eyebrow>The product</Eyebrow>
        <H2 className="mt-5 max-w-[860px]">One system. <span className="nx-mark">Six jobs</span> at once.</H2>
        <p className="mt-5 max-w-[620px] text-[17px] text-nx-ink/70">Pick a job to see the real screen. Every picture here is the app itself, not a mock-up.</p>
        <div className="mt-12"><ShowcaseTabs items={SHOWCASE} /></div>
      </Section>

      {/* CHANNELS bento */}
      <Section className="pt-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>Every channel</Eyebrow>
            <H2 className="mt-5 max-w-[760px]">However a customer reaches you, it lands <span className="nx-mark">here</span>.</H2>
          </div>
          <GhostCTA href="/features">See every feature</GhostCTA>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {CHANNELS.map((c, i) => {
            const look = [
              'md:col-span-2 bg-nx-blue text-white',
              'bg-white',
              'bg-nx-gold',
              'bg-white',
              'bg-nx-mint-tint',
              'md:col-span-2 bg-nx-ink text-white',
            ][i];
            const dark = i === 0 || i === 5;
            return (
              <Link key={c.title} href={c.href} className={`nx-card nx-card-hover group flex min-h-[210px] flex-col justify-between p-6 ${look}`}>
                <span className={`grid h-12 w-12 place-items-center rounded-xl border-[1.5px] ${dark ? 'border-white/80 bg-white/10' : 'border-nx-ink bg-white'}`}><c.icon className={`h-6 w-6 ${dark ? 'text-white' : 'text-nx-ink'}`} /></span>
                <div>
                  <p className="font-head text-[26px] font-extrabold leading-tight tracking-[-0.03em]">{c.title}</p>
                  <p className={`mt-2 text-[15px] leading-snug ${dark ? 'text-white/80' : 'text-nx-ink/70'}`}>{c.text}</p>
                </div>
                <ArrowUpRight className="absolute right-5 top-5 h-5 w-5 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      </Section>

      {/* WHY */}
      <section className="mt-28 border-y-[1.5px] border-nx-ink bg-white py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <Eyebrow>Why Bill Nexa</Eyebrow>
              <H2 className="mt-5">Built for how a counter <span className="nx-mark">really</span> runs.</H2>
              <p className="mt-5 max-w-[420px] text-[16.5px] text-nx-ink/70">No heavy hardware, no add-ons to unlock, no training week. Open it and bill.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {WHY.map((w, i) => {
                const tones = ['bg-nx-blue-tint', 'bg-nx-gold-tint', 'bg-nx-mint-tint', 'bg-nx-coral-tint', 'bg-nx-blue-tint', 'bg-nx-gold-tint'];
                return (
                  <div key={w.title} className="nx-flat p-6 transition-colors hover:border-nx-ink">
                    <span className={`grid h-11 w-11 place-items-center rounded-xl border-[1.5px] border-nx-ink ${tones[i]}`}><w.icon className="h-5 w-5" /></span>
                    <p className="mt-5 font-head text-[22px] font-bold leading-tight tracking-[-0.03em]">{w.title}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-nx-ink/70">{w.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE / AFTER */}
      <Section className="pt-28">
        <Eyebrow>Before and after</Eyebrow>
        <H2 className="mt-5 max-w-[820px]">From the notebook to <span className="nx-mark">one screen</span>.</H2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-[18px] border-[1.5px] border-dashed border-nx-ink bg-white/60 p-7">
            <p className="font-head text-[22px] font-bold">Today, with a notebook</p>
            <ul className="mt-5 space-y-3.5">
              {['Bills written by hand, then added up at night', 'Orders shouted to the kitchen, and sometimes lost', 'Credit kept in a notebook', 'Stock counted only when it runs out', 'No record of who voided or discounted a bill', 'Platform commission worked out on a calculator, or never'].map((t) => (
                <li key={t} className="flex gap-3 text-[16.5px] leading-snug text-nx-ink/70"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-nx-coral-tint"><XIcon className="h-3 w-3 text-nx-coral" strokeWidth={3.5} /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="nx-blue-bg nx-card p-7 shadow-[0_6px_0_#FFB81C]">
            <p className="font-head text-[22px] font-bold">With Bill Nexa</p>
            <ul className="mt-5 space-y-3.5">
              {['Bills in a few taps, printed and cut, or sent on WhatsApp', 'Kitchen tickets and a kitchen screen the moment an order is placed', 'Khata with dues and limits by customer', 'Stock with minimum levels and alerts', 'Every void, discount and cash movement on record', 'Gross, commission and net for each platform, every day'].map((t) => (
                <li key={t} className="flex gap-3 text-[16.5px] leading-snug"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border border-nx-ink bg-nx-gold"><Check className="h-3 w-3 text-nx-ink" strokeWidth={3.5} /></span>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* PRINTING */}
      <section className="nx-dark nx-gridbg-dark relative mt-28 overflow-hidden py-24">
        <div className="relative mx-auto grid max-w-[1280px] items-center gap-14 px-5 lg:grid-cols-2 lg:px-10">
          <div>
            <Eyebrow>Printing</Eyebrow>
            <H2 className="mt-5">The bill on the table is the bill on the <span className="text-nx-gold">screen</span>.</H2>
            <p className="mt-6 max-w-[540px] text-[17.5px] leading-[1.65] text-white/80">
              Your name, address, FSSAI number, GST and totals print exactly as they appear on screen. Connect a Bluetooth or USB thermal printer from Chrome or Edge with no driver to install. The bill is cut, the printer waits four seconds, and the kitchen ticket follows.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/printing" className="nx-btn nx-btn-gold">Printer setup, step by step <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/hardware" className="nx-btn nx-btn-light">Hardware that works</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              ['58 · 72 · 80', 'mm paper widths'],
              ['USB', 'and Bluetooth printers'],
              ['×4', 'copies per bill'],
              ['4 s', 'tear pause before the KOT'],
            ].map(([a, b], i) => (
              <div key={a} className={`rounded-2xl border-[1.5px] border-white/80 p-6 ${i === 0 ? 'bg-nx-blue' : i === 3 ? 'bg-nx-gold text-nx-ink' : 'bg-white/5'}`}>
                <p className="font-head text-[clamp(30px,3.4vw,46px)] font-extrabold leading-none tracking-[-0.05em]">{a}</p>
                <p className={`mt-3 text-[14.5px] ${i === 3 ? 'text-nx-ink/80' : 'text-white/75'}`}>{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INDUSTRIES */}
      <Section className="pt-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>Industries</Eyebrow>
            <H2 className="mt-5 max-w-[780px]">Built for every kind of <span className="nx-mark">food outlet</span>.</H2>
          </div>
          <GhostCTA href="/industries">See all {INDUSTRIES.length} industries</GhostCTA>
        </div>
        <div className="mt-12 grid items-start gap-5 lg:grid-cols-3">
          {INDUSTRY_GROUPS.map((g, gi) => (
            <div key={g.id} className="nx-card overflow-hidden">
              <div className={`border-b-[1.5px] border-nx-ink px-6 py-4 font-head text-[19px] font-bold tracking-[-0.02em] ${['bg-nx-blue text-white', 'bg-nx-gold', 'bg-nx-mint'][gi]}`}>{g.name}</div>
              <ul className="p-3">
                {INDUSTRIES.filter((i) => i.group === g.id).map((i) => {
                  const Icon = iconFor(i.slug);
                  const tone = toneFor(i.slug);
                  return (
                    <li key={i.slug}>
                      <Link href={`/industries/${i.slug}`} className="group flex items-center gap-3.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-nx-canvas">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink" style={{ background: tone.bg, color: tone.fg }}><Icon className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-head text-[18px] font-bold leading-tight tracking-[-0.02em] group-hover:text-nx-blue">{i.name}</span>
                          <span className="block truncate text-[13.5px] text-nx-ink/60">{i.short}</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-nx-ink/30 group-hover:text-nx-blue" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* ALL FEATURES */}
      <section className="mt-28 border-y-[1.5px] border-nx-ink bg-nx-blue-tint py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <H2 className="max-w-[780px]">Everything you need, in <span className="nx-mark">one</span> plan.</H2>
            <GhostCTA href="/features">See every feature</GhostCTA>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_GROUPS.map((g, gi) => (
              <div key={g.id} className="nx-card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-nx-ink px-1.5 font-head text-[13px] font-bold text-nx-gold">{`0${gi + 1}`}</span>
                  <p className="font-head text-[20px] font-bold tracking-[-0.03em]">{g.name}</p>
                </div>
                <p className="mt-2 text-[14.5px] text-nx-ink/60">{g.blurb}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {FEATURES.filter((f) => f.group === g.id).map((f) => (
                    <li key={f.slug}>
                      <Link href={`/features/${f.slug}`} className="inline-flex rounded-full border-[1.5px] border-nx-ink bg-white px-3 py-1.5 text-[13.5px] font-semibold transition-colors hover:bg-nx-gold">{f.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW */}
      <Section className="pt-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>Getting started</Eyebrow>
            <H2 className="mt-5">Running in an <span className="nx-mark">afternoon</span>.</H2>
          </div>
          <GhostCTA href="/how-it-works">How it works</GhostCTA>
        </div>
        <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SETUP_STEPS.map((s, i) => {
            const Icon = STEP_ICONS[i % STEP_ICONS.length];
            return (
              <li key={s.title} className="nx-card relative p-6 pt-10">
                <span className="absolute -top-5 left-6 grid h-11 w-11 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold font-head text-[20px] font-extrabold shadow-[0_3px_0_#0B1026]">{i + 1}</span>
                <Icon className="absolute right-5 top-5 h-6 w-6 text-nx-blue" />
                <h3 className="text-[23px] font-bold leading-tight">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-nx-ink/70">{s.text}</p>
              </li>
            );
          })}
        </ol>
      </Section>

      {/* PRICING TEASER */}
      <Section className="pt-28">
        <div className="nx-card grid items-center gap-12 p-7 md:p-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Eyebrow>Pricing</Eyebrow>
            <H2 className="mt-5">One plan. <span className="nx-mark">Every</span> feature.</H2>
            <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-nx-ink/70">Start with {PLAN.trialDays} free days. Then pay for 1, 3, 6 or 12 months at a time through Cashfree. Nothing renews by itself, and there is no commission on your orders.</p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <PrimaryCTA>Start free</PrimaryCTA>
              <GhostCTA href="/pricing">See pricing</GhostCTA>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {PLAN.options.map((o) => {
              const best = o.months === 12;
              return (
                <div key={o.months} className={`relative rounded-2xl border-[1.5px] border-nx-ink p-5 ${best ? 'bg-nx-blue text-white shadow-[0_5px_0_#FFB81C]' : 'bg-nx-canvas'}`}>
                  {best && <span className="absolute -top-3 right-3 rounded-md border-[1.5px] border-nx-ink bg-nx-gold px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-nx-ink">Best value</span>}
                  <p className={`text-[13px] font-bold ${best ? 'text-white/80' : 'text-nx-ink/60'}`}>{o.label}</p>
                  <p className="mt-2 font-head text-[34px] font-extrabold leading-none tracking-[-0.05em]">₹{o.price.toLocaleString('en-IN')}</p>
                  {best && <p className="mt-2 text-[13px] text-white/85">Save ₹{(PLAN.monthly * 12 - PLAN.yearly).toLocaleString('en-IN')}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      {/* Testimonials: shown only when real quotes have been added to lib/marketing/posts.ts */}
      {TESTIMONIALS.length > 0 && (
        <Section className="pt-28">
          <Eyebrow>What owners say</Eyebrow>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name + t.outlet} className="nx-card p-7">
                <blockquote className="font-head text-[22px] font-bold leading-snug tracking-[-0.02em]">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 text-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {t.photo && <img src={t.photo} alt={t.name} className="h-11 w-11 rounded-full border-[1.5px] border-nx-ink object-cover" />}
                  <span><span className="font-bold">{t.name}</span><br /><span className="text-nx-ink/60">{t.outlet}{t.place ? `, ${t.place}` : ''}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      {/* MORE TO EXPLORE */}
      <Section className="pt-28">
        <H2 className="max-w-[640px]">See more of the <span className="nx-mark">screens</span>.</H2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(['aggregator-orders', 'cash-and-khata', 'purchases-and-expiry', 'loyalty'] as const).map((slug) => {
            const f = FEATURES.find((x) => x.slug === slug)!;
            return <TopicCard key={slug} href={`/features/${slug}`} slug={slug} title={f.name} blurb={f.short} shot={f.shot} />;
          })}
        </div>
      </Section>

      {/* FAQ */}
      <Section className="pt-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-6 lg:sticky lg:top-32 lg:self-start">
            <Eyebrow>Questions</Eyebrow>
            <H2>Before you <span className="nx-mark">start</span>.</H2>
            <p className="text-[16px] text-nx-ink/70">Short answers, no sales talk.</p>
            <GhostCTA href="/faq">More questions and answers</GhostCTA>
          </div>
          <FAQList items={FAQS} />
        </div>
      </Section>

      {/* DEMO */}
      <Section className="pt-28">
        <div className="nx-dark nx-gridbg-dark grid gap-10 overflow-hidden rounded-[26px] border-[1.5px] border-nx-ink p-8 shadow-[0_8px_0_#3347FF] md:p-14 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="nx-kicker">Free demo</p>
            <h2 className="mt-5 text-[clamp(32px,4vw,56px)] font-extrabold leading-[1]">See it running for <span className="text-nx-gold">your</span> outlet.</h2>
            <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-white/75">Tell us what you sell and how you work. We will show you the parts that matter to you, on a call or on WhatsApp, and help you set up.</p>
          </div>
          <div className="flex flex-col gap-4">
            <Link href="/demo" className="nx-btn nx-btn-gold">Book a free demo <ArrowRight className="h-4 w-4" /></Link>
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-light">Chat on WhatsApp</a>
            <a href={SITE.phoneTel} className="text-center text-[14px] font-semibold text-white/75 underline underline-offset-4 hover:text-white">Call {SITE.phoneDisplay}</a>
          </div>
        </div>
      </Section>

      {/* CLOSING */}
      <Section className="py-28 text-center">
        <p className="mx-auto max-w-[1000px] font-head text-[clamp(48px,8vw,124px)] font-extrabold leading-[0.9] tracking-[-0.05em]">
          Open your first bill <span className="nx-mark">today</span>.
        </p>
        <p className="mx-auto mt-8 max-w-md text-[17px] text-nx-ink/70">{SITE.tagline}. {SITE.budgetLine}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-5">
          <PrimaryCTA>Start free</PrimaryCTA>
          <Link href="/demo" className="nx-btn nx-btn-light">Book a demo</Link>
        </div>
        <p className="mt-8 text-[13px] font-semibold text-nx-ink/55">No card needed · Setup in an afternoon · Nothing renews by itself</p>
      </Section>

      <SiteFooter cta={false} />
      <FloatingWhatsApp />
    </main>
  );
}
