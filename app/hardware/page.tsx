import type { Metadata } from 'next';
import Link from 'next/link';
import { Smartphone, Tablet, Laptop, Printer, ScanBarcode, Tv, X, Check } from 'lucide-react';
import { PageShell, PageHero, Band, SectionTitle, FAQList, ClosingCTA } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Hardware that works | Vyapar Deepam',
  description: 'Phones, tablets, computers, thermal printers, barcode scanners and kitchen screens that work with Vyapar Deepam, and what does not.',
  alternates: { canonical: '/hardware' },
};

const DEVICES = [
  { icon: Laptop, title: 'Computers and laptops', text: 'Windows, Mac or Chromebook with Chrome or Edge. The best choice for a busy counter with a USB printer.' },
  { icon: Tablet, title: 'Android tablets', text: 'Chrome on an Android tablet makes a good counter or kitchen screen, and prints over Bluetooth.' },
  { icon: Smartphone, title: 'Android phones', text: 'Bill from a phone at a stall, or use a spare phone as an extra counter or a waiter’s device.' },
  { icon: Tv, title: 'Kitchen screens', text: 'Any tablet, laptop or smart TV with a modern browser can run the kitchen display.' },
];

const PRINTERS = [
  'Thermal receipt printers that use ESC/POS commands (most of the printers sold for billing in India)',
  '58 mm, 72 mm and 80 mm paper rolls',
  'USB printers, paired once from Chrome or Edge',
  'Bluetooth printers, paired from Chrome on Android, Windows or Mac',
  'A ready setting for the Retsol RTP-80',
  'Any other printer, through the browser’s print window',
];

const NOT_YET = [
  { t: 'Weighing scales', d: 'Items are sold per piece or per pack. Add each pack size as its own item.' },
  { t: 'Cash drawers that open on print', d: 'The drawer is not opened by the software. Count cash with the shift tools instead.' },
  { t: 'Customer-facing displays', d: 'There is no second screen for the customer yet. Send the bill on WhatsApp instead.' },
  { t: 'Direct printing from iPhone and iPad', d: 'Apple’s browsers do not let a web page use Bluetooth or USB printers. Billing works on them; print through the share sheet, or bill from an Android device or computer.' },
];

const FAQS = [
  { q: 'Do I have to buy hardware from you?', a: 'No. We do not sell hardware. Use what you have, and buy a printer or scanner from any shop if you need one.' },
  { q: 'Which printer should I buy?', a: 'For a restaurant, an 80 mm USB thermal printer with an auto-cutter: the bill and the kitchen ticket both print well on it. For a stall, a 58 mm Bluetooth printer is small and runs on battery. Check that the printer supports ESC/POS.' },
  { q: 'Will my barcode scanner work?', a: 'Most will. Scanners that act as a keyboard (the default for most USB and Bluetooth scanners) type the code into the scan box on the billing screen.' },
  { q: 'Do I need internet?', a: 'Yes. A broadband line or a phone hotspot is enough; bills are small.' },
];

export default function HardwarePage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Hardware"
        title={<>Use the devices <em className="text-[#C8102E]">you already have</em>.</>}
        intro="Vyapar Deepam runs in the browser, so there is nothing to install. Here is what works for billing, printing, scanning and the kitchen, and what does not yet."
        artSlug="printing"
        artLabel="Thermal printer"
        shot="settings"
        secondary={{ href: '/printing', label: 'Printer setup' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Hardware' }]}
      />

      <Band>
        <SectionTitle kicker="Devices" title="Phones, tablets, computers and screens." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEVICES.map((d) => (
            <div key={d.title} className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-7">
              <d.icon className="h-7 w-7 text-[#C8102E]" />
              <p className="mt-5 font-display text-[24px] leading-tight">{d.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#17130F]/65">{d.text}</p>
            </div>
          ))}
        </div>
      </Band>

      <Band tone="paper">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <Printer className="h-8 w-8 text-[#C8102E]" />
            <SectionTitle kicker="Printers" title="Thermal printers that work." />
            <ul className="mt-8 space-y-3">
              {PRINTERS.map((p) => (
                <li key={p} className="flex gap-3 text-[16px] leading-snug"><Check className="mt-1 h-4 w-4 shrink-0 text-[#C8102E]" />{p}</li>
              ))}
            </ul>
            <Link href="/printing" className="mt-8 inline-block text-[15px] text-[#C8102E] underline underline-offset-4">Step-by-step printer setup</Link>
          </div>
          <div>
            <ScanBarcode className="h-8 w-8 text-[#C8102E]" />
            <SectionTitle kicker="Scanners" title="Barcode scanners that type." />
            <p className="mt-6 text-[17px] leading-[1.6] text-[#17130F]/75">USB and Bluetooth scanners in keyboard mode work with the scan box on the billing screen. Scan a product and it is added to the bill.</p>
            <p className="mt-4 text-[15px] text-[#17130F]/60">Products are set up under Retail Products, each with its barcode.</p>
          </div>
        </div>
      </Band>

      <Band>
        <SectionTitle kicker="Not supported yet" title="So you do not buy the wrong thing." />
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {NOT_YET.map((n) => (
            <div key={n.t} className="flex gap-4 rounded-3xl border border-[#17130F]/10 bg-white p-6">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#17130F]/8 text-[#17130F]/60"><X className="h-4 w-4" /></span>
              <div>
                <p className="font-display text-[22px] leading-tight">{n.t}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#17130F]/65">{n.d}</p>
              </div>
            </div>
          ))}
        </div>
      </Band>

      <Band tone="paper">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <SectionTitle kicker="Questions" title="About hardware." />
          <FAQList items={FAQS} />
        </div>
      </Band>

      <ClosingCTA title="Start on the phone in your pocket." />
    </PageShell>
  );
}
