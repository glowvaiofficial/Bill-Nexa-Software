import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Globe, QrCode, Bike, MessageCircle, Smartphone, Store, ShieldCheck, Camera, Printer, LogIn, BadgeIndianRupee, Wifi } from 'lucide-react';
import { SiteHeader, SiteFooter, PrimaryCTA, GhostCTA, Eyebrow, SectionNumber, FloatingWhatsApp } from '@/components/site/Site';
import { SITE, siteStyles } from '@/components/site/siteConfig';
import { TopicCard, CheckList, FAQList, JsonLd } from '@/components/site/PageShell';
import { Shot } from '@/components/site/Shot';
import { INDUSTRIES, INDUSTRY_GROUPS, FEATURES, FEATURE_GROUPS, SETUP_STEPS, PLAN } from '@/lib/marketing/catalog';
import type { ShotName } from '@/lib/marketing/shots';
import { TESTIMONIALS } from '@/lib/marketing/posts';
import { SITE_URL } from '@/lib/constants';

const FACTS = [
  { value: String(FEATURES.length), label: 'features, all in one plan' },
  { value: String(INDUSTRIES.length), label: 'kinds of outlet it is built for' },
  { value: '₹0', label: 'to install: it runs in the browser' },
  { value: `${PLAN.trialDays} days`, label: 'free, with no card needed' },
];

const WORKS_WITH = ['Google sign-in', 'Razorpay', 'UPI QR', 'WhatsApp', 'Google Gemini', 'Zomato*', 'Swiggy*', 'USB printers', 'Bluetooth printers', 'Barcode scanners', 'CSV & GSTR-1'];

