import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';

import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { raiseAlert } from '@/lib/theft/audit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Unlocks the POS after it has been idle. Only the signed-in staff member can unlock their own session, with their
// own PIN. The same three-strike lockout applies.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_unlock', 20, 10 * 60_000);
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
  if (!decoded.staff_id) return NextResponse.json({ error: 'Only staff sessions are locked.' }, { status: 400 });

  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const body = await req.json().catch(() => ({}));
  const pin = typeof body.pin === 'string' ? body.pin : '';
  if (body.staff_id !== decoded.staff_id) return NextResponse.json({ error: 'Unlock with your own PIN.' }, { status: 400 });

  try {
    await verifyApproverPin(ownerId, String(decoded.staff_id), pin, null);
  } catch (err) {
    if (err instanceof PinError) {
      if (err.justLocked) {
        await raiseAlert({
          ownerId, type: 'failed_pin', severity: 'critical',
          staff: { id: String(decoded.staff_id), name: String(decoded.name || 'Staff') },
          details: 'Three wrong PINs at the POS unlock screen. The account is locked for 5 minutes.',
        });
      }
      return NextResponse.json({ error: err.message, locked: err.status === 423 }, { status: err.status });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}
