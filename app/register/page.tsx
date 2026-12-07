'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/site/Site';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { auth, googleProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged } from '@/lib/firebase';
import { Toast } from '@/components/ui/Toast';
import { describeAuthError } from '@/lib/authErrors';

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          setToastMessage('Account created successfully! Opening POS Terminal... 🎉');
          setTimeout(() => router.push('/dashboard'), 500);
        }
      })
      .catch((err) => {
        console.error('Redirect sign-up error:', err);
        setError(describeAuthError(err));
      });

    const unsub = onAuthStateChanged(auth, (user) => {
      setCheckingSession(false);
      if (user) router.replace('/dashboard');
    });
    return () => unsub();
  }, [router]);

  // Signing up IS signing in with Google — the first sign-in auto-creates the outlet's
  // Firestore profile (see lib/store.tsx), scoped to that Google account's uid.
  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setToastMessage('Account created successfully! Opening POS Terminal... 🎉');
      setTimeout(() => router.push('/dashboard'), 500);
    } catch (err: any) {
      console.error('Google sign-up error:', err);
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
        <h2 className="text-2xl font-black text-[#111827]">Register New Restaurant Account</h2>
        <p className="text-xs text-gray-500 font-semibold">
          Create your account for isolated Cloud POS, driverless printing & sales analytics.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-8 shadow-xl rounded-3xl border border-gray-200 space-y-6">

          {error && (
            <div className="p-4 bg-red-50 border-2 border-red-500 rounded-2xl text-red-900 space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <h4 className="text-xs font-black uppercase text-red-700">Registration Error</h4>
              </div>
              <p className="text-xs font-semibold text-red-800 leading-snug pl-7">{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={isLoading}
            className="w-full py-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 rounded-xl text-xs font-bold shadow-2xs transition-colors flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>{isLoading ? 'Creating Account...' : 'Sign Up with Google'}</span>
          </button>

          <div className="text-center text-xs text-gray-500 font-semibold pt-2">
            Already have an account?{' '}
            <Link href="/login" className="text-[#DC2626] font-extrabold hover:underline">
              Sign In Here
            </Link>
          </div>

        </div>
      </div>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
