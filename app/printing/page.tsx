import React from 'react';
import { PageShell } from '@/components/site/PageShell';
import { PrimaryCTA, Eyebrow } from '@/components/site/Site';
import { Bluetooth, Usb, Monitor, Ruler, Copy, Scissors, Check } from 'lucide-react';

export const metadata = {
  title: 'Thermal printing — Bill Nexa',
  description: 'Print bills and kitchen tickets from Chrome or Edge using Bluetooth LE or USB thermal printers.',
};

const STEPS = [
  { t: 'Open Bill Nexa in Chrome or Edge', d: 'Printing needs Google Chrome or Microsoft Edge on a computer, tablet or Android phone.' },
  { t: 'Switch the printer on', d: 'Turn on your thermal printer and load paper. For Bluetooth, make sure it is in pairing mode.' },
  { t: 'Pair it', d: 'In Bill Nexa, open printer setup and choose a Bluetooth LE or USB printer. Classic Bluetooth SPP printers need an OS print path or supported bridge.' },
  { t: 'Print a test page', d: 'Send a short test print to confirm the connection, paper width and cut.' },
];

const SPECS = [
  { icon: Bluetooth, t: 'Bluetooth LE', d: 'BLE/GATT thermal printers with a writable printer service.', span: 'lg:col-span-2', bg: 'bg-nx-blue text-white', tile: 'bg-nx-gold text-nx-ink', sub: 'text-white/85' },
  { icon: Usb, t: 'USB', d: 'Printers connected to the computer or tablet with a cable.', span: '', bg: 'bg-white', tile: 'bg-nx-blue-tint text-nx-blue', sub: 'text-nx-ink/70' },
  { icon: Ruler, t: 'Paper widths', d: '58mm, 72mm and 80mm rolls. 80mm is the default.', span: '', bg: 'bg-nx-gold-tint', tile: 'bg-nx-gold text-nx-ink', sub: 'text-nx-ink/75' },
  { icon: Copy, t: 'Copies', d: 'Print one to four copies of each bill.', span: '', bg: 'bg-white', tile: 'bg-nx-mint-tint text-nx-ink', sub: 'text-nx-ink/70' },
  { icon: Scissors, t: 'Auto cut', d: 'Paper is cut after each bill or ticket where the printer supports it.', span: '', bg: 'bg-nx-mint-tint', tile: 'bg-white text-nx-ink', sub: 'text-nx-ink/75' },
  { icon: Monitor, t: 'Screen fallback', d: 'If no printer is connected, the bill opens in the browser print dialog.', span: 'lg:col-span-2', bg: 'bg-white', tile: 'bg-nx-coral-tint text-nx-ink', sub: 'text-nx-ink/70' },
];

const NOTES = [
  'Printing requires Google Chrome or Microsoft Edge. Other browsers can use the screen print option instead.',
  'Check the paper width on your printer’s box or manual and choose the same width in Settings.',
  'Printers that speak the standard ESC/POS command set work with Bill Nexa. Most thermal POS printers do.',
  'Keep the printer within Bluetooth range of the device running Bill Nexa, or connect it by USB.',
];

function Row({ a, b, bold = false }: { a: string; b: string; bold?: boolean }) {
  return <div className={`flex justify-between gap-4 tabular-nums ${bold ? 'font-bold' : ''}`}><span>{a}</span><span>{b}</span></div>;
}

