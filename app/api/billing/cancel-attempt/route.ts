import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { cashfree } from '@/lib/cashfree';

export const runtime = 'nodejs';

// The owner cancels a payment they started and have not paid. The payment link is cancelled on Cashfree
// as well, so it cannot be paid later. Nothing is charged.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'billing_cancel', 30, 10 * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let uid: string;
  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ error: 'Only the owner account can cancel a payment.' }, { status: 403 });
    }
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const referenceId = typeof body.reference_id === 'string' ? body.reference_id : '';
  if (!referenceId) return NextResponse.json({ error: 'Choose the payment to cancel.' }, { status: 400 });

  const db = adminDb();
  const ref = db.collection('billing_payments').doc(referenceId);
  const pay = (await ref.get()).data();
  if (!pay || pay.owner_uid !== uid) return NextResponse.json({ error: 'This payment does not belong to your account.' }, { status: 403 });
  if (pay.status === 'paid') return NextResponse.json({ error: 'This payment has already been paid, so it cannot be cancelled.' }, { status: 409 });
  if (pay.status === 'cancelled' || pay.status === 'expired') return NextResponse.json({ ok: true, status: pay.status });

  try {
    await cashfree('PATCH', `/orders/${encodeURIComponent(String(pay.payment_link_id))}`, { order_status: 'TERMINATED' });
  } catch (err: unknown) {
    // Cashfree says the link is already closed (paid, expired or cancelled). Check what it is now, instead of guessing.
    const current = await cashfree<{ order_status: string }>('GET', `/orders/${encodeURIComponent(String(pay.payment_link_id))}`).then((r) => ({ status: r.order_status === 'PAID' ? 'paid' : r.order_status === 'EXPIRED' ? 'expired' : r.order_status === 'TERMINATED' ? 'cancelled' : 'active' })).catch(() => null);
    if (current?.status === 'paid') return NextResponse.json({ error: 'This payment has already been paid, so it cannot be cancelled.' }, { status: 409 });
    if (!current || (current.status !== 'cancelled' && current.status !== 'expired')) {
      console.error('Cancel payment link failed:', err);
      return NextResponse.json({ error: 'Could not cancel the payment right now. Please try again.' }, { status: 502 });
    }
  }

  await ref.set({ status: 'cancelled', checked_at: new Date().toISOString(), cancelled_by: 'owner' }, { merge: true });
  await db.collection('users').doc(uid).set({ payment_pending_ref: null }, { merge: true });
  return NextResponse.json({ ok: true, status: 'cancelled' });
}
