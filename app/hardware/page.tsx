import type { Metadata } from 'next';
import Link from 'next/link';
import { Smartphone, Tablet, Laptop, Printer, ScanBarcode, Tv, X, Check } from 'lucide-react';
import { PageShell, PageHero, Band, SectionTitle, FAQList, ClosingCTA } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Hardware that works | Bill Nexa',
  description: 'Phones, tablets, computers, thermal printers, barcode scanners and kitchen screens that work with Bill Nexa, and what does not.',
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
        title={<>Use the devices <span className="nx-mark">you already have</span>.</>}
        intro="Bill Nexa runs in the browser, so there is nothing to install. Here is what works for billing, printing, scanning and the kitchen, and what does not yet."
        artSlug="printing"
        artLabel="Thermal printer"
        shot="settings"
        secondary={{ href: '/printing', label: 'Printer setup' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Hardware' }]}
      />

      <Band>
        <SectionTitle kicker="Devices" title="Phones, tablets, computers and screens." />
        <div className="mt-12 grid gap-5 md:grid-cols-6">
          {DEVICES.map((d, i) => {
            const look = [
              { c: 'md:col-span-4 bg-nx-blue text-white', t: 'bg-nx-gold text-nx-ink', p: 'text-white/85' },
              { c: 'md:col-span-2 bg-nx-gold-tint', t: 'bg-nx-gold text-nx-ink', p: 'text-nx-ink/75' },
              { c: 'md:col-span-2 bg-nx-mint-tint', t: 'bg-white text-nx-ink', p: 'text-nx-ink/75' },
              { c: 'md:col-span-4 bg-white', t: 'bg-nx-blue-tint text-nx-blue', p: 'text-nx-ink/70' },
            ][i % 4];
            return (
              <div key={d.title} className={`nx-card flex min-w-0 flex-col gap-5 p-7 sm:flex-row sm:items-start md:flex-col lg:flex-row ${look.c}`}>
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl border-[1.5px] border-nx-ink ${look.t}`}><d.icon className="h-7 w-7" /></span>
                <div>
                  <h3 className="text-[26px] font-extrabold leading-tight">{d.title}</h3>
                  <p className={`mt-2 max-w-[460px] text-[15.5px] leading-relaxed ${look.p}`}>{d.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Band>

      <Band tone="paper">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="nx-card p-8 md:p-10">
            <span className="grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-blue text-white"><Printer className="h-6 w-6" /></span>
            <div className="mt-5"><SectionTitle kicker="Printers" title="Thermal printers that work." /></div>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {PRINTERS.map((p) => (
                <li key={p} className="flex gap-3 rounded-xl border border-nx-line bg-nx-canvas p-4 text-[15px] leading-snug"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.5px] border-nx-ink bg-nx-mint"><Check className="h-3 w-3" strokeWidth={3} /></span>{p}</li>
              ))}
            </ul>
            <Link href="/printing" className="mt-8 inline-block text-[15px] font-bold text-nx-blue underline decoration-nx-gold decoration-[3px] underline-offset-[6px]">Step-by-step printer setup</Link>
          </div>
          <div className="nx-card nx-dark relative overflow-hidden p-8 md:p-10">
            <span className="grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold text-nx-ink"><ScanBarcode className="h-6 w-6" /></span>
            <div className="mt-5"><SectionTitle kicker="Scanners" title="Barcode scanners that type." /></div>
            <p className="mt-6 text-[17px] leading-[1.6] text-white/85">USB and Bluetooth scanners in keyboard mode work with the scan box on the billing screen. Scan a product and it is added to the bill.</p>
            <p className="mt-4 text-[15px] text-white/70">Products are set up under Retail Products, each with its barcode.</p>
          </div>
        </div>
      </Band>

      <Band>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-32 lg:self-start"><SectionTitle kicker="Not supported yet" title="So you do not buy the wrong thing." /></div>
          <div className="grid gap-4">
            {NOT_YET.map((n) => (
              <div key={n.t} className="nx-card flex gap-4 p-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-coral-tint text-nx-ink"><X className="h-5 w-5" strokeWidth={3} /></span>
                <div>
                  <h3 className="text-[22px] font-bold leading-tight">{n.t}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-nx-ink/70">{n.d}</p>
                </div>
              </div>
            ))}
          </div>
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
