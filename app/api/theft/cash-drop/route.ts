import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { writeAudit, raiseAlert } from '@/lib/theft/audit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// A mid-shift cash drop: cash taken out of the drawer because it is too full. A manager (or the owner) approves it
// with a PIN. The drop is recorded as cash out for the day, the owner is alerted, and the audit trail is written.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_cash_drop', 20, 10 * 60_000);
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
  const amount = Math.round(Number(body.amount) * 100) / 100;
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 200) : '';
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return NextResponse.json({ error: 'Enter the amount taken out.' }, { status: 400 });
  if (!reason) return NextResponse.json({ error: 'Write the reason for the cash drop.' }, { status: 400 });

  const actor = decoded.staff_id
    ? { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') }
    : { id: decoded.uid as string, name: 'Owner', role: 'owner' };
  if (actor.role === 'kitchen' || actor.role === 'waiter') {
    return NextResponse.json({ error: 'Your role cannot take cash out of the drawer.' }, { status: 403 });
  }

  // Owner sessions need no approval. Anyone else needs a manager's or owner's PIN.
  let approver: { id: string; name: string; role: string } | null = null;
  if (decoded.staff_id) {
    const approverId = typeof body.approver_staff_id === 'string' ? body.approver_staff_id : '';
    const pin = typeof body.approver_pin === 'string' ? body.approver_pin : '';
    if (!approverId || !pin) return NextResponse.json({ error: 'A manager PIN is required for a cash drop.' }, { status: 400 });
    if (approverId === actor.id) return NextResponse.json({ error: 'A different manager must approve this cash drop.' }, { status: 400 });
    try {
      approver = await verifyApproverPin(ownerId, approverId, pin);
    } catch (err) {
      if (err instanceof PinError) {
        await writeAudit({ ownerId, actor, action: 'manager_approval_denied', amount, details: { cash_drop: true, status: err.status }, req });
        if (err.justLocked) {
          await raiseAlert({ ownerId, type: 'failed_pin', severity: 'critical', staff: actor, details: 'Three wrong approver PINs. Approvals are locked for 5 minutes.' });
        }
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
  }

  const id = `cd-${randomUUID()}`;
  await adminDb().collection('cash_drawer').doc(id).set({
    id,
    owner_id: ownerId,
    type: 'out',
    amount,
    category: 'Cash drop',
    note: `Cash drop: ${reason}`,
    date: new Date().toISOString(),
    source: 'manual',
    recorded_by: actor.name,
    approved_by: approver?.name ?? null,
  });

  await writeAudit({ ownerId, actor, action: 'cash_drop', amount, approver, details: { reason, entry_id: id }, req });
  await raiseAlert({
    ownerId, type: 'cash_drop', severity: amount >= 1000 ? 'high' : 'medium', staff: actor, amount,
    details: `${actor.name} took ₹${amount} out of the drawer (${reason})${approver ? `, approved by ${approver.name}` : ''}.`,
  });

  return NextResponse.json({ ok: true, approval_id: id, id });
}
