import type { Metadata } from 'next';
import { PageShell, PageHero, Band, SectionTitle, CheckList, ClosingCTA } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Security | Vyapar Deepam',
  description: 'How Vyapar Deepam protects your outlet’s data and money: Google sign-in, separate outlets, staff PINs, approvals and an audit trail.',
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
      'Plan payments are handled by Razorpay; Vyapar Deepam never sees or stores card or UPI details',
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

export default function SecurityPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Security"
        title={<>Your outlet’s money and data, <em className="text-[#C8102E]">protected</em>.</>}
        intro="Plain answers about how sign-in, staff access, approvals and records work, so you know what protects your business."
        artSlug="staff-and-security"
        artLabel="Staff and security"
        secondary={{ href: '/features/staff-and-security', label: 'Staff and security feature' }}
      />
      <Band>
        <div className="grid gap-16">
          {BLOCKS.map((b) => (
            <div key={b.kicker} className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
              <SectionTitle kicker={b.kicker} title={b.title} />
              <div className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-8"><CheckList items={b.points} /></div>
            </div>
          ))}
        </div>
        <p className="mt-14 max-w-[760px] text-[14px] leading-relaxed text-[#17130F]/60">
          No system is perfectly secure. If you find something that looks wrong, tell us on the contact page and we will look at it straight away.
        </p>
      </Band>
      <ClosingCTA title="Run your outlet with a record of everything." />
    </PageShell>
  );
}
