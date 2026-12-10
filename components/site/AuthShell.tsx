import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { BrandMark, Wordmark } from './Site';
import { PLAN } from '@/lib/marketing/catalog';

const POINTS = [
  'Bills, kitchen tickets and table orders in one screen',
  'Menu from a photo of your menu card',
  'Staff sign in with their own PIN',
  'Cash, khata, stock and the day-end report',
];

// The frame around the sign-in, register and password pages: a blue brand panel beside a white form card.
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="nx-site grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="nx-blue-bg nx-gridbg-dark relative hidden flex-col justify-between overflow-hidden border-r-[1.5px] border-nx-ink p-12 lg:flex">
        <Link href="/" className="flex items-center gap-3" aria-label="Bill Nexa home">
          <BrandMark size={44} />
          <Wordmark className="!text-white [&>span]:!text-nx-gold" />
        </Link>
        <div className="relative">
          <p className="font-head text-[clamp(40px,4.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.045em]">
            Bill it. Cook it. <span className="text-nx-gold">Count it.</span>
          </p>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p) => (
              <li key={p} className="flex gap-3 text-[16.5px] leading-snug text-white/90">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.5px] border-nx-ink bg-nx-gold text-nx-ink"><Check className="h-3 w-3" strokeWidth={3.5} /></span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-[14px] font-semibold text-white/80">{PLAN.trialDays} days free · No card · Runs in the browser</p>
        <div className="absolute -bottom-16 -right-16 h-56 w-56 rotate-12 rounded-[40px] border-[1.5px] border-nx-ink bg-nx-gold" aria-hidden="true" />
      </aside>

      <div className="nx-gridbg flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-[440px]">
          <Link href="/" className="group inline-flex items-center gap-2 text-[14px] font-semibold text-nx-ink/70 hover:text-nx-ink">
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /> Back to homepage
          </Link>

          <div className="mt-6 flex items-center gap-3 lg:hidden">
            <BrandMark size={40} />
            <Wordmark />
          </div>

          <h1 className="mt-6 text-[clamp(30px,4vw,40px)] font-extrabold leading-[1.02]">{title}</h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-nx-ink/70">{subtitle}</p>

          <div className="nx-card mt-7 space-y-6 p-6 sm:p-8">{children}</div>
          {footer && <div className="mt-6 text-[13.5px] text-nx-ink/65">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function AuthError({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-xl border-[1.5px] border-nx-ink bg-nx-coral-tint p-4">
      <p className="text-[13px] font-extrabold uppercase tracking-wide text-nx-ink">{title}</p>
      <p className="mt-1 text-[14px] leading-snug text-nx-ink/85">{children}</p>
    </div>
  );
}

export const authGoogleBtn = 'nx-btn nx-btn-light w-full disabled:cursor-not-allowed disabled:opacity-60';
export const authSpinner = 'h-8 w-8 animate-spin rounded-full border-[3px] border-nx-ink/15 border-t-nx-blue';
