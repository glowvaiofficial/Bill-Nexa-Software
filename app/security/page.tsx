import type { Metadata } from 'next';
import { KeyRound, Database, Banknote, ScrollText } from 'lucide-react';
import { PageShell, PageHero, CheckList, ClosingCTA } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Security | Bill Nexa',
  description: 'How Bill Nexa protects your outlet’s data and money: Google sign-in, separate outlets, staff PINs, approvals and an audit trail.',
};

const BLOCKS: { kicker: string; title: string; points: string[] }[] = [
  {
    kicker: 'Sign-in',
    title: 'No password to lose.',
    points: [
      'Owners sign in with Google, so there is no password for us to store or for you to forget',
      'Staff sign in with their own link and a four-digit PIN',
      'The POS locks after ten minutes idle until the person enters their PIN again',
    ],
  },
  {
    kicker: 'Your data',
    title: 'Kept apart from every other outlet.',
    points: [
      'Each outlet’s orders, menu, staff and money are kept separate from every other outlet’s',
      'The rules that decide who can read or write each record are enforced by the database, not only by the screen',
      'An owner or a manager can change settings; a cashier cannot loosen the limits you set',
    ],
  },
  {
    kicker: 'Money',
    title: 'Approvals where it counts.',
    points: [
      'A manager’s PIN can be required to void a bill, give a large discount, or take cash out',
      'Three wrong PINs lock approvals for five minutes, and the owner is alerted',
      'Plan payments are handled by Cashfree; Bill Nexa never sees or stores card or UPI details',
    ],
  },
  {
    kicker: 'Accountability',
    title: 'Every sensitive action is recorded.',
    points: [
      'Voids, discounts, cash movements, shifts, price changes and sign-ins are written to an audit log',
      'The audit log is written by the server and cannot be edited or deleted from the app',
      'The owner reads it, with filters and a CSV export. Staff sessions never see it, and platform administrators can open it when they support you',
    ],
  },
];

const LOOK = [
  { Icon: KeyRound, wrap: 'nx-blue-bg lg:col-span-7', tile: 'bg-nx-gold', list: 'light' as const },
  { Icon: Database, wrap: 'bg-white text-nx-ink lg:col-span-5', tile: 'bg-nx-mint', list: 'dark' as const },
  { Icon: Banknote, wrap: 'bg-nx-gold-tint text-nx-ink lg:col-span-5', tile: 'bg-nx-gold', list: 'dark' as const },
  { Icon: ScrollText, wrap: 'nx-dark lg:col-span-7', tile: 'bg-nx-mint', list: 'light' as const },
];

export default function SecurityPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Security"
        title={<>Your outlet’s money and data, <span className="nx-mark">protected</span>.</>}
        intro="Plain answers about how sign-in, staff access, approvals and records work, so you know what protects your business."
        artSlug="staff-and-security"
        artLabel="Staff and security"
        secondary={{ href: '/features/staff-and-security', label: 'Staff and security feature' }}
      />
      <section className="mx-auto mt-20 max-w-[1280px] px-5 lg:px-10">
        <div className="grid gap-6 lg:grid-cols-12">
          {BLOCKS.map((b, i) => {
            const l = LOOK[i % LOOK.length];
            const dark = l.list === 'light';
            return (
              <div key={b.kicker} className={`relative overflow-hidden rounded-[22px] border-[1.5px] border-nx-ink p-7 shadow-[6px_6px_0_#0B1026] lg:p-9 ${l.wrap}`}>
                <div className="flex items-center gap-4">
                  <span className={`grid h-14 w-14 place-items-center rounded-xl border-[1.5px] border-nx-ink text-nx-ink ${l.tile}`}><l.Icon className="h-6 w-6" /></span>
                  <p className="nx-kicker">{b.kicker}</p>
                </div>
                <h2 className="mt-6 text-[clamp(28px,3.2vw,42px)] font-extrabold leading-[1.02]">{b.title}</h2>
                <div className="mt-6"><CheckList items={b.points} tone={l.list} /></div>
                <span className={`absolute right-5 top-3 font-head text-[72px] font-extrabold leading-none ${dark ? 'text-white/10' : 'text-nx-ink/10'}`} aria-hidden="true">0{i + 1}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-12 max-w-[760px] border-l-[4px] border-nx-gold pl-5 text-[15px] leading-relaxed text-nx-ink/75">
          No system is perfectly secure. If you find something that looks wrong, tell us on the contact page and we will look at it straight away.
        </p>
      </section>
      <ClosingCTA title="Run your outlet with a record of everything." />
    </PageShell>
  );
}
