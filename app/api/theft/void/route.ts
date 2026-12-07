import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { PinError, verifyApproverPin, Approver } from '@/lib/theft/pinGuard';
import { writeAudit, raiseAlert, alertSettingsFor } from '@/lib/theft/audit';
import { voidNeedsApproval } from '@/lib/theftPolicy';
import { roleCan } from '@/lib/staffPermissions';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

export const VOID_REASONS = [
  'Customer cancelled the order',
  'Wrong item added by mistake',
  'Kitchen could not prepare it',
  'Customer changed their mind',
  'Owner approved',
  'Other',
] as const;

const FLAG_VOIDS_PER_DAY = 3;

// Void a saved bill. Staff cannot void on their own: a manager (or the owner) must approve with their PIN.
// The bill moves to the voids record together with the reason, the requester and the approver, in one step.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_void', 30, 10 * 60_000);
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
    return NextResponse.json({ error: 'Your role cannot void orders.' }, { status: 403 });
  }
  const permissionsSnap = await adminDb().collection('users').doc(ownerId).get();
  if (!roleCan(permissionsSnap.data()?.role_permissions, actor.role, 'void_orders')) {
    return NextResponse.json({ error: 'Your role cannot void orders.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const orderId = typeof body.order_id === 'string' ? body.order_id.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
  if (!orderId) return NextResponse.json({ error: 'Choose the order to void.' }, { status: 400 });
  if (!(VOID_REASONS as readonly string[]).includes(reason)) return NextResponse.json({ error: 'Choose a reason for the void.' }, { status: 400 });
  if (reason === 'Other' && !note) return NextResponse.json({ error: 'Write the reason in the note.' }, { status: 400 });

  const db = adminDb();
  const ownerSnap = await db.collection('users').doc(ownerId).get();

  // Approval: the owner's own session needs no PIN. Staff need a manager's or owner's PIN only where the
  // outlet requires it (bigger places). Small outlets let staff void, and the void is still logged.
  let approver: Approver | null = null;
  if (actor.role === 'owner') {
    approver = { id: actor.id, name: actor.name, role: 'owner' };
  } else if (!voidNeedsApproval(ownerSnap.data() as any)) {
    approver = null;
  } else {
    const approverId = typeof body.approver_staff_id === 'string' ? body.approver_staff_id : '';
    const pin = typeof body.approver_pin === 'string' ? body.approver_pin : '';
    if (!approverId || !pin) return NextResponse.json({ error: 'A manager PIN is required to void.' }, { status: 400 });
    if (approverId === actor.id) return NextResponse.json({ error: 'A different manager must approve this void.' }, { status: 400 });
    try {
      approver = await verifyApproverPin(ownerId, approverId, pin);
    } catch (err) {
      if (err instanceof PinError) {
        await writeAudit({
          ownerId, actor, action: 'manager_approval_denied', orderId,
          details: { reason, status: err.status }, req,
        });
        if (err.justLocked) {
          await writeAudit({
            ownerId, actor, action: 'failed_pin_attempt', orderId,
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

  const orderRef = db.collection('orders').doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists || (snap.data() as any)?.owner_id !== ownerId) {
    return NextResponse.json({ error: 'That order was not found.' }, { status: 404 });
  }
  const order = snap.data() as any;
  const amount = Number(order.total) || 0;

  // How many bills this person has voided today (Indian date), for the flag.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const previous = await db.collection('voids').where('owner_id', '==', ownerId).where('voided_by_id', '==', actor.id).limit(500).get();
  const earlierToday = previous.docs.filter((d) => String(d.data().voided_at || '').slice(0, 10) === today).length;
  const voidsToday = earlierToday + 1;
  const flagged = voidsToday >= FLAG_VOIDS_PER_DAY;
  const settings = await alertSettingsFor(ownerId);

  // A void takes the bill out AND puts back everything the sale had changed, all in one transaction: the customer's
  // credit balance, the cash drawer, loyalty points, coupon use, retail stock and the table's running total. Before this
  // only the bill itself was deleted, so the drawer, the credit book and the stock all kept counting a sale that never was.
  const owner = ownerSnap.data() || {};
  const phoneRaw = String(order.customer_phone || '');
  const phoneDigits = phoneRaw.replace(/\D/g, '').slice(-10);
  const validPhone = /^[6-9]\d{9}$/.test(phoneDigits);
  const isCredit = order.payment_method === 'due' || order.is_credit === true;

  // Found before the transaction (a query cannot be read inside it); each document is read again inside it.
  let customerRef: FirebaseFirestore.DocumentReference | null = null;
  if (isCredit && (validPhone || phoneRaw)) {
    for (const value of [...new Set([phoneDigits, phoneRaw].filter(Boolean))]) {
      const found = await db.collection('customers').where('owner_id', '==', ownerId).where('phone', '==', value).limit(1).get();
      if (!found.empty) { customerRef = found.docs[0].ref; break; }
    }
  }
  let couponRef: FirebaseFirestore.DocumentReference | null = null;
  if (typeof order.coupon_code === 'string' && order.coupon_code) {
    const found = await db.collection('coupons').where('owner_id', '==', ownerId).where('code', '==', order.coupon_code).limit(1).get();
    if (!found.empty) couponRef = found.docs[0].ref;
  }

  const nowIso = new Date().toISOString();
  const items: { menu_item_id: string; item_name: string; qty: number }[] = Array.isArray(order.items) ? order.items : [];
  const productLines = items.filter((i) => typeof i.menu_item_id === 'string' && i.menu_item_id.startsWith('prod-'));
  const earned = typeof order.points_earned === 'number'
    ? order.points_earned
    : (validPhone ? Math.floor((amount * (typeof owner.loyalty_earn_per_100 === 'number' ? owner.loyalty_earn_per_100 : 1)) / 100) : 0);
  const redeemed = Number(order.points_redeemed) || 0;

  const outcome = await db.runTransaction(async (tx) => {
    // Every read comes first.
    const orderNow = await tx.get(orderRef);
    if (!orderNow.exists) return 'gone' as const;
    const customerSnap = customerRef ? await tx.get(customerRef) : null;
    const loyaltyRef = validPhone ? db.collection('loyalty').doc(`${ownerId}_${phoneDigits}`) : null;
    const loyaltySnap = loyaltyRef ? await tx.get(loyaltyRef) : null;
    const couponSnap = couponRef ? await tx.get(couponRef) : null;
    const tableRef = order.type === 'dine-in' && order.table_number != null ? db.collection('table_sessions').doc(`${ownerId}_${order.table_number}`) : null;
    const tableSnap = tableRef ? await tx.get(tableRef) : null;
    const productRefs = productLines.map((i) => db.collection('products').doc(i.menu_item_id.slice(5)));
    const productSnaps = productRefs.length ? await tx.getAll(...productRefs) : [];

    tx.set(db.collection('voids').doc(), {
      owner_id: ownerId,
      order_id: orderId,
      order_number: order.order_number ?? null,
      total: amount,
      payment_method: order.payment_method ?? null,
      created_at: order.created_at ?? null,
      voided_at: nowIso,
      voided_by_id: actor.id,
      voided_by_name: actor.name,
      voided_by_role: actor.role,
      approved_by_id: approver?.id ?? null,
      approved_by_name: approver?.name ?? null,
      approved_by_role: approver?.role ?? null,
      reason,
      note,
    });
    tx.delete(orderRef);

    // Credit sale: the customer no longer owes it.
    if (customerSnap?.exists) {
      tx.update(customerSnap.ref, { total_due: Math.max(0, (Number(customerSnap.data()?.total_due) || 0) - amount) });
    }
    // Cash taken at the till: an offsetting entry, so the drawer and the Z-report balance and the history stays visible.
    const cashPortion = Array.isArray(order.payments) && order.payments.length
      ? order.payments.filter((p: any) => p?.method === 'cash').reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
      : (order.payment_method === 'cash' ? amount : 0);
    if (cashPortion > 0) {
      tx.set(db.collection('cash_drawer').doc(`cd-void-${orderId}`), {
        owner_id: ownerId, type: 'out', amount: cashPortion, note: `Void of order ${order.order_number ?? orderId}`,
        date: nowIso, source: 'auto', category: 'Void', order_id: orderId,
      });
    }
    // Loyalty: the points the sale earned come off, the points it used come back, and the visit and spend are undone.
    if (loyaltyRef && loyaltySnap?.exists) {
      const l = loyaltySnap.data() || {};
      tx.update(loyaltyRef, {
        points: Math.max(0, (Number(l.points) || 0) - earned + redeemed),
        visits: Math.max(0, (Number(l.visits) || 0) - 1),
        lifetime_spend: Math.max(0, (Number(l.lifetime_spend) || 0) - amount),
        updated_at: nowIso,
      });
    }
    if (couponSnap?.exists) tx.update(couponSnap.ref, { uses: Math.max(0, (Number(couponSnap.data()?.uses) || 0) - 1) });
    // Retail items go back on the shelf, as their own batch (the sale used up batches; their expiry is unknown here).
    productSnaps.forEach((snap, i) => {
      if (!snap.exists || snap.data()?.owner_id !== ownerId) return;
      const line = productLines[i];
      tx.update(snap.ref, { stock: FieldValue.increment(line.qty) });
      tx.set(db.collection('batches').doc(`bat-void-${orderId}-${i}`), {
        owner_id: ownerId, product_id: snap.id, product_name: line.item_name, lot_no: `VOID-${order.order_number ?? orderId}`,
        qty_remaining: line.qty, expiry_date: '', unit_cost: 0, received_at: nowIso,
      });
    });
    // The table's running total no longer includes this bill.
    if (tableRef && tableSnap?.exists) {
      const t = tableSnap.data() || {};
      tx.update(tableRef, {
        pos_total: Math.max(0, (Number(t.pos_total) || 0) - amount),
        pos_order_numbers: (Array.isArray(t.pos_order_numbers) ? t.pos_order_numbers : []).filter((n: unknown) => n !== order.order_number),
      });
    }
    return 'voided' as const;
  });
  if (outcome === 'gone') return NextResponse.json({ error: 'That order was not found.' }, { status: 404 });

  await writeAudit({
    ownerId, actor, action: 'order_voided', orderId, amount, approver,
    details: { reason, note, order_number: order.order_number ?? null, voids_today: voidsToday },
    flagged, flagReason: flagged ? `${voidsToday} voids today by this person` : '', req,
  });
  if (approver) {
    await writeAudit({
      ownerId, actor: approver, action: 'manager_approval_given', orderId, amount,
      details: { approved_for: actor.name, reason }, req,
    });
  }
  const approvedText = approver ? `, approved by ${approver.name}` : ' (no approval needed for this outlet)';
  if (settings.order_voided) await raiseAlert({
    ownerId, type: 'order_voided', severity: amount >= 1000 ? 'high' : 'medium', staff: actor, orderId, amount,
    details: `Bill #${order.order_number ?? orderId} voided by ${actor.name}${approvedText}. Reason: ${reason}${note ? ' (' + note + ')' : ''}`,
  });
  if (settings.multiple_voids && voidsToday >= settings.multiple_voids_threshold) {
    await raiseAlert({
      ownerId, type: 'multiple_voids', severity: 'high', staff: actor, amount: null,
      details: `${actor.name} has voided ${voidsToday} bills today.`,
    });
  }

  return NextResponse.json({ ok: true, voids_today: voidsToday, flagged });
}
