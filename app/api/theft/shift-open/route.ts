import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { writeAudit } from '@/lib/theft/audit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

const DENOMINATIONS = ['500', '200', '100', '50', '20', '10', 'coins'] as const;

// Opens today's shift. The person on duty chooses their name and enters their PIN, then counts the cash in the drawer.
// The record is written here, with the time, so it cannot be backdated from the browser.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_shift_open', 20, 10 * 60_000);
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
  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;

  const body = await req.json().catch(() => ({}));
  const staffId = typeof body.staff_id === 'string' ? body.staff_id : '';
  const pin = typeof body.pin === 'string' ? body.pin : '';
  if (!staffId || !pin) return NextResponse.json({ error: 'Choose who is on duty and enter their PIN.' }, { status: 400 });

  // Denominations are optional. When given, they must add up to the opening cash.
  const rawDenoms = (body.denominations && typeof body.denominations === 'object' ? body.denominations : {}) as Record<string, unknown>;
  const denominations: Record<string, number> = {};
  for (const d of DENOMINATIONS) {
    const n = Number(rawDenoms[d] ?? 0);
    if (!Number.isFinite(n) || n < 0 || n > 100_000) return NextResponse.json({ error: 'Check the cash count.' }, { status: 400 });
    denominations[d] = Math.round(n);
  }
  const hasDenominations = Object.values(denominations).some((n) => n > 0);
  const denominationTotal = DENOMINATIONS.reduce((s, d) => s + (d === 'coins' ? denominations[d] : Number(d) * denominations[d]), 0);
  const openingCash = Math.round(Number(body.opening_cash) * 100) / 100;
  if (!Number.isFinite(openingCash) || openingCash < 0 || openingCash > 10_000_000) {
    return NextResponse.json({ error: 'Count the cash in the drawer.' }, { status: 400 });
  }
  if (hasDenominations && Math.abs(denominationTotal - openingCash) > 0.5) {
    return NextResponse.json({ error: `The notes and coins add up to ₹${denominationTotal}, not ₹${openingCash}.` }, { status: 400 });
  }

  let on: { id: string; name: string; role: string };
  try {
    on = await verifyApproverPin(ownerId, staffId, pin, null);
  } catch (err) {
    if (err instanceof PinError) return NextResponse.json({ error: err.message }, { status: err.status });
    throw err;
  }

  const db = adminDb();
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const sessionRef = db.collection('shift_sessions').doc(`${ownerId}_${date}`);
  const closedToday = await db.collection('shifts').where('owner_id', '==', ownerId).where('date', '==', date).limit(1).get();
  if (!closedToday.empty) return NextResponse.json({ error: "Today's shift is already closed." }, { status: 409 });
  if ((await sessionRef.get()).exists) return NextResponse.json({ error: 'A shift is already open today.' }, { status: 409 });

  await sessionRef.set({
    id: sessionRef.id,
    owner_id: ownerId,
    date,
    staff_id: on.id,
    staff_name: on.name,
    opened_at: new Date().toISOString(),
    opening_cash: openingCash,
    denominations: hasDenominations ? denominations : null,
    status: 'active',
  });

  await writeAudit({
    ownerId, actor: { id: on.id, name: on.name, role: on.role }, action: 'shift_opened', amount: openingCash,
    details: { date, opening_cash: openingCash, denominations: hasDenominations ? denominations : null }, req,
  });

  return NextResponse.json({ ok: true, session_id: sessionRef.id });
}
