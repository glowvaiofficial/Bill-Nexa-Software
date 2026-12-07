import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { writeAudit, raiseAlert } from '@/lib/theft/audit';
import { voidNeedsApproval } from '@/lib/theftPolicy';
import { roleCan } from '@/lib/staffPermissions';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Large cash outs by staff are flagged in Theft Control.
const FLAG_CASH_OUT = 1000;

// A staff member records a manual cash in or cash out. Bigger outlets need a manager's PIN for it (the same rule as
// voids). The entry is written here, not from the browser, so a cashier cannot change the drawer without a record.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_cash_entry', 30, 10 * 60_000);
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
  if (!decoded.staff_id) return NextResponse.json({ error: 'Owner entries are recorded directly.' }, { status: 400 });

  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const actor = { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') };
  if (actor.role === 'kitchen' || actor.role === 'waiter') {
    return NextResponse.json({ error: 'Your role cannot record cash entries.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const type = body.type === 'in' || body.type === 'out' ? body.type : '';
  const amount = Math.round(Number(body.amount) * 100) / 100;
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 40) : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
  const date = typeof body.date === 'string' && !Number.isNaN(Date.parse(body.date)) ? new Date(body.date).toISOString() : new Date().toISOString();
  if (!type) return NextResponse.json({ error: 'Choose cash in or cash out.' }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return NextResponse.json({ error: 'Enter a valid amount.' }, { status: 400 });

  const db = adminDb();
  const ownerSnap = await db.collection('users').doc(ownerId).get();
  if (!roleCan(ownerSnap.data()?.role_permissions, actor.role, 'open_cash_drawer')) {
    return NextResponse.json({ error: 'Your role cannot record cash entries.' }, { status: 403 });
  }
  const needsPin = voidNeedsApproval(ownerSnap.data() as any);

  let approverName: string | null = null;
  let approver: { id: string; name: string; role: string } | undefined;
  if (needsPin) {
    const approverId = typeof body.approver_staff_id === 'string' ? body.approver_staff_id : '';
    const pin = typeof body.approver_pin === 'string' ? body.approver_pin : '';
    if (!approverId || !pin) return NextResponse.json({ error: 'A manager PIN is required for this cash entry.' }, { status: 400 });
    if (approverId === actor.id) return NextResponse.json({ error: 'A different manager must approve this cash entry.' }, { status: 400 });
    try {
      approver = await verifyApproverPin(ownerId, approverId, pin);
      approverName = approver.name;
    } catch (err) {
      if (err instanceof PinError) {
        await writeAudit({
          ownerId, actor, action: 'manager_approval_denied', amount,
          details: { cash_entry: type, category, status: err.status }, req,
        });
        if (err.justLocked) {
          await writeAudit({
            ownerId, actor, action: 'failed_pin_attempt', amount,
            details: { approver_staff_id: approverId, message: 'Three wrong PINs' }, flagged: true,
            flagReason: 'Three wrong PINs for an approver', req,
          });
          await raiseAlert({ ownerId, type: 'failed_pin', severity: 'critical', staff: actor, details: 'Three wrong approver PINs. Approvals are locked for 5 minutes.' });
        }
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
  }

  const id = `cd-${randomUUID()}`;
  await db.collection('cash_drawer').doc(id).set({
    id,
    owner_id: ownerId,
    type,
    amount,
    category: category || (type === 'in' ? 'Cash In' : 'Cash Out'),
    note: note || (type === 'in' ? 'Manual Cash In' : 'Manual Cash Out'),
    date,
    source: 'manual',
    recorded_by: actor.name,
    approved_by: approverName,
  });

  const flagged = type === 'out' && amount >= FLAG_CASH_OUT;
  await writeAudit({
    ownerId, actor, action: 'cash_entry_recorded', amount, approver: approver ?? null,
    details: { cash_entry: type, category, note, approved: needsPin, entry_id: id },
    flagged, flagReason: flagged ? `Cash out of ₹${amount} by ${actor.name}` : '', req,
  });

  return NextResponse.json({ ok: true, approval_id: id, id });
}
