'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthShell, AuthError, authGoogleBtn, authSpinner } from '@/components/site/AuthShell';
import { Toast } from '@/components/ui/Toast';
import { auth, googleProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged } from '@/lib/firebase';
import { describeAuthError } from '@/lib/authErrors';

// Only ever returns a same-app relative path. AppShell appends ?next=<path> when it bounces an
// already-signed-in user here during the brief window before Firebase finishes resolving a
// persisted session — this is what sends them back to that page instead of always /dashboard.
// Guards against an open-redirect (a non-relative "next" value) and against looping back to
// /login itself.
function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return '/dashboard';
  return raw;
}

const GOOGLE_SVG = (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
);

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'));

  const [isLoading, setIsLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          setToastMessage('Signed in successfully! Opening POS Dashboard... ⚡');
          setTimeout(() => router.push(nextPath), 500);
        }
      })
      .catch((err) => {
        console.error('Redirect sign-in error:', err);
        setError(describeAuthError(err));
      });

    const unsub = onAuthStateChanged(auth, (user) => {
      setCheckingSession(false);
      if (user) router.replace(nextPath);
    });
    return () => unsub();
  }, [router, nextPath]);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setToastMessage('Signed in successfully! Opening POS Dashboard... ⚡');
      setTimeout(() => router.push(nextPath), 500);
    } catch (err: any) {
      console.error('Google Sign In Error:', err);
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/popup-closed-by-user') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          console.error('Redirect error:', redirectErr);
          setError(describeAuthError(redirectErr));
        }
      } else {
        setError(describeAuthError(err));
      }
      setIsLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="nx-site flex min-h-screen items-center justify-center"><div className={authSpinner} /></div>
    );
  }

  return (
    <>
      <AuthShell
        title="Sign in to your outlet"
        subtitle="Open your billing screen, orders, cash drawer and reports."
        footer={
          <p>
            Need help?{' '}
            <a href="https://wa.me/919912799855?text=Hi%20Bill%20Nexa%2C%20I%20need%20help%20signing%20in" target="_blank" rel="noopener noreferrer" className="font-bold text-nx-blue underline underline-offset-4">
              WhatsApp +91 99127 99855
            </a>
          </p>
        }
      >
        {error && <AuthError title="Sign-in problem">{error}</AuthError>}

        <button type="button" onClick={handleGoogleSignIn} disabled={isLoading} className={authGoogleBtn}>
          {isLoading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-nx-ink/20 border-t-nx-blue" />
          ) : (
            GOOGLE_SVG
          )}
          <span>{isLoading ? 'Signing you in…' : 'Continue with Google'}</span>
        </button>

        <p className="text-center text-[14px] text-nx-ink/70">
          New to Bill Nexa?{' '}
          <Link href="/register" className="font-bold text-nx-blue underline underline-offset-4">Create an outlet account</Link>
        </p>

        <p className="border-t border-nx-line pt-5 text-center text-[12.5px] text-nx-ink/60">
          Your outlet&rsquo;s records stay in your own account, protected by Google sign-in.
        </p>
      </AuthShell>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="nx-site flex min-h-screen items-center justify-center"><div className={authSpinner} /></div>}>
      <LoginFormContent />
    </Suspense>
  );
}
