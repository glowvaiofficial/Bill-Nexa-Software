import React from 'react';
import { SiteHeader, SiteFooter, PrimaryCTA, Eyebrow, SectionNumber, FloatingWhatsApp } from '@/components/site/Site';
import { siteStyles } from '@/components/site/siteConfig';
import { Bluetooth, Usb, Monitor, Ruler, Copy, Scissors } from 'lucide-react';

export const metadata = {
  title: 'Thermal printing — Vyapar Deepam',
  description: 'Print bills and kitchen tickets from Chrome or Edge using Bluetooth LE or USB thermal printers.',
};

const STEPS = [
  { t: 'Open Vyapar Deepam in Chrome or Edge', d: 'Printing needs Google Chrome or Microsoft Edge on a computer, tablet or Android phone.' },
  { t: 'Switch the printer on', d: 'Turn on your thermal printer and load paper. For Bluetooth, make sure it is in pairing mode.' },
  { t: 'Pair it', d: 'In Vyapar Deepam, open printer setup and choose a Bluetooth LE or USB printer. Classic Bluetooth SPP printers need an OS print path or supported bridge.' },
  { t: 'Print a test page', d: 'Send a short test print to confirm the connection, paper width and cut.' },
];

const SPECS = [
  { icon: Bluetooth, t: 'Bluetooth LE', d: 'BLE/GATT thermal printers with a writable printer service.' },
  { icon: Usb, t: 'USB', d: 'Printers connected to the computer or tablet with a cable.' },
  { icon: Ruler, t: 'Paper widths', d: '58mm, 72mm and 80mm rolls. 80mm is the default.' },
  { icon: Copy, t: 'Copies', d: 'Print one to four copies of each bill.' },
  { icon: Scissors, t: 'Auto cut', d: 'Paper is cut after each bill or ticket where the printer supports it.' },
  { icon: Monitor, t: 'Screen fallback', d: 'If no printer is connected, the bill opens in the browser print dialog.' },
];

export default function PrintingPage() {
  return (
    <main className="min-h-screen bg-[#F3EEE4] text-[#17130F] font-sans antialiased selection:bg-[#C8102E] selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: siteStyles }} />
      <SiteHeader tone="dark" />

      <section className="relative bg-[#C8102E] text-white pt-40 pb-28 overflow-hidden">
        <div className="relative mx-auto max-w-[1320px] px-6 lg:px-12 grid lg:grid-cols-[1.1fr_1fr] gap-14 items-center">
          <div className="space-y-6">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-white/70">Thermal printing</p>
            <h1 className="font-display text-[clamp(44px,7vw,100px)] leading-[0.95] tracking-tight">The printer is part of the system.</h1>
            <p className="text-lg text-white/80 leading-[1.6] max-w-xl">
              Bills and kitchen tickets go from Vyapar Deepam straight to your thermal printer. You do not install a driver, and you do not need a separate print app.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <PrimaryCTA href="/register">Start free</PrimaryCTA>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[340px]">
            <div className="hfc-paper bg-[#FBF8F2] rounded-t-[10px] text-[#17130F] font-mono text-[11px] p-6 shadow-[0_40px_80px_-25px_rgba(0,0,0,0.5)]">
              <div className="text-center space-y-1 border-b border-dashed border-[#17130F]/30 pb-3">
                <p className="font-display text-[17px] tracking-tight">Your Outlet Name</p>
                <p className="text-[#17130F]/55">Your address line appears here</p>
                <p className="text-[#17130F]/55">Ph: your number · FSSAI: your number</p>
              </div>
              <div className="py-3 space-y-1.5 border-b border-dashed border-[#17130F]/30">
                <div className="flex justify-between"><span>Chicken Biryani x2</span><span>340.00</span></div>
                <div className="flex justify-between"><span>Chicken 65 (Half)</span><span>160.00</span></div>
                <div className="flex justify-between"><span>Thums Up x1</span><span>50.00</span></div>
              </div>
              <div className="py-3 space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span>550.00</span></div>
                <div className="flex justify-between font-display text-[15px] border-t-2 border-[#17130F] pt-2"><span>GRAND TOTAL</span><span className="font-mono">Rs.550.00</span></div>
              </div>
              <p className="text-center text-[#17130F]/55 pt-3 uppercase tracking-[0.2em] text-[10px]">Thank you · visit again</p>
              <div className="mt-4 h-3 bg-[repeating-linear-gradient(90deg,#17130f_0_2px,transparent_2px_4px)] opacity-60" />
            </div>
            <p className="text-center font-mono text-[11px] uppercase tracking-[0.18em] text-white/70 mt-3">Sample printed layout</p>
          </div>
        </div>
      </section>

      <section className="py-28 bg-[#F3EEE4]">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <div className="max-w-2xl space-y-5">
            <Eyebrow>Setup in four steps</Eyebrow>
            <h2 className="font-display text-[clamp(36px,5vw,64px)] leading-[0.98] tracking-tight">Pair once. Print forever.</h2>
          </div>
          <ol className="mt-14 grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#17130F]/15">
            {STEPS.map((s, i) => (
              <li key={s.t} className="bg-[#FBF8F2] p-8">
                <SectionNumber n={`0${i + 1}`} label="Step" />
                <h3 className="mt-10 font-display text-[22px] leading-tight">{s.t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#17130F]/65">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-28 bg-[#FBF8F2] border-t border-[#17130F]/10">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <div className="max-w-2xl space-y-5">
            <Eyebrow>What the printer does</Eyebrow>
            <h2 className="font-display text-[clamp(36px,5vw,64px)] leading-[0.98] tracking-tight">Specifications</h2>
          </div>
          <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SPECS.map((s) => (
              <div key={s.t} className="rounded-none bg-white border border-[#17130F]/10 p-7">
                <s.icon className="w-6 h-6 text-[#C8102E]" />
                <h3 className="mt-5 font-display text-[22px]">{s.t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#17130F]/65">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-28 bg-[#FBF8F2]">
        <div className="mx-auto max-w-4xl px-6 lg:px-12 space-y-6">
          <Eyebrow>Good to know</Eyebrow>
          <h2 className="font-display text-[clamp(30px,4vw,48px)] leading-[1] tracking-tight">Before you buy a printer</h2>
          <ul className="space-y-4 text-[17px] leading-relaxed text-[#17130F]/75">
            {[
              'Printing requires Google Chrome or Microsoft Edge. Other browsers can use the screen print option instead.',
              'Check the paper width on your printer’s box or manual and choose the same width in Settings.',
              'Printers that speak the standard ESC/POS command set work with Vyapar Deepam. Most thermal POS printers do.',
              'Keep the printer within Bluetooth range of the device running Vyapar Deepam, or connect it by USB.',
            ].map((pt) => (
              <li key={pt} className="flex gap-4 border-b border-[#17130F]/10 pb-4 last:border-0">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C8102E]" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SiteFooter />
      <FloatingWhatsApp />
    </main>
  );
}
