import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Account — Bill Nexa',
  description: 'Create your free Bill Nexa restaurant POS account with Google.',
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