export default function PrintingPage() {
  return (
    <PageShell>
      <section className="nx-dark nx-gridbg-dark relative overflow-hidden border-b-[1.5px] border-nx-ink pb-20 pt-[140px] lg:pb-28">
        <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 lg:grid-cols-[1.1fr_1fr] lg:px-10">
          <div className="nx-rise min-w-0">
            <Eyebrow>Thermal printing</Eyebrow>
            <h1 className="mt-6 text-[clamp(40px,6vw,84px)] font-extrabold leading-[0.97]">The printer is <span className="text-nx-gold">part of the system.</span></h1>
            <p className="mt-6 max-w-[540px] text-[18px] leading-[1.6] text-white/80">
              Bills and kitchen tickets go from Bill Nexa straight to your thermal printer. You do not install a driver, and you do not need a separate print app.
            </p>
            <div className="mt-9"><PrimaryCTA href="/register">Start free</PrimaryCTA></div>
          </div>

          <div className="nx-rise relative mx-auto w-full max-w-[340px]" style={{ animationDelay: '150ms' }}>
            <div className="absolute -left-6 top-10 hidden h-24 w-24 rotate-12 rounded-2xl border-[1.5px] border-nx-ink bg-nx-blue lg:block" aria-hidden="true" />
            <div className="relative -rotate-2 rounded-t-[14px] border-[1.5px] border-nx-ink bg-white p-6 text-[13px] text-nx-ink shadow-[8px_8px_0_#FFB81C]">
              <div className="space-y-1 border-b-2 border-dashed border-nx-ink/30 pb-3 text-center">
                <p className="font-head text-[19px] font-extrabold tracking-tight">Your Outlet Name</p>
                <p className="text-nx-ink/65">Your address line appears here</p>
                <p className="text-nx-ink/65">Ph: your number · FSSAI: your number</p>
              </div>
              <div className="space-y-1.5 border-b-2 border-dashed border-nx-ink/30 py-3">
                <Row a="Chicken Biryani x2" b="340.00" />
                <Row a="Chicken 65 (Half)" b="160.00" />
                <Row a="Thums Up x1" b="50.00" />
              </div>
              <div className="space-y-2 py-3">
                <Row a="Subtotal" b="550.00" />
                <div className="border-t-2 border-nx-ink pt-2 font-head text-[17px]"><Row a="GRAND TOTAL" b="Rs.550.00" bold /></div>
              </div>
              <p className="pt-2 text-center font-semibold text-nx-ink/65">Thank you · visit again</p>
              <div className="absolute inset-x-0 -bottom-[9px] h-[10px] bg-[linear-gradient(135deg,transparent_50%,#fff_50%),linear-gradient(225deg,transparent_50%,#fff_50%)] bg-[length:14px_10px]" aria-hidden="true" />
            </div>
            <p className="mt-8 text-center text-[13px] font-semibold text-white/75">Sample printed layout</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-20 lg:px-10 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Eyebrow>Setup in four steps</Eyebrow>
            <h2 className="mt-4 text-[clamp(32px,4.4vw,60px)] font-extrabold leading-[1]">Pair once. <span className="nx-mark">Print forever.</span></h2>
          </div>
          <ol className="relative space-y-6 before:absolute before:bottom-4 before:left-[23px] before:top-4 before:w-[2px] before:bg-nx-ink/20 before:content-['']">
            {STEPS.map((s, i) => (
              <li key={s.t} className="relative flex gap-5">
                <span className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-gold font-head text-[18px] font-extrabold shadow-[3px_3px_0_#0B1026]">{i + 1}</span>
                <div className="nx-card min-w-0 flex-1 p-6">
                  <h3 className="text-[22px] font-bold leading-tight">{s.t}</h3>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-nx-ink/70">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y-[1.5px] border-nx-ink bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <Eyebrow>What the printer does</Eyebrow>
          <h2 className="mt-4 text-[clamp(32px,4.4vw,60px)] font-extrabold leading-[1]">Specifications</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SPECS.map((s) => (
              <div key={s.t} className={`nx-card min-w-0 p-7 ${s.span} ${s.bg}`}>
                <span className={`grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-nx-ink ${s.tile}`}><s.icon className="h-6 w-6" /></span>
                <h3 className="mt-6 text-[24px] font-extrabold leading-tight">{s.t}</h3>
                <p className={`mt-2 text-[15.5px] leading-relaxed ${s.sub}`}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-20 lg:px-10 lg:py-28">
        <div className="nx-dark rounded-[24px] border-[1.5px] border-nx-ink p-8 shadow-[8px_8px_0_#3347FF] md:p-14">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <Eyebrow>Good to know</Eyebrow>
              <h2 className="mt-4 text-[clamp(30px,4vw,52px)] font-extrabold leading-[1]">Before you <span className="text-nx-gold">buy a printer</span></h2>
            </div>
            <ul className="space-y-4">
              {NOTES.map((pt) => (
                <li key={pt} className="flex gap-4 border-b border-white/15 pb-4 text-[17px] leading-relaxed text-white/85 last:border-0">
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-nx-gold text-nx-ink"><Check className="h-4 w-4" strokeWidth={3} /></span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
