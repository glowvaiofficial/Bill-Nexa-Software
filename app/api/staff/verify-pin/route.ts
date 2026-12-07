import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';

import { limitRequest } from '@/lib/rateLimit';
import { outletBlocked } from '@/lib/accountStatus';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// The "Who is working?" lock screen on the owner's own device. The PIN is checked here, on the server, with the same
// lockout as every other PIN check, so no PIN hash ever has to be sent to the browser.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'staff_switch', 30, 10 * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let decoded: DecodedIdToken;
  try {
    decoded = await verifyOwnerOrStaffToken(token);
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }
  // Staff who signed in with their own link are already identified by their token; this is for the owner's device.
  if (decoded.owner_id || decoded.staff_id) {
    return NextResponse.json({ error: 'This is only for the owner\'s device.' }, { status: 403 });
  }
  const ownerId: string = decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;

  const body = await req.json().catch(() => ({}));
  const staffId = typeof body?.staff_id === 'string' ? body.staff_id : '';
  const pin = typeof body?.pin === 'string' ? body.pin : '';
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(staffId)) return NextResponse.json({ error: 'Choose who is working.' }, { status: 400 });

  try {
    const who = await verifyApproverPin(ownerId, staffId, pin, null, 'switch_');
    return NextResponse.json({ ok: true, staff: who });
  } catch (err) {
    if (err instanceof PinError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('Verify PIN error:', err);
    return NextResponse.json({ error: 'Could not check the PIN. Try again.' }, { status: 500 });
  }
}
