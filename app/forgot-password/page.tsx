"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/site/AuthShell';
import { Mail, ArrowRight, CheckCircle2, ArrowLeft } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Toast } from '@/components/ui/Toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setToastMessage('Please enter your email address.');
      return;
    }

    setIsLoading(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setIsSent(true);
      setToastMessage('Password reset email sent! Check your inbox. 📧');
    } catch (err: any) {
      console.error("Password Reset Error:", err);
      let errorMsg = 'Failed to send reset email. Please try again.';
      if (err.code === 'auth/user-not-found') {
        errorMsg = 'No account found with this email address.';
      } else if (err.code === 'auth/invalid-email') {
        errorMsg = 'Invalid email address format.';
      }
      setToastMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <AuthShell
        title="Reset your password"
        subtitle="Enter your registered outlet email address and we will send a password reset link."
      >
        {isSent ? (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-mint-tint">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-[20px] font-bold">Reset email sent</h2>
              <p className="mt-2 text-[14.5px] text-nx-ink/70">
                We have sent a password reset link to <strong>{email}</strong>. Check your inbox and follow the instructions.
              </p>
            </div>
            <Link href="/login" className="nx-btn nx-btn-primary w-full">Return to sign in</Link>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div>
              <label htmlFor="reset-email" className="block text-[14px] font-bold">Email address</label>
              <div className="relative mt-2">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-nx-ink/50" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  placeholder="owner@yourrestaurant.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border-[1.5px] border-nx-ink bg-white py-3 pl-10 pr-3 text-[15px] outline-none transition-shadow focus:shadow-[3px_3px_0_#3347FF]"
                />
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="nx-btn nx-btn-primary w-full disabled:opacity-60">
              <span>{isLoading ? 'Sending email…' : 'Send reset link'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="text-center">
              <Link href="/login" className="inline-flex items-center gap-1.5 text-[14px] font-bold text-nx-blue hover:underline">
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </AuthShell>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </>
  );
}
