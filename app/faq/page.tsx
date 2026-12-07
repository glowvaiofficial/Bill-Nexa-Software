import type { Metadata } from 'next';
import { PageShell, PageHero, Band, ClosingCTA, JsonLd } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'FAQ | Vyapar Deepam',
  description: 'Answers about setup, pricing, internet, printers, devices, menus, orders, staff, payments and your data.',
  alternates: { canonical: '/faq' },
};

const GROUPS: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: 'Getting started',
    items: [
      { q: 'Do I need to install anything?', a: 'No. Vyapar Deepam runs in the browser. Sign in with Google on a computer, tablet or phone. Guests scanning a table code need nothing at all.' },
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

export default function FaqPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Help"
        title={<>Questions, <em className="text-[#C8102E]">answered</em>.</>}
        intro="Setup, menus, printers, staff and your data. If your question is not here, message us and we will answer it."
        artSlug="whatsapp-bills"
        artLabel="Help"
        primary="Start free"
        secondary={{ href: '/help', label: 'Step-by-step guides' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'FAQ' }]}
      />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: GROUPS.flatMap((g) => g.items).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }} />
      <Band>
        <div className="grid gap-14">
          {GROUPS.map((g) => (
            <div key={g.title} className="grid gap-6 lg:grid-cols-[280px_1fr]">
              <h2 className="font-display text-[32px] leading-tight">{g.title}</h2>
              <div className="divide-y divide-[#17130F]/10 rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2]">
                {g.items.map((it) => (
                  <details key={it.q} className="group px-6 py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium">
                      {it.q}
                      <span className="text-[#C8102E] transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 max-w-[760px] text-[16px] leading-[1.65] text-[#17130F]/75">{it.a}</p>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Band>
      <ClosingCTA title="Still have a question? Ask us." />
    </PageShell>
  );
}
