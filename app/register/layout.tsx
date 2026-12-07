import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Account — Vyapar Deepam',
  description: 'Create your free Vyapar Deepam restaurant POS account with Google.',
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
