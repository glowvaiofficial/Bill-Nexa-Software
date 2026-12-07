import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pricing — Vyapar Deepam',
  description: 'Start free. Paid plans for growing food outlets. See what each plan includes.',
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
