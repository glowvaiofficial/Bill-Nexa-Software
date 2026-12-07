import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In — Bill Nexa',
  description: 'Sign in to your Bill Nexa restaurant POS with Google.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
