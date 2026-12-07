// Server side of the outlet account status (see accountStatusCore.ts for the statuses and messages).
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { accountStatusOf, STATUS_MESSAGE } from '@/lib/accountStatusCore';

export { ACCOUNT_STATUSES, STATUS_MESSAGE, accountStatusOf } from '@/lib/accountStatusCore';
export type { AccountStatus } from '@/lib/accountStatusCore';

// For API routes: a response that refuses the request when the outlet is not active, or null to carry on.
export async function outletBlocked(ownerId: string): Promise<NextResponse | null> {
  if (!ownerId) return null;
  const snap = await adminDb().collection('users').doc(ownerId).get();
  const status = accountStatusOf(snap.data());
  if (status === 'active') return null;
  return NextResponse.json({ error: STATUS_MESSAGE[status], account_status: status }, { status: 403 });
}
