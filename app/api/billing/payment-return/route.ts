import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { billingRateLimits } from '@/lib/rateLimits';
import { syncPaymentLink, verifyPaymentLinkSignature } from '@/lib/billingPrepaid';

export const runtime = 'nodejs';

// The owner comes back from Razorpay's payment page. Razorpay's parameters are checked with the
// signature, the payment must belong to this owner, and only then is the paid period extended.
export async function POST(req: NextRequest) {
  const L = (await billingRateLimits()).payment_return;
  const limited = await limitRequest(req, 'billing_return', L.max, L.windowMinutes * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let uid: string;
  try {
    uid = (await verifyOwnerOrStaffToken(token)).uid;
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const linkId = String(body.razorpay_payment_link_id || '');
  const referenceId = String(body.razorpay_payment_link_reference_id || '');
  const status = String(body.razorpay_payment_link_status || '');
  const paymentId = String(body.razorpay_payment_id || '');
  const signature = String(body.razorpay_signature || '');
  if (!linkId || !referenceId || !signature) {
    return NextResponse.json({ error: 'The payment details are incomplete.' }, { status: 400 });
  }

  try {
    if (!verifyPaymentLinkSignature({ linkId, referenceId, status, paymentId, signature })) {
      return NextResponse.json({ error: 'The payment could not be verified.' }, { status: 400 });
    }
    const pay = (await adminDb().collection('billing_payments').doc(referenceId).get()).data();
    if (!pay || pay.owner_uid !== uid) {
      return NextResponse.json({ error: 'This payment does not belong to your account.' }, { status: 403 });
    }
    const outcome = await syncPaymentLink(referenceId);
    if (outcome === 'paid') return NextResponse.json({ ok: true, result: outcome });
    const messages: Record<string, string> = { expired: 'This payment link has expired. Choose the months again to pay.', cancelled: 'This payment was cancelled. Nothing was charged.', created: 'The payment is not complete yet. We will keep checking, and it will show here once Razorpay confirms it.', partial: 'Only part of the amount was paid. Please pay the full amount.' };
    return NextResponse.json({ ok: false, result: outcome, error: messages[outcome] || 'The payment is not complete yet.' });
  } catch (err) {
    console.error('Payment return failed:', err);
    return NextResponse.json({ error: 'Could not confirm the payment yet. Press Check payment status in a moment.' }, { status: 502 });
  }
}
