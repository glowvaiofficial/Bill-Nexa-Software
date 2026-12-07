import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { missingOutletDetails } from '@/lib/outletProfile';
import { BillingPeriod, createSubscription, fetchSubscription } from '@/lib/billing';

export const runtime = 'nodejs';

// Starts a Razorpay subscription for the signed-in owner and returns Razorpay's activation link. The
// browser goes to that link to authorise the payment method. If the trial is still running, the first
// charge is set for the trial's end, so nothing is charged during the trial.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'billing_subscribe', 10, 10 * 60_000);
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
  const period =
    body.period === 'monthly' || body.period === 'yearly' ? (body.period as BillingPeriod) : null;
  if (!period) return NextResponse.json({ error: 'Choose a billing period.' }, { status: 400 });

  try {
    const db = adminDb();
    const userRef = db.collection('users').doc(uid);
    const user = (await userRef.get()).data() || {};

    if (missingOutletDetails(user).length > 0) {
      return NextResponse.json({ error: 'Finish setting up your outlet details before subscribing.' }, { status: 400 });
    }
    if (user.subscription_status === 'active' && user.last_paid_at) {
      return NextResponse.json({ error: 'Your subscription is already active.' }, { status: 409 });
    }

    // Reuse an activation link that is still open for this owner and plan, instead of creating another.
    if (user.razorpay_subscription_id && user.razorpay_plan === period && user.razorpay_status === 'created') {
      const existing = await fetchSubscription(String(user.razorpay_subscription_id));
      if (existing?.status === 'created' && existing.short_url) {
        return NextResponse.json({ subscription_id: String(existing.id), short_url: String(existing.short_url) });
      }
    }

    // Charge from the end of the trial, or immediately if the trial is over (or ends in under 10 minutes).
    const trialEnd = user.trial_ends_at ? Date.parse(String(user.trial_ends_at)) : NaN;
    const startAtUnix = Number.isFinite(trialEnd) && trialEnd - Date.now() > 10 * 60_000 ? Math.floor(trialEnd / 1000) : undefined;

    const subscription = await createSubscription({ period, ownerUid: uid, startAtUnix });
    if (!subscription.short_url) throw new Error('Razorpay did not return an activation link.');
    await userRef.set(
      {
        razorpay_subscription_id: subscription.id,
        razorpay_plan: period,
        razorpay_status: subscription.status,
        razorpay_short_url: subscription.short_url,
        razorpay_updated_at: new Date().toISOString(),
      },
      { merge: true },
    );

    return NextResponse.json({ subscription_id: subscription.id, short_url: subscription.short_url });
  } catch (err: unknown) {
    console.error('Subscription create failed:', err);
    return NextResponse.json({ error: 'Could not start the subscription. Please try again.' }, { status: 502 });
  }
}