const SHOWCASE: { kicker: string; title: string; text: string; points: string[]; shot: ShotName; href: string; link: string; phone?: ShotName }[] = [
  {
    kicker: 'Billing', title: 'A counter your staff learn in a day.', href: '/features/counter-billing', link: 'Counter billing',
    text: 'Dishes by category with half and full prices, search and barcode scan. Cash, UPI, card, split or khata, with coupons, points and tips at checkout.',
    points: ['GST split into CGST and SGST', 'Invoice numbers that never repeat across counters', 'Bill and kitchen ticket in one tap'], shot: 'pos', phone: 'receipt',
  },
  {
    kicker: 'Kitchen', title: 'The kitchen sees every order, oldest first.', href: '/features/kitchen-display', link: 'Kitchen display',
    text: 'Orders from the counter, the tables, your online page and the delivery platforms arrive as tickets, with a chime and the minutes since each order.',
    points: ['Kitchen and bar stations', 'Late tickets turn red after 15 minutes', 'Printed tickets too, if you prefer paper'], shot: 'kitchen',
  },
  {
    kicker: 'Tables', title: 'Guests order from the table. You see it on the floor.', href: '/features/table-ordering', link: 'Table QR ordering',
    text: 'One QR code per table. Guests order in rounds and ask for the bill from their phone, and the floor plan shows which tables need you.',
    points: ['No app for guests', 'Free, ordering and bill requested, live', 'Running total for every table'], shot: 'floor', phone: 'guest-table',
  },
  {
    kicker: 'Stock', title: 'Know what is running low before the rush.', href: '/features/inventory', link: 'Stock & ingredients',
    text: 'Ingredients with minimum levels, dish stock that sells down, packaged goods with barcodes and batches with expiry dates.',
    points: ['Low-stock and expiry alerts', 'Supplier bills that create dated batches', 'Evening count checked against sales'], shot: 'raw-materials',
  },
  {
    kicker: 'Control', title: 'Know who voided what, and why.', href: '/features/theft-control', link: 'Theft Control',
    text: 'Voids, big discounts and cash out can need a manager’s PIN. Every sensitive action is recorded where nobody can edit it, and unusual patterns are flagged for the owner.',
    points: ['Audit log that cannot be edited', 'Daily exceptions per cashier', 'Alerts shared to WhatsApp in one tap'], shot: 'theft',
  },
  {
    kicker: 'Reports', title: 'Close the day in a minute.', href: '/features/day-end-report', link: 'Day-end Z-report',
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

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#F3EEE4] text-[#17130F] font-sans antialiased selection:bg-[#C8102E] selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: siteStyles }} />
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'Organization', name: SITE.company, brand: SITE.name, url: SITE_URL, logo: `${SITE_URL}/hfc_red_logo.png`, telephone: '+91-99127-99855', areaServed: 'IN' },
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
      <section className="relative pt-[124px]">
        <div className="mx-auto grid max-w-[1320px] items-center gap-14 px-6 lg:grid-cols-[1fr_1.15fr] lg:px-12">
          <div className="hfc-rise min-w-0">
            <Eyebrow>Restaurant & shop billing · Made in India</Eyebrow>
            <h1 className="mt-8 font-display text-[clamp(48px,6.6vw,104px)] leading-[0.92] tracking-[-0.025em]">
              The counter, the <em className="text-[#C8102E]">kitchen</em> and the ledger.
            </h1>
            <p className="mt-8 max-w-[520px] text-[18px] leading-[1.6] text-[#17130F]/75">
              One system for billing, kitchen tickets, table and online orders, stock, cash, khata, reports and staff control. Built for food outlets that run on a counter and a notebook today.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-7">
              <PrimaryCTA>Start free</PrimaryCTA>
              <GhostCTA href="/demo">Book a demo</GhostCTA>
            </div>
            <p className="mt-6 font-mono text-[11.5px] uppercase tracking-[0.18em] text-[#17130F]/55">
              {PLAN.trialDays} days free · No card · ₹{PLAN.monthly}/month after · <Link href="/pricing" className="text-[#C8102E] underline underline-offset-4">Pricing</Link>
            </p>
          </div>
          <div className="hfc-rise relative min-w-0 pb-10" style={{ animationDelay: '180ms' }}>
            <Shot name="pos" preload sizes="(min-width: 1024px) 56vw, 100vw" />
            <div className="absolute -bottom-2 -left-4 hidden w-[34%] max-w-[210px] sm:block lg:-left-10">
              <Shot name="receipt" sizes="210px" />
            </div>
          </div>
        </div>

        {/* Facts */}
        <div className="mx-auto mt-20 max-w-[1320px] px-6 lg:px-12">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[#17130F]/10 bg-[#17130F]/10 lg:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.label} className="bg-[#FBF8F2] px-6 py-8">
                <p className="font-display text-[clamp(34px,4vw,56px)] leading-none text-[#C8102E]">{f.value}</p>
                <p className="mt-3 text-[15px] leading-snug text-[#17130F]/70">{f.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Works with */}
        <div className="mt-20 border-y border-[#17130F]/15 bg-[#C8102E] py-6 text-white">
          <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">Works with what you already use</p>
            <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3 font-mono text-[13px] uppercase tracking-[0.16em]">
              {WORKS_WITH.map((w) => <li key={w}>{w}</li>)}
            </ul>
            <p className="mt-4 text-[12px] text-white/65">* Entered at the counter, not received automatically. <Link href="/integrations" className="underline underline-offset-4">All integrations</Link></p>
          </div>
        </div>
      </section>

      {/* INDUSTRIES */}
      <section className="mx-auto max-w-[1320px] px-6 py-28 lg:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-6">
            <Eyebrow>Industries we serve</Eyebrow>
            <h2 className="font-display text-[clamp(40px,5vw,72px)] leading-[0.95] tracking-tight">Built for every kind of <em className="text-[#C8102E]">food outlet</em>.</h2>
          </div>
          <Link href="/industries" className="text-[15px] text-[#C8102E] underline underline-offset-4">See all {INDUSTRIES.length} industries</Link>
        </div>
        <div className="mt-14 grid items-start gap-10 lg:grid-cols-3">
          {INDUSTRY_GROUPS.map((g) => (
            <div key={g.id} className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8102E]">{g.name}</p>
              <ul className="mt-5 divide-y divide-[#17130F]/10">
                {INDUSTRIES.filter((i) => i.group === g.id).map((i) => (
                  <li key={i.slug}>
                    <Link href={`/industries/${i.slug}`} className="group flex items-start justify-between gap-4 py-3.5">
                      <span>
                        <span className="block font-display text-[22px] leading-tight group-hover:text-[#C8102E]">{i.name}</span>
                        <span className="mt-1 block text-[14px] leading-snug text-[#17130F]/60">{i.short}</span>
                      </span>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#17130F]/40 group-hover:text-[#C8102E]" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ALL FEATURES */}
      <section className="border-y border-[#17130F]/15 bg-[#FBF8F2] py-28">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h2 className="max-w-[760px] font-display text-[clamp(40px,5vw,72px)] leading-[0.95] tracking-tight">Everything you need to run the place, in <em className="text-[#C8102E]">one</em> plan.</h2>
            <Link href="/features" className="text-[15px] text-[#C8102E] underline underline-offset-4">See every feature</Link>
          </div>
          <div className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_GROUPS.map((g, gi) => (
              <div key={g.id}>
                <SectionNumber n={`0${gi + 1}`} label={g.name} />
                <p className="mt-3 text-[15px] text-[#17130F]/60">{g.blurb}</p>
                <ul className="mt-4 space-y-1.5">
                  {FEATURES.filter((f) => f.group === g.id).map((f) => (
                    <li key={f.slug}>
                      <Link href={`/features/${f.slug}`} className="group inline-flex items-center gap-2 text-[17px] hover:text-[#C8102E]">
                        {f.name}<ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SHOWCASE */}
      <section className="mx-auto max-w-[1320px] space-y-32 px-6 py-32 lg:px-12">
        {SHOWCASE.map((s, i) => (
          <div key={s.kicker} className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
            <div className={`min-w-0 ${i % 2 ? 'lg:order-2' : ''}`}>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8102E]">{String(i + 1).padStart(2, '0')} · {s.kicker}</p>
              <h2 className="mt-4 font-display text-[clamp(34px,4vw,60px)] leading-[0.98] tracking-tight">{s.title}</h2>
              <p className="mt-6 max-w-[520px] text-[17px] leading-[1.6] text-[#17130F]/75">{s.text}</p>
              <div className="mt-7"><CheckList items={s.points} /></div>
              <Link href={s.href} className="mt-8 inline-flex items-center gap-2 border-b border-[#C8102E] pb-1 text-[15px] text-[#C8102E]">{s.link} <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
            <div className={`relative min-w-0 ${i % 2 ? 'lg:order-1' : ''} ${s.phone ? 'pb-8' : ''}`}>
              <Shot name={s.shot} sizes="(min-width: 1024px) 55vw, 100vw" />
              {s.phone && (
                <div className={`absolute -bottom-4 hidden w-[30%] max-w-[190px] sm:block ${i % 2 ? '-left-4' : '-right-4'}`}>
                  <Shot name={s.phone} sizes="190px" />
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* CHANNELS */}
      <section className="bg-[#17130F] py-28 text-white">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <h2 className="max-w-[880px] font-display text-[clamp(36px,4.6vw,68px)] leading-[0.98] tracking-tight">Every way a customer reaches you, on <em className="text-[#E8553F]">one</em> system.</h2>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CHANNELS.map((c) => (
              <Link key={c.title} href={c.href} className="group rounded-3xl border border-white/12 p-7 transition-colors hover:bg-white/5">
                <c.icon className="h-6 w-6 text-[#E8553F]" />
                <p className="mt-5 font-display text-[26px] leading-tight text-white">{c.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-white/65">{c.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PRINTING */}
      <section className="bg-[#C8102E] py-28 text-white">
        <div className="mx-auto grid max-w-[1320px] gap-16 px-6 lg:grid-cols-2 lg:px-12">
          <div className="space-y-10">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.22em] text-white/70">Printing</p>
            <h2 className="font-display text-[clamp(44px,6vw,92px)] leading-[0.92] tracking-tight">The bill on the table is the bill on the screen.</h2>
          </div>
          <div className="flex flex-col justify-end gap-8">
            <p className="text-[18px] leading-[1.7] text-white/85">
              Your name, address, FSSAI number, GST and totals print exactly as they appear on screen. Connect a Bluetooth or USB thermal printer from Chrome or Edge with no driver to install. The bill is cut, the printer waits four seconds, and the kitchen ticket follows.
            </p>
            <div className="flex flex-wrap gap-x-8 gap-y-3 font-mono text-[12.5px] uppercase tracking-[0.16em] text-white/80">
              <span>58 · 72 · 80 mm</span><span>Bluetooth</span><span>USB</span><span>Copies ×4</span><span>4 s tear pause</span>
            </div>
            <div className="flex flex-wrap gap-6">
              <Link href="/printing" className="border-b border-white pb-1 text-[15px] text-white hover:text-white/70">Printer setup, step by step</Link>
              <Link href="/hardware" className="border-b border-white pb-1 text-[15px] text-white hover:text-white/70">Hardware that works</Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="mx-auto max-w-[1320px] px-6 py-28 lg:px-12">
        <Eyebrow>Why Bill Nexa</Eyebrow>
        <h2 className="mt-6 max-w-[860px] font-display text-[clamp(40px,5vw,72px)] leading-[0.95] tracking-tight">Built for how a counter <em className="text-[#C8102E]">really</em> runs.</h2>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-7">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#C8102E]/10 text-[#C8102E]"><w.icon className="h-5 w-5" /></span>
              <p className="mt-5 font-display text-[26px] leading-tight">{w.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#17130F]/65">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BEFORE / AFTER */}
      <section className="bg-[#17130F] py-28 text-white">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <h2 className="max-w-[820px] font-display text-[clamp(36px,4.6vw,68px)] leading-[0.98] tracking-tight">From the notebook to <em className="text-[#E8553F]">one screen</em>.</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-white/15 p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/50">Today</p>
              <ul className="mt-5 space-y-3 text-[17px] leading-snug text-white/75">
                <li>Bills written by hand, then added up at night</li>
                <li>Orders shouted to the kitchen, and sometimes lost</li>
                <li>Credit kept in a notebook</li>
                <li>Stock counted only when it runs out</li>
                <li>No record of who voided or discounted a bill</li>
                <li>Platform commission worked out on a calculator, or never</li>
              </ul>
            </div>
            <div className="rounded-3xl bg-[#C8102E] p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">With Bill Nexa</p>
              <ul className="mt-5 space-y-3 text-[17px] leading-snug text-white">
                <li>Bills in a few taps, printed and cut, or sent on WhatsApp</li>
                <li>Kitchen tickets and a kitchen screen the moment an order is placed</li>
                <li>Khata with dues and limits by customer</li>
                <li>Stock with minimum levels and alerts</li>
                <li>Every void, discount and cash movement on record</li>
                <li>Gross, commission and net for each platform, every day</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* HOW */}
      <section className="border-b border-[#17130F]/15 bg-[#FBF8F2] py-28">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h2 className="font-display text-[clamp(44px,5.4vw,84px)] leading-[0.95] tracking-tight">Running in an afternoon.</h2>
            <Link href="/how-it-works" className="text-[15px] text-[#C8102E] underline underline-offset-4">How it works</Link>
          </div>
          <div className="mt-16 grid gap-px bg-[#17130F]/15 sm:grid-cols-2 lg:grid-cols-3">
            {SETUP_STEPS.map((s, i) => (
              <div key={s.title} className="bg-[#FBF8F2] p-8 pt-10">
                <SectionNumber n={`0${i + 1}`} label="Step" />
                <h3 className="mt-10 font-display text-[28px] leading-tight">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#17130F]/65">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING TEASER */}
      <section className="mx-auto max-w-[1320px] px-6 py-28 lg:px-12">
        <div className="grid items-center gap-12 rounded-[36px] border border-[#17130F]/10 bg-white p-8 md:p-14 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Eyebrow>Pricing</Eyebrow>
            <h2 className="mt-6 font-display text-[clamp(38px,4.6vw,68px)] leading-[0.95] tracking-tight">One plan. <em className="text-[#C8102E]">Every</em> feature.</h2>
            <p className="mt-6 max-w-[520px] text-[17px] leading-[1.6] text-[#17130F]/70">Start with {PLAN.trialDays} free days. Then pay for 1, 3, 6 or 12 months at a time through Razorpay. Nothing renews by itself, and there is no commission on your orders.</p>
            <div className="mt-8 flex flex-wrap gap-6">
              <PrimaryCTA>Start free</PrimaryCTA>
              <GhostCTA href="/pricing">See pricing</GhostCTA>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {PLAN.options.map((o) => (
              <div key={o.months} className={`rounded-3xl p-6 ${o.months === 12 ? 'bg-[#C8102E] text-white' : 'bg-[#FBF8F2]'}`}>
                <p className={`font-mono text-[11px] uppercase tracking-[0.18em] ${o.months === 12 ? 'text-white/75' : 'text-[#17130F]/55'}`}>{o.label}</p>
                <p className={`mt-3 font-display text-[36px] leading-none ${o.months === 12 ? 'text-white' : ''}`}>₹{o.price.toLocaleString('en-IN')}</p>
                {o.months === 12 && <p className="mt-2 text-[13px] text-white/80">Save ₹{(PLAN.monthly * 12 - PLAN.yearly).toLocaleString('en-IN')}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials: shown only when real quotes have been added to lib/marketing/posts.ts */}
      {TESTIMONIALS.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-6 pb-28 lg:px-12">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-60">What owners say</p>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name + t.outlet} className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-8">
                <blockquote className="font-display text-[22px] leading-snug">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 text-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {t.photo && <img src={t.photo} alt={t.name} className="h-11 w-11 rounded-full object-cover" />}
                  <span><span className="font-medium">{t.name}</span><br /><span className="text-[#17130F]/60">{t.outlet}{t.place ? `, ${t.place}` : ''}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* DEMO */}
      <section className="mx-auto max-w-[1320px] px-6 pb-28 lg:px-12">
        <div className="grid gap-10 rounded-[36px] bg-[#17130F] p-8 text-white md:p-14 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">Free demo</p>
            <h2 className="mt-5 font-display text-[clamp(36px,4.4vw,64px)] leading-[0.98] tracking-tight">See it running for your outlet.</h2>
            <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-white/70">Tell us what you sell and how you work. We will show you the parts that matter to you, on a call or on WhatsApp, and help you set up.</p>
          </div>
          <div className="flex flex-col gap-4">
            <Link href="/demo" className="rounded-full bg-[#C8102E] px-7 py-4 text-center text-[15px] font-medium hover:bg-[#A50D24]">Book a free demo</Link>
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/30 px-7 py-4 text-center text-[15px] hover:bg-white/10">Chat on WhatsApp</a>
            <a href={SITE.phoneTel} className="text-center text-[14px] text-white/70 underline underline-offset-4">Call {SITE.phoneDisplay}</a>
          </div>
        </div>
      </section>

      {/* MORE TO EXPLORE */}
      <section className="mx-auto max-w-[1320px] px-6 pb-28 lg:px-12">
        <h2 className="font-display text-[clamp(32px,3.6vw,52px)] leading-tight">See the screens.</h2>
        <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {(['aggregator-orders', 'cash-and-khata', 'purchases-and-expiry', 'loyalty'] as const).map((slug) => {
            const f = FEATURES.find((x) => x.slug === slug)!;
            return <TopicCard key={slug} href={`/features/${slug}`} slug={slug} title={f.name} blurb={f.short} shot={f.shot} />;
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-[1320px] px-6 pb-24 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-8">
            <Eyebrow>Questions</Eyebrow>
            <h2 className="font-display text-[clamp(40px,5vw,72px)] leading-[0.95] tracking-tight">Before you <em className="text-[#C8102E]">start.</em></h2>
            <Link href="/faq" className="inline-block text-[15px] text-[#C8102E] underline underline-offset-4">More questions and answers</Link>
          </div>
          <FAQList items={FAQS} />
        </div>
      </section>

      {/* CLOSING */}
      <section className="mx-auto max-w-[1320px] px-6 py-32 text-center lg:px-12">
        <p className="font-display text-[clamp(52px,8vw,128px)] leading-[0.9] tracking-tight">
          Your growth, <em className="text-[#C8102E]">our</em> responsibility.
        </p>
        <p className="mx-auto mt-8 max-w-md text-[17px] text-[#17130F]/65">{SITE.budgetLine}</p>
        <div className="mt-14 flex flex-wrap justify-center gap-8">
          <PrimaryCTA>Open your first bill today</PrimaryCTA>
          <GhostCTA href="/demo">Book a demo</GhostCTA>
        </div>
        <p className="mt-10 font-mono text-[12px] uppercase tracking-[0.16em] text-[#17130F]/50">
          No card needed · Setup in an afternoon · Nothing renews by itself
        </p>
      </section>

      <SiteFooter />
      <FloatingWhatsApp />
    </main>
  );
}
