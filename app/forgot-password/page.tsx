"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/site/Site';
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
    <div className="min-h-screen bg-gray-50/60 font-sans text-[#111827] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 select-none">
      
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        {/* Header Logo */}
        <Link href="/" className="inline-flex items-center space-x-2 group">
          <div className="group-hover:scale-105 transition-transform">
            <BrandMark size={48} />
          </div>
          <span className="font-black text-2xl text-[#111827]">Vyapar Deepam</span>
        </Link>

        <h2 className="text-2xl font-black text-[#111827]">Reset Your Password</h2>
        <p className="text-xs text-gray-500 font-semibold">
          Enter your registered outlet email address and we&apos;ll send a password reset link.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-8 shadow-xl rounded-3xl border border-gray-200 space-y-6">
          
          {isSent ? (
            <div className="text-center space-y-4 font-sans py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#111827]">Reset Email Sent!</h3>
                <p className="text-xs text-gray-500 mt-1">
                  We&apos;ve sent a password reset link to <strong>{email}</strong>. Please check your inbox and follow the instructions.
                </p>
              </div>
              <Link
                href="/login"
                className="w-full py-3 bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-extrabold text-center block transition-colors shadow-xs"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4 text-xs font-sans">
              
              {/* Email */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="owner@tindiklubb.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-extrabold shadow-md transition-colors flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                <span>{isLoading ? 'Sending Email...' : 'Send Reset Link'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center space-x-1 text-xs font-bold text-gray-600 hover:text-[#DC2626]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>

            </form>
          )}

        </div>
      </div>

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
