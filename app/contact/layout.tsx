import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact — Bill Nexa',
  description: 'Talk to Bill Nexa on WhatsApp or by phone about billing, printing and setup for your outlet.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
