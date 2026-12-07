import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';

import { limitRequest } from '@/lib/rateLimit';
import { billingRateLimits } from '@/lib/rateLimits';
import { syncSubscription } from '@/lib/billingSync';
import { syncPrepaidPayments } from '@/lib/billingPrepaid';

export const runtime = 'nodejs';

// "Check payment status": reads any open payment links and the subscription from Razorpay now, rather
// than waiting for the webhook.
export async function POST(req: NextRequest) {
  // The billing page checks every few seconds while a payment is pending, so allow a steady poll.
  const L = (await billingRateLimits()).sync;
  const limited = await limitRequest(req, 'billing_sync', L.max, L.windowMinutes * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let uid: string;
  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ error: 'Only the owner account can check billing.' }, { status: 403 });
    }
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  try {
    const applied = await syncPrepaidPayments(uid);
    const result = await syncSubscription(uid);
    return NextResponse.json({ ok: true, status: result.status, paid_invoices: applied + result.paid_invoices });
  } catch (err) {
    console.error('Payment status check failed:', err);
    return NextResponse.json({ error: 'Could not reach Razorpay just now. Please try again.' }, { status: 502 });
  }
}
