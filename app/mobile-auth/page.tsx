'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut,
} from '@/lib/firebase';
import type { User } from 'firebase/auth';

export default function MobileAuthPage() {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<'checking' | 'ready' | 'signing_in' | 'redirecting' | 'error'>('checking');
  const [error, setError] = useState('');
  const [deepLink, setDeepLink] = useState('');
  const autoTried = useRef(false);

  const bridgeToApp = useCallback(async (u: User) => {
    setStatus('redirecting');
    setError('');
    try {
      const idToken = await u.getIdToken(true);
      const res = await fetch('/api/auth/mobile-token', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) {
        throw new Error(data?.error || 'Could not create mobile session.');
      }
      const url = `billnexa://auth?token=${encodeURIComponent(data.token)}`;
      setDeepLink(url);
      window.location.href = url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not return to Bill Nexa app.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let active = true;
    getRedirectResult(auth).catch((err) => {
      if (!active) return;
      setError(err?.message || 'Google sign-in was cancelled or failed.');
      setStatus('error');
    });

    const unsub = onAuthStateChanged(auth, (u) => {
      if (!active) return;
      setUser(u);
      if (u) {
        try { sessionStorage.removeItem('bn-auth-tried'); } catch { /* private mode */ }
        void bridgeToApp(u);
      } else {
        setStatus('ready');
        // Go straight to Google, so the owner does not have to tap a button on this page first. Tried once per visit:
        // if they come back without signing in (cancelled), the button below is shown instead of looping.
        let tried = false;
        try { tried = sessionStorage.getItem('bn-auth-tried') === '1'; } catch { /* private mode */ }
        if (!autoTried.current && !tried) {
          autoTried.current = true;
          try { sessionStorage.setItem('bn-auth-tried', '1'); } catch { /* private mode */ }
          setStatus('signing_in');
          signInWithRedirect(auth, googleProvider).catch((err: unknown) => {
            setError(err instanceof Error ? err.message : 'Google sign-in failed.');
            setStatus('error');
          });
        }
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [bridgeToApp]);

  const handleGoogleSignIn = async () => {
    setError('');
    setStatus('signing_in');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          setError(redirectErr instanceof Error ? redirectErr.message : 'Google sign-in failed.');
          setStatus('error');
          return;
        }
      }
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setStatus('error');
    }
  };

  const handleSwitchAccount = async () => {
    setDeepLink('');
    setError('');
    await signOut(auth);
    setStatus('ready');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F4F6FC', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 380, background: '#FFFFFF', borderRadius: 20, border: '1px solid #D9DDF0', padding: 24, textAlign: 'center', boxShadow: '0 8px 30px rgba(11,16,38,0.06)' }}>
        <div style={{ width: 52, height: 52, borderRadius: 14, background: '#3347FF', color: '#FFFFFF', fontWeight: 900, fontSize: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
          BN
        </div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0B1026' }}>Bill Nexa</h1>
        <p style={{ margin: '6px 0 20px', fontSize: 13, color: '#636B8F' }}>
          Sign in to sync your mobile POS with your web account
        </p>

        {error ? (
          <div style={{ background: '#FFE1E1', color: '#FF5C5C', padding: '10px 12px', borderRadius: 12, fontSize: 12, fontWeight: 700, marginBottom: 14 }}>
            {error}
          </div>
        ) : null}

        {status === 'redirecting' ? (
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: '#0B1026', marginBottom: 12 }}>
              Returning to Bill Nexa app…
            </p>
            {deepLink ? (
              <a
                href={deepLink}
                style={{ display: 'block', background: '#3347FF', color: '#FFFFFF', textDecoration: 'none', borderRadius: 14, padding: '14px 16px', fontSize: 14, fontWeight: 800, marginBottom: 10 }}
              >
                Open Bill Nexa App
              </a>
            ) : null}
            {user ? (
              <button
                type="button"
                onClick={handleSwitchAccount}
                style={{ background: 'transparent', border: 'none', color: '#636B8F', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 8 }}
              >
                Signed in as {user.email} · Use another account
              </button>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={status === 'checking' || status === 'signing_in'}
            style={{ width: '100%', background: '#3347FF', color: '#FFFFFF', border: 'none', borderRadius: 14, padding: '14px 16px', fontSize: 14, fontWeight: 800, cursor: 'pointer', opacity: status === 'checking' || status === 'signing_in' ? 0.65 : 1 }}
          >
            {status === 'checking' ? 'Checking session…' : status === 'signing_in' ? 'Opening Google…' : 'Continue with Google'}
          </button>
        )}
      </div>
    </div>
  );
}
