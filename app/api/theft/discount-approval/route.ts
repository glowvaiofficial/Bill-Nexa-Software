import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { writeAudit, raiseAlert, alertSettingsFor } from '@/lib/theft/audit';
import { roleCan } from '@/lib/staffPermissions';
import { DISCOUNT_REASONS } from '@/lib/theftPolicy';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// How long a manager's approval stays usable for placing the order. Short, so one approval cannot be
// kept and used later for another bill.
const APPROVAL_MINUTES = 10;



// A staff member asks for a discount above the outlet's limit. A manager (or the owner) approves with their PIN.
// The server issues a one-time approval id and records it. The order can only be saved with a discount above
// the limit when it carries an approval id that matches (see firestore.rules: orders create).
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_discount', 30, 10 * 60_000);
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
  if (!decoded.staff_id) return NextResponse.json({ error: 'Only staff sessions need a discount approval.' }, { status: 400 });

  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const actor = { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') };
  if (actor.role === 'kitchen' || actor.role === 'waiter') {
    return NextResponse.json({ error: 'Your role cannot give discounts.' }, { status: 403 });
  }
  const permissionsSnap = await adminDb().collection('users').doc(ownerId).get();
  if (!roleCan(permissionsSnap.data()?.role_permissions, actor.role, 'apply_discounts')) {
    return NextResponse.json({ error: 'Your role cannot give discounts.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
    return NextResponse.json({ error: 'Enter a valid discount amount.' }, { status: 400 });
  }

  const db = adminDb();
  const ownerSnap = await db.collection('users').doc(ownerId).get();
  const limit = ownerSnap.data()?.discount_limit;
  // No limit set, or the discount is within it: nothing to approve.
  if (typeof limit !== 'number' || amount <= limit) {
    return NextResponse.json({ ok: true, approval_id: null, required: false });
  }

  // The document this discount is for. The approval works only on that document, for this exact amount.
  const target = typeof body.target === 'string' ? body.target : '';
  if (!/^(orders|table_sessions)\/[A-Za-z0-9_-]{1,160}$/.test(target)) {
    return NextResponse.json({ error: 'Choose the bill or table this discount is for.' }, { status: 400 });
  }

  const reason = typeof body.reason === 'string' ? body.reason : '';
  if (!(DISCOUNT_REASONS as readonly string[]).includes(reason)) {
    return NextResponse.json({ error: 'Choose the reason for the discount.' }, { status: 400 });
  }

  const approverId = typeof body.approver_staff_id === 'string' ? body.approver_staff_id : '';
  const pin = typeof body.approver_pin === 'string' ? body.approver_pin : '';
  if (!approverId || !pin) return NextResponse.json({ error: 'A manager PIN is required for this discount.' }, { status: 400 });
  if (approverId === actor.id) return NextResponse.json({ error: 'A different manager must approve this discount.' }, { status: 400 });

  let approver;
  try {
    approver = await verifyApproverPin(ownerId, approverId, pin);
  } catch (err) {
    if (err instanceof PinError) {
      await writeAudit({
        ownerId, actor, action: 'manager_approval_denied', amount,
        details: { discount: amount, limit, status: err.status }, req,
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

  const approvalId = randomUUID();
  await db.collection('discount_approvals').doc(approvalId).set({
    owner_id: ownerId,
    target,
    amount,
    limit,
    requested_by_id: actor.id,
    requested_by_name: actor.name,
    approved_by_id: approver.id,
    approved_by_name: approver.name,
    approved_by_role: approver.role,
    reason,
    expires_ms: Date.now() + APPROVAL_MINUTES * 60_000,
    created_at: new Date().toISOString(),
  });

  await writeAudit({
    ownerId, actor, action: 'manager_approval_given', amount, approver,
    details: { discount: amount, limit, reason, approved_for: actor.name, approval_id: approvalId }, req,
  });
  if ((await alertSettingsFor(ownerId)).discount_alert) await raiseAlert({
    ownerId, type: 'discount_approved', severity: amount >= limit * 2 ? 'high' : 'medium', staff: actor, amount,
    details: `${actor.name} got a ₹${amount} discount approved by ${approver.name} (limit ₹${limit}).`,
  });

  return NextResponse.json({ ok: true, approval_id: approvalId, required: true, expires_in_minutes: APPROVAL_MINUTES });
}
