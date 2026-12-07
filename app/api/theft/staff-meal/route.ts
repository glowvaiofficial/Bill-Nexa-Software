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

// A meal given to staff, recorded so it shows on the shift summary. At bigger outlets a manager PIN is needed, the same
// rule as voids, because a staff meal is a common way for stock to go missing.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_staff_meal', 30, 10 * 60_000);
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
  const actor = decoded.staff_id
    ? { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') }
    : { id: decoded.uid as string, name: 'Owner', role: 'owner' };
  if (actor.role === 'kitchen' || actor.role === 'waiter') {
    return NextResponse.json({ error: 'Your role cannot record staff meals.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const items = typeof body.items === 'string' ? body.items.trim().slice(0, 200) : '';
  const amount = Math.round(Number(body.amount) * 100) / 100;
  if (!items) return NextResponse.json({ error: 'Describe the meal.' }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return NextResponse.json({ error: 'Enter the value of the meal.' }, { status: 400 });

  const db = adminDb();
  const ownerSnap = await db.collection('users').doc(ownerId).get();
  const permissions = ownerSnap.data()?.role_permissions;
  if (actor.role !== 'owner' && !roleCan(permissions, actor.role, 'place_orders')) {
    return NextResponse.json({ error: 'Your role cannot record staff meals.' }, { status: 403 });
  }

  let approver: { id: string; name: string; role: string } | null = null;
  if (actor.role !== 'owner' && voidNeedsApproval(ownerSnap.data() as any)) {
    const approverId = typeof body.approver_staff_id === 'string' ? body.approver_staff_id : '';
    const pin = typeof body.approver_pin === 'string' ? body.approver_pin : '';
    if (!approverId || !pin) return NextResponse.json({ error: 'A manager PIN is required for a staff meal.' }, { status: 400 });
    if (approverId === actor.id) return NextResponse.json({ error: 'A different manager must approve this meal.' }, { status: 400 });
    try {
      approver = await verifyApproverPin(ownerId, approverId, pin);
    } catch (err) {
      if (err instanceof PinError) {
        await writeAudit({ ownerId, actor, action: 'manager_approval_denied', amount, details: { staff_meal: items, status: err.status }, req });
        if (err.justLocked) {
          await raiseAlert({ ownerId, type: 'failed_pin', severity: 'critical', staff: actor, details: 'Three wrong approver PINs. Approvals are locked for 5 minutes.' });
        }
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
  }

  const id = `meal-${randomUUID()}`;
  await db.collection('staff_meals').doc(id).set({
    id,
    owner_id: ownerId,
    items,
    amount,
    date: new Date().toISOString(),
    recorded_by: actor.name,
    approved_by: approver?.name ?? null,
  });

  await writeAudit({
    ownerId, actor, action: 'staff_meal_logged', amount, approver,
    details: { items, meal_id: id }, req,
  });

  return NextResponse.json({ ok: true, approval_id: id, id });
}
