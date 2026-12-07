import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { ensureTrialStarted } from '@/lib/billing';

export const runtime = 'nodejs';

// Called by the workspace when an owner opens the app. Starts the trial from registration if it has
// not started yet, and moves older trials back to their registration date. Owner accounts only.
export async function POST(req: NextRequest) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ ok: true, skipped: 'staff' });
    }
    await ensureTrialStarted(decoded.uid);
    const snap = await adminDb().collection('users').doc(decoded.uid).get();
    return NextResponse.json({ ok: true, trial_ends_at: snap.data()?.trial_ends_at || null });
  } catch (err) {
    console.error('Trial start failed:', err);
    return NextResponse.json({ error: 'Could not start the trial. Please refresh.' }, { status: 500 });
  }
}
