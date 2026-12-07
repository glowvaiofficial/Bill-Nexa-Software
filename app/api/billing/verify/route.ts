import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { appStatusFor, fetchSubscription, verifyCheckoutSignature } from '@/lib/billing';

export const runtime = 'nodejs';

// Called by the browser the moment Razorpay Checkout reports success. It proves the payment with the
// signature, then records the subscription on the owner's account straight away. The webhook also
// records every later change, so this is only the fast path.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'billing_verify', 30, 10 * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let uid: string;
  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ error: 'Only the owner account can subscribe.' }, { status: 403 });
    }
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id : '';
  const subscriptionId = typeof body.razorpay_subscription_id === 'string' ? body.razorpay_subscription_id : '';
  const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature : '';
  if (!paymentId || !subscriptionId || !signature) {
    return NextResponse.json({ error: 'The payment details are incomplete.' }, { status: 400 });
  }

  try {
    if (!verifyCheckoutSignature(paymentId, subscriptionId, signature)) {
      return NextResponse.json({ error: 'The payment could not be verified.' }, { status: 400 });
    }

    const db = adminDb();
    const userRef = db.collection('users').doc(uid);
    const user = (await userRef.get()).data() || {};
    // The subscription must belong to this owner. A valid signature for someone else's subscription
    // must not be attached to this account.
    if (user.razorpay_subscription_id !== subscriptionId) {
      return NextResponse.json({ error: 'This subscription does not belong to your account.' }, { status: 403 });
    }

    const subscription = await fetchSubscription(subscriptionId);
    const status = String(subscription?.status || '');
    const update: Record<string, unknown> = {
      razorpay_status: status,
      razorpay_last_payment_id: paymentId,
      razorpay_updated_at: new Date().toISOString(),
    };
    const appStatus = appStatusFor(status);
    if (appStatus) update.subscription_status = appStatus;
    if (status === 'active' && subscription.current_end) {
      update.subscription_expires_at = new Date(Number(subscription.current_end) * 1000).toISOString();
    }
    await userRef.set(update, { merge: true });

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    console.error('Subscription verify failed:', err);
    return NextResponse.json({ error: 'Could not confirm the payment yet. It will show up shortly.' }, { status: 502 });
  }
}
