import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell, Breadcrumbs, FAQList, ClosingCTA, JsonLd } from '@/components/site/PageShell';
import { Eyebrow } from '@/components/site/Site';

export const metadata: Metadata = {
  title: 'FAQ | Bill Nexa',
  description: 'Answers about setup, pricing, internet, printers, devices, menus, orders, staff, payments and your data.',
  alternates: { canonical: '/faq' },
};

const GROUPS: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: 'Getting started',
    items: [
      { q: 'Do I need to install anything?', a: 'No. Bill Nexa runs in the browser. Sign in with Google on a computer, tablet or phone. Guests scanning a table code need nothing at all.' },
      { q: 'How long does setup take?', a: 'Most outlets are billing the same day: sign in, load the menu, pair the printer, and start. The setup form asks for the details that print on every bill, such as address, FSSAI number and UPI ID.' },
      { q: 'What does it cost?', a: 'The first 7 days are free, with no card needed. After that it is ₹499 for a month or ₹4,999 for twelve months, paid in advance. Every feature is included, and nothing renews by itself.' },
      { q: 'Does it work without internet?', a: 'No. Bills are saved to the cloud as they are made, so the counter needs an internet connection. A phone hotspot is enough.' },
      { q: 'Is there someone to help me set up?', a: 'Yes. Call or message us on WhatsApp and we will help with your menu, printer and staff. You can also book a free demo.' },
    ],
  },
  {
    title: 'Menu',
    items: [
      { q: 'Can I load my menu from a photo?', a: 'Yes. Photograph your menu card and the dishes and prices are read for you. You check every item before it is saved, and you can edit anything afterwards.' },
      { q: 'Can I have more than one menu?', a: 'Yes. Menus are kept as cards, for example a Main Menu and a Beverages menu, and you choose which card is active.' },
      { q: 'What if I have no menu loaded yet?', a: 'A new outlet gets a sample menu to try. You can clear it and add your own dishes, and it will not come back on its own.' },
    ],
  },
  {
    title: 'Printing',
    items: [
      { q: 'Which printers work?', a: 'Thermal printers that use the standard ESC/POS commands, on 58, 72 or 80 mm paper. Direct printing works over USB or Bluetooth from Chrome or Edge, and browser printing works with any printer.' },
      { q: 'Does the bill cut and then print the kitchen ticket?', a: 'Yes, with direct printing. The bill ends with a cut, the printer pauses for a few seconds so the bill can be torn off, and then the kitchen ticket prints.' },
      { q: 'Why is my print cut off at the edge?', a: 'Printers keep a few millimetres of margin. The page sizes text for less than the full roll for this reason. In the browser’s print window, set Margins to None and switch off Headers and footers.' },
    ],
  },
  {
    title: 'Staff and security',
    items: [
      { q: 'Can my staff see everything?', a: 'No. Each person has a role and a PIN, and you choose what each role can do. The audit log and Theft Control are for the owner only.' },
      { q: 'What happens if someone voids a bill?', a: 'Depending on your outlet, a manager’s PIN is needed. The bill, the reason, who asked and who approved are all recorded and cannot be edited.' },
      { q: 'Is my business data safe?', a: 'You sign in with Google, so there is no password to manage. Each outlet’s orders, menu and money are kept apart from every other outlet. The security page explains how.' },
    ],
  },
  {
    title: 'Orders and payments',
    items: [
      { q: 'Do Zomato and Swiggy orders come in automatically?', a: 'No. They are entered at the counter with the platform order ID, then go to the kitchen and your reports. The same order cannot be entered twice.' },
      { q: 'How do customers pay for online orders?', a: 'They pay you on delivery or when they collect. The ordering page does not take online payments, and there is no commission.' },
      { q: 'Can a bill be split between cash and UPI?', a: 'Yes. A bill can be split across two payment methods at checkout.' },
      { q: 'Does it file my GST return?', a: 'No. It gives you GST on every bill, a CSV of every bill and a GSTR-1 style JSON of B2C sales for your accountant to check and file.' },
    ],
  },
  {
    title: 'Plans and billing',
    items: [
      { q: 'Does my plan renew by itself?', a: 'No. You pay for 1, 3, 6 or 12 months at a time through Razorpay, and nothing is charged again unless you pay again.' },
      { q: 'What happens when my plan ends?', a: 'Billing and online ordering pause until you pay again. Your data stays in your account.' },
      { q: 'Can I get a refund?', a: 'The refund policy explains when payments are refunded, for example if you were charged twice.' },
    ],
  },
  {
    title: 'Devices and support',
    items: [
      { q: 'Does it work on my phone?', a: 'Yes. The counter, the menu and the reports all work on a phone or tablet. Direct printing needs Chrome or Edge.' },
      { q: 'Does it work on iPhone or iPad?', a: 'Billing works. Direct printing to a thermal printer does not, because Apple’s browsers do not let web pages use Bluetooth or USB printers.' },
      { q: 'Which barcode scanners work?', a: 'USB or Bluetooth scanners that act as a keyboard, which is how most scanners work out of the box.' },
      { q: 'How do I get help?', a: 'Call or message us on WhatsApp, or read the step-by-step guides in the help centre.' },
    ],
  },
];

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z]+/g, '-');
const TOTAL = GROUPS.reduce((n, g) => n + g.items.length, 0);

export default function FaqPage() {
  return (
    <PageShell>
      <section className="nx-gridbg relative border-b-[1.5px] border-nx-ink pb-16 pt-[136px]">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'FAQ' }]} />
          <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div className="nx-rise">
              <Eyebrow>Help</Eyebrow>
              <h1 className="mt-6 text-[clamp(46px,7vw,104px)] font-extrabold leading-[0.93]">Questions, <span className="nx-mark">answered</span>.</h1>
            </div>
            <div className="nx-rise" style={{ animationDelay: '120ms' }}>
              <p className="text-[18px] leading-[1.6] text-nx-ink/75">Setup, menus, printers, staff and your data. If your question is not here, message us and we will answer it.</p>
              <p className="mt-6 flex flex-wrap items-center gap-6">
                <Link href="/register" className="nx-btn nx-btn-primary">Start free</Link>
                <Link href="/help" className="text-[15px] font-bold underline decoration-nx-gold decoration-[3px] underline-offset-[6px] hover:text-nx-blue">Step-by-step guides</Link>
              </p>
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: GROUPS.flatMap((g) => g.items).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }} />

      <div className="mx-auto mt-14 grid max-w-[1280px] gap-10 px-5 lg:grid-cols-[280px_1fr] lg:px-10">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <nav aria-label="FAQ topics" className="nx-card p-3">
            <p className="px-3 pb-2 pt-1 font-head text-[15px] font-bold text-nx-ink/70">{TOTAL} answers</p>
            <ul className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
              {GROUPS.map((g, i) => (
                <li key={g.title} className="shrink-0">
                  <a href={`#${slugify(g.title)}`} className="flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-[14.5px] font-semibold hover:bg-nx-blue-tint">
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-nx-ink text-[12px] font-bold text-nx-gold">{i + 1}</span>{g.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
        <div className="min-w-0 space-y-14">
          {GROUPS.map((g, i) => (
            <section key={g.title} id={slugify(g.title)} className="scroll-mt-32">
              <h2 className="mb-5 flex items-center gap-3 text-[clamp(26px,3vw,36px)] font-extrabold leading-tight">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold font-head text-[18px]">{i + 1}</span>{g.title}
              </h2>
              <FAQList items={g.items} schema={false} />
            </section>
          ))}
        </div>
      </div>
      <ClosingCTA title="Still have a question? Ask us." />
    </PageShell>
  );
}
