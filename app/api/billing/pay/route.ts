import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { billingRateLimits } from '@/lib/rateLimits';
import { missingOutletDetails } from '@/lib/outletProfile';
import { createPaymentLink, MONTH_OPTIONS } from '@/lib/billingPrepaid';
import { isAdminEmail } from '@/lib/adminAccess';

export const runtime = 'nodejs';

// Starts a one-time payment for 1, 3, 6 or 12 months and returns Cashfree's payment page. Cashfree sends
// the owner back to /billing when they finish. The paid period is extended once the payment is confirmed.
export async function POST(req: NextRequest) {
  const L = (await billingRateLimits()).pay;
  const limited = await limitRequest(req, 'billing_pay', L.max, L.windowMinutes * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let uid: string;
  let email = '';
  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ error: 'Only the owner account can pay for the plan.' }, { status: 403 });
    }
    uid = decoded.uid;
    email = decoded.email || '';
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  // A ₹1 payment to try the checkout end to end. Only the platform's own admin accounts may start one.
  const isTest = body.test === true;
  if (isTest && !isAdminEmail(email)) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  }
  const months = isTest ? 1 : Number(body.months);
  if (!(MONTH_OPTIONS as readonly number[]).includes(months)) {
    return NextResponse.json({ error: 'Choose 1, 3, 6 or 12 months.' }, { status: 400 });
  }

  const user = (await adminDb().collection('users').doc(uid).get()).data() || {};
  const missing = missingOutletDetails(user);
  if (missing.length > 0) {
    return NextResponse.json({ error: `Finish your outlet details first: ${missing.join(', ')}.`, missing }, { status: 400 });
  }

  try {
    const link = await createPaymentLink({
      ownerUid: uid,
      months,
      testAmountPaise: isTest ? 100 : undefined,
      name: String(user.restaurant_name || ''),
      phone: String(user.phone || ''),
      email: email || String(user.email || ''),
    });
    return NextResponse.json(link);
  } catch (err: unknown) {
    console.error('Payment link failed:', err);
    return NextResponse.json({ error: 'Could not start the payment. Please try again.' }, { status: 502 });
  }
}
