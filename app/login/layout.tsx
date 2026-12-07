import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In — Vyapar Deepam',
  description: 'Sign in to your Vyapar Deepam restaurant POS with Google.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
