import { verifyGoogleToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { runPaymentSweep } from '@/lib/paymentSweep';

export const runtime = 'nodejs';
export const maxDuration = 60;

// The admin panel's auto-sync: checks every open payment now. Super admins only.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'admin_sweep', 30, 10 * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  try {
    const decoded = await verifyGoogleToken(token);
    const me = await adminDb().collection('users').doc(decoded.uid).get();
    if (me.data()?.is_super_admin !== true) return NextResponse.json({ error: 'Super admin only.' }, { status: 403 });
  } catch {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  }

  try {
    return NextResponse.json(await runPaymentSweep('admin'));
  } catch (err) {
    console.error('Admin payment sync failed:', err);
    return NextResponse.json({ error: 'Sync failed. Try again in a moment.' }, { status: 502 });
  }
}
