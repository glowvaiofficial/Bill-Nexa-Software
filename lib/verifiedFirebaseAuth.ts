import { metric } from '@vercel/functions';
import { adminAuth } from '@/lib/firebaseAdmin';
import { firebaseIdentityKind } from '@/lib/firebaseIdentity';
import type { DecodedIdToken } from 'firebase-admin/auth';

export async function verifyOwnerOrStaffToken(token: string): Promise<DecodedIdToken> {
  const decoded = await adminAuth().verifyIdToken(token);
  const identity = firebaseIdentityKind(decoded);
  metric('auth.identity_checks', 1, { outcome: identity });
  if (identity === 'denied') {
    throw new Error('A verified Google sign-in or valid staff session is required.');
  }
  return decoded;
}

export async function verifyGoogleToken(token: string): Promise<DecodedIdToken> {
  const decoded = await adminAuth().verifyIdToken(token);
  const identity = firebaseIdentityKind(decoded);
  const allowed = identity === 'google_owner';
  metric('auth.admin_identity_checks', 1, { outcome: allowed ? 'verified_google' : 'denied' });
  if (!allowed) {
    throw new Error('A verified Google sign-in is required.');
  }
  return decoded;
}
