import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { writeAudit, raiseAlert, alertSettingsFor } from '@/lib/theft/audit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// How long a manager's approval stays usable for closing the shift.
const APPROVAL_MINUTES = 10;

// A staff member closes the cash drawer with a count that differs from the expected cash. A manager (or the owner)
// approves the difference with their PIN. The server records the approval and raises an alert. The shift can only be
// saved with a difference that matches an approval for that shift.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_shift', 30, 10 * 60_000);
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
  if (!decoded.staff_id) return NextResponse.json({ error: 'Only staff sessions need a shift approval.' }, { status: 400 });

  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const actor = { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') };
  if (actor.role === 'kitchen' || actor.role === 'waiter') {
    return NextResponse.json({ error: 'Your role cannot close the cash drawer.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const shiftId = typeof body.shift_id === 'string' ? body.shift_id : '';
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(shiftId)) return NextResponse.json({ error: 'Shift not recognised.' }, { status: 400 });

  const difference = Math.round(Number(body.difference) * 100) / 100;
  if (!Number.isFinite(difference) || Math.abs(difference) > 1_000_000) {
    return NextResponse.json({ error: 'Enter a valid cash count.' }, { status: 400 });
  }
  if (difference === 0) return NextResponse.json({ ok: true, approval_id: null, required: false });

  const approverId = typeof body.approver_staff_id === 'string' ? body.approver_staff_id : '';
  const pin = typeof body.approver_pin === 'string' ? body.approver_pin : '';
  if (!approverId || !pin) return NextResponse.json({ error: 'A manager PIN is required for this count.' }, { status: 400 });
  if (approverId === actor.id) return NextResponse.json({ error: 'A different manager must approve this count.' }, { status: 400 });

  let approver;
  try {
    approver = await verifyApproverPin(ownerId, approverId, pin);
  } catch (err) {
    if (err instanceof PinError) {
      await writeAudit({
        ownerId, actor, action: 'manager_approval_denied', amount: Math.abs(difference),
        details: { shift_id: shiftId, difference, status: err.status }, req,
      });
      if (err.justLocked) {
        await writeAudit({
          ownerId, actor, action: 'failed_pin_attempt', amount: Math.abs(difference),
          details: { approver_staff_id: approverId, message: 'Three wrong PINs' }, flagged: true,
          flagReason: 'Three wrong PINs for an approver', req,
        });
        await raiseAlert({ ownerId, type: 'failed_pin', severity: 'critical', staff: actor, details: 'Three wrong approver PINs. Approvals are locked for 5 minutes.' });
      }
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }

  const approvalId = randomUUID();
  await adminDb().collection('shift_approvals').doc(approvalId).set({
    owner_id: ownerId,
    target: `shifts/${shiftId}`,
    amount: difference,
    requested_by_id: actor.id,
    requested_by_name: actor.name,
    approved_by_id: approver.id,
    approved_by_name: approver.name,
    approved_by_role: approver.role,
    expires_ms: Date.now() + APPROVAL_MINUTES * 60_000,
    created_at: new Date().toISOString(),
  });

  const short = difference < 0;
  const size = Math.abs(difference);
  await writeAudit({
    ownerId, actor, action: 'manager_approval_given', amount: size, approver,
    details: { shift_id: shiftId, difference, kind: short ? 'short' : 'over', approval_id: approvalId }, req,
  });
  const settings = await alertSettingsFor(ownerId);
  const critical = short && settings.cash_short_critical && size >= settings.cash_short_critical_amount;
  if (short ? settings.cash_short_any : settings.cash_over && size >= settings.cash_over_amount) {
    await raiseAlert({
      ownerId, type: short ? 'cash_short' : 'cash_over', staff: actor, amount: size,
      severity: critical ? 'critical' : short ? 'medium' : 'low',
      details: short
        ? `Cash drawer short by ₹${size} when ${actor.name} closed the shift. Approved by ${approver.name}.`
        : `Cash drawer over by ₹${size} when ${actor.name} closed the shift. Approved by ${approver.name}.`,
    });
  }

  return NextResponse.json({ ok: true, approval_id: approvalId, required: true, expires_in_minutes: APPROVAL_MINUTES });
}
