'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { BrandMark } from '@/components/site/Site';
import { AlertCircle } from 'lucide-react';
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
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60 font-sans text-[#111827] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 select-none">
      <div className="w-full max-w-md mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 text-[13px] font-semibold text-gray-500 hover:text-[#111827] transition-colors group">
          <span className="transition-transform group-hover:-translate-x-1">←</span> Back to homepage
        </Link>
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md mt-4 text-center space-y-3">
        <Link href="/" className="inline-flex items-center space-x-2 group">
          <div className="group-hover:scale-105 transition-transform">
            <BrandMark size={48} />
          </div>
          <span className="font-black text-2xl text-[#111827]">Vyapar Deepam</span>
        </Link>

        <h2 className="text-2xl font-black text-[#111827]">Sign In to Your Restaurant POS</h2>
        <p className="text-xs text-gray-500 font-semibold">
          Access live cloud sales, orders, cash float & direct thermal ESC/POS.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-8 shadow-xl rounded-3xl border border-gray-200 space-y-6">

          {error && (
            <div className="p-4 bg-red-50 border-2 border-red-500 rounded-2xl text-red-900 space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <h4 className="text-xs font-black uppercase text-red-700">Authentication Error</h4>
              </div>
              <p className="text-xs font-semibold text-red-800 leading-snug pl-7">{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 rounded-xl text-xs font-bold shadow-2xs transition-colors flex items-center justify-center space-x-2.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? (
              <span className="w-4 h-4 rounded-full border-2 border-gray-200 border-t-[#DC2626] animate-spin" />
            ) : (
            <>
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            </>
            )}
            <span>{isLoading ? 'Signing you in…' : 'Continue with Google'}</span>
          </button>

          <div className="text-center text-xs text-gray-500 font-semibold pt-2">
            Don&apos;t have an outlet account?{' '}
            <Link href="/register" className="text-[#DC2626] font-extrabold hover:underline">
              Register New Outlet
            </Link>
          </div>

          <div className="border-t border-gray-100 pt-5 space-y-3 text-center text-[11px] text-gray-500">
            <p>Your outlet&rsquo;s records stay in your own account, protected by Google sign-in.</p>
            <p>
              Need help?{' '}
              <a href="https://wa.me/919912799855?text=Hi%20Vyapar%20Deepam%2C%20I%20need%20help%20signing%20in" target="_blank" rel="noopener noreferrer" className="font-bold text-[#16A34A] hover:underline">
                WhatsApp +91 99127 99855
              </a>
            </p>
          </div>
        </div>
      </div>

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" /></div>}>
      <LoginFormContent />
    </Suspense>
  );
}
