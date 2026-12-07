import { createHash } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

// Fixed-window counter kept in Firestore so every serverless instance shares it.
// Documents live in rate_limits/* and are only reachable with the admin SDK
// (the default-deny rule blocks clients). Add a TTL policy on `expires_at` in the
// Firebase console so old windows are cleaned up.

export function clientIp(req: NextRequest) {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
}

export async function checkRateLimit(bucket: string, key: string, max: number, windowMs: number): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  let db;
  try {
    db = adminDb();
  } catch {
    // Admin is not configured (FIREBASE_SERVICE_ACCOUNT_JSON missing). Fail open so
    // table ordering keeps working; staff login fails closed on its own without the key.
    return { ok: true };
  }
  const id = `${bucket}_${createHash('sha256').update(key).digest('hex').slice(0, 32)}`;
  const ref = db.collection('rate_limits').doc(id);
  const now = Date.now();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data();
    const live = data && data.reset_at > now;
    const count = live ? data.count : 0;
    const resetAt = live ? data.reset_at : now + windowMs;
    if (count >= max) {
      return { ok: false as const, retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
    }
    tx.set(ref, { count: count + 1, reset_at: resetAt, expires_at: new Date(resetAt) });
    return { ok: true as const };
  });
}

// Returns a 429 response when the limit is hit, or null to continue.
export async function limitRequest(req: NextRequest, bucket: string, max: number, windowMs: number, extraKey = ''): Promise<NextResponse | null> {
  const result = await checkRateLimit(bucket, `${clientIp(req)}|${extraKey}`, max, windowMs);
  if (result.ok) return null;
  return NextResponse.json(
    { error: 'Too many requests. Please wait a moment and try again.' },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSec) } },
  );
}
