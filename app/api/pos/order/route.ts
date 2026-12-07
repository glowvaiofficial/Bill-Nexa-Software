import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import { roleCan } from '@/lib/staffPermissions';
import { writeAudit, raiseAlert, alertSettingsFor } from '@/lib/theft/audit';
import { checkPrices, checkTotals, readLines, type CatalogEntry } from '@/lib/billCheck';
import { isReceiptId } from '@/lib/receiptDoc';
import { accessFor } from '@/lib/billingAccess';
import { evaluateCoupon } from '@/lib/coupons';
import type { Coupon } from '@/types';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Saves a bill from the POS. The server checks the staff role, the discount limit and the manager's approval, and
// writes the discount to the audit trail in the same request, so a discount cannot be saved without its record.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'pos_order', 120, 10 * 60_000);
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
  if (actor.role === 'kitchen') return NextResponse.json({ error: 'Your role cannot place bills.' }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const order = body?.order && typeof body.order === 'object' ? body.order : null;
  const id = typeof order?.id === 'string' ? order.id : '';
  if (!order || !/^[A-Za-z0-9_-]{4,80}$/.test(id)) return NextResponse.json({ error: 'Check the bill and try again.' }, { status: 400 });
  const total = Number(order.total);
  const discount = Number(order.discount) || 0;
  if (!Number.isFinite(total) || total < 0 || total > 10_000_000) return NextResponse.json({ error: 'Check the bill total.' }, { status: 400 });
  if (!Number.isFinite(discount) || discount < 0 || discount > total + 1_000_000) return NextResponse.json({ error: 'Check the discount.' }, { status: 400 });
  const lines = readLines(order.items);
  if (!lines.ok) return NextResponse.json({ error: lines.error }, { status: 400 });

  const db = adminDb();
  const ownerSnap = await db.collection('users').doc(ownerId).get();
  const owner = ownerSnap.data() || {};
  const permissions = owner.role_permissions;

  // The plan is enforced here, not only on the screen. An outlet whose trial or paid period has ended cannot save new bills
  // until the owner pays (the same rule the app uses to show its "plan ended" pop-up, so the two always agree). Taking this
  // away from the browser means removing the pop-up in developer tools no longer keeps billing free. A super admin is exempt.
  if (owner.is_super_admin !== true && accessFor(owner, new Date()).state === 'locked') {
    return NextResponse.json({ error: 'Your plan has ended, so new bills cannot be saved. The owner can renew from the Billing page.', billing_locked: true }, { status: 403 });
  }

  // The server never takes the browser's total on trust: it adds the items up itself with the outlet's own GST rate
  // (GST on the price after discount) and refuses a bill whose total, discount, charges or tip do not match. This is
  // what keeps a changed request from lowering a bill or slipping a discount past the limit and the manager's approval.
  const checked = checkTotals(lines.value, order, Number(owner.gst_default_rate) || 0);
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 409 });
  const bill = checked.value;

  // Staff must bill at the menu's current prices. (The owner's own session sets its own prices.)
  if (actor.role !== 'owner') {
    const ids = [...new Set(lines.value.map((l) => l.menu_item_id).filter((x) => !x.startsWith('temp-')))];
    const refs = ids.map((x) => (x.startsWith('prod-') ? db.collection('products').doc(x.slice(5)) : db.collection('menu_items').doc(x)));
    const catalog = new Map<string, CatalogEntry>();
    if (refs.length) {
      const snaps = await db.getAll(...refs);
      snaps.forEach((snap, i) => {
        const d = snap.data();
        if (d && d.owner_id === ownerId) catalog.set(ids[i], { price: Number(d.price), half_price: d.half_price == null ? null : Number(d.half_price) });
      });
    }
    const priceError = checkPrices(lines.value, catalog);
    if (priceError) return NextResponse.json({ error: priceError }, { status: 409 });
  }
  let approver: { id: string; name: string; role: string } | null = null;

  if (actor.role !== 'owner') {
    if (!roleCan(permissions, actor.role, 'place_orders')) {
      return NextResponse.json({ error: 'Your role cannot place bills.' }, { status: 403 });
    }
    if (discount > 0) {
      if (!roleCan(permissions, actor.role, 'apply_discounts')) {
        return NextResponse.json({ error: 'Your role cannot give discounts.' }, { status: 403 });
      }
      const limit = owner.discount_limit;
      if (typeof limit === 'number' && discount > limit) {
        const approvalId = typeof order.discount_approval_id === 'string' ? order.discount_approval_id : '';
        const a = approvalId ? (await db.collection('discount_approvals').doc(approvalId).get()).data() : null;
        const ok = !!a && a.owner_id === ownerId && a.target === `orders/${id}` && Number(a.amount) === discount && Number(a.expires_ms) > Date.now();
        if (!ok) return NextResponse.json({ error: 'A manager must approve this discount first.' }, { status: 403 });
        approver = { id: String(a.approved_by_id || ''), name: String(a.approved_by_name || ''), role: String(a.approved_by_role || 'manager') };
      }
    }
  }

  // ---- Customer, credit limit, coupon and loyalty. These used to be written by the browser after the bill was saved (a coupon's
  // use count, the loyalty balance), which let a redemption take points below zero, a coupon go past its limit, and a cashier
  // run a customer far past their credit limit. They are now checked and written here, in the same transaction as the bill.
  const phoneRaw = String(order.customer_phone || '');
  const phoneDigits = phoneRaw.replace(/\D/g, '').slice(-10);
  const validPhone = /^[6-9]\d{9}$/.test(phoneDigits);
  const isCredit = order.payment_method === 'due';
  const redeemed = Number(order.points_redeemed) || 0;
  if (!Number.isInteger(redeemed) || redeemed < 0 || redeemed > 1_000_000) return NextResponse.json({ error: 'Check the loyalty points.' }, { status: 400 });
  if (redeemed > 0 && !validPhone) return NextResponse.json({ error: 'Loyalty points need the customer\'s mobile number.' }, { status: 409 });
  const pointValue = typeof owner.loyalty_value_per_point === 'number' ? owner.loyalty_value_per_point : 1;
  // Points are worth money off the bill, so the discount must cover the points used.
  if (redeemed * pointValue > bill.discount + 0.01) return NextResponse.json({ error: 'The points used are worth more than the discount on this bill.' }, { status: 409 });

  // Credit limit: a cashier cannot take a customer past the limit the outlet set for them. An owner or manager can.
  if (isCredit && !['owner', 'manager'].includes(actor.role)) {
    for (const value of [...new Set([phoneDigits, phoneRaw].filter(Boolean))]) {
      const found = await db.collection('customers').where('owner_id', '==', ownerId).where('phone', '==', value).limit(1).get();
      if (found.empty) continue;
      const c = found.docs[0].data();
      const limit = Number(c.credit_limit) || 0;
      if (limit > 0 && (Number(c.total_due) || 0) + bill.total > limit + 0.005) {
        return NextResponse.json({ error: `This would take ${c.name || 'the customer'} past their credit limit of ₹${limit} (they owe ₹${Number(c.total_due) || 0}). Ask a manager.` }, { status: 409 });
      }
      break;
    }
  }

  // A coupon must exist for this outlet and still be good today.
  const couponCode = typeof order.coupon_code === 'string' ? order.coupon_code.trim() : '';
  let couponRef: FirebaseFirestore.DocumentReference | null = null;
  if (couponCode) {
    const found = await db.collection('coupons').where('owner_id', '==', ownerId).where('code', '==', couponCode).limit(1).get();
    if (found.empty) return NextResponse.json({ error: 'That coupon is no longer valid.' }, { status: 409 });
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const verdict = evaluateCoupon({ id: found.docs[0].id, ...(found.docs[0].data() as Omit<Coupon, 'id'>) }, bill.subtotal, today);
    if (!verdict.ok) return NextResponse.json({ error: verdict.message }, { status: 409 });
    couponRef = found.docs[0].ref;
  }

  // The record: the server sets the outlet, the person who billed, and the time it was saved.
  const { discount_approval_id: _ignored, receipt_id: sentReceiptId, ...rest } = order;
  const record = {
    ...rest,
    id,
    owner_id: ownerId,
    billed_by: actor.id,
    billed_by_name: actor.name,
    // The public receipt id must be the random kind; anything else is dropped rather than trusted.
    ...(isReceiptId(sentReceiptId) ? { receipt_id: sentReceiptId } : {}),
    // The sums the server worked out, not the ones the browser sent.
    subtotal: bill.subtotal,
    discount: bill.discount,
    tax: bill.tax,
    cgst: bill.cgst,
    sgst: bill.sgst,
    extra_charges: bill.extraCharges,
    tips: bill.tips,
    total: bill.total,
    saved_at: new Date().toISOString(),
  };
  const orderRef = db.collection('orders').doc(id);
  const loyaltyRef = validPhone ? db.collection('loyalty').doc(`${ownerId}_${phoneDigits}`) : null;
  // A credit sale earns no points until it is paid. The server works the points out itself; the browser's figure is ignored.
  const earned = validPhone && !isCredit ? Math.floor((bill.total * (typeof owner.loyalty_earn_per_100 === 'number' ? owner.loyalty_earn_per_100 : 1)) / 100) : 0;
  const nowIso = record.saved_at;

  type Saved = { duplicate: true } | { duplicate: false } | { error: string; status: number };
  const saved: Saved = await db.runTransaction(async (tx): Promise<Saved> => {
    const existing = await tx.get(orderRef);
    if (existing.exists && existing.data()?.owner_id !== ownerId) return { error: 'Check the bill and try again.', status: 403 };
    // A saved bill is never overwritten. Sending the same bill again (for example after a dropped connection) is
    // answered as saved and changes nothing, so a paid bill cannot be rewritten by sending its id again.
    if (existing.exists) return { duplicate: true };
    const loyaltySnap = loyaltyRef ? await tx.get(loyaltyRef) : null;
    const couponSnap = couponRef ? await tx.get(couponRef) : null;

    // Read inside the transaction, so two tills cannot both spend the same points or the last use of a coupon.
    const points = Number(loyaltySnap?.data()?.points) || 0;
    if (redeemed > 0 && (!loyaltySnap?.exists || points < redeemed)) {
      return { error: loyaltySnap?.exists ? `The customer has only ${points} points.` : 'This customer has no loyalty points.', status: 409 };
    }
    if (couponSnap && couponSnap.exists) {
      const c = couponSnap.data() as Coupon;
      if (c.max_uses !== null && c.max_uses !== undefined && (Number(c.uses) || 0) >= c.max_uses) return { error: 'This coupon has been used up.', status: 409 };
      tx.update(couponSnap.ref, { uses: (Number(c.uses) || 0) + 1 });
    }

    // The points on the saved bill are the server's, never the browser's.
    const { points_earned: _clientPoints, ...recordWithoutPoints } = record as typeof record & { points_earned?: number };
    tx.set(orderRef, { ...recordWithoutPoints, ...(earned > 0 ? { points_earned: earned } : {}) });
    if (loyaltyRef) {
      const name = phoneRaw && order.customer_name && order.customer_name !== 'Walk-in Guest' ? String(order.customer_name).slice(0, 80) : '';
      if (loyaltySnap?.exists) {
        const l = loyaltySnap.data() || {};
        tx.update(loyaltyRef, {
          points: Math.max(0, points + earned - redeemed),
          visits: (Number(l.visits) || 0) + 1,
          lifetime_spend: (Number(l.lifetime_spend) || 0) + bill.total,
          updated_at: nowIso,
          ...(name && !l.name ? { name } : {}),
        });
      } else {
        tx.set(loyaltyRef, { owner_id: ownerId, phone: phoneDigits, name, points: earned, visits: 1, lifetime_spend: bill.total, updated_at: nowIso });
      }
    }
    return { duplicate: false };
  });
  if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
  if (saved.duplicate) return NextResponse.json({ ok: true, id, duplicate: true });

  // Items typed in at the till have a price the cashier chose, so they are the one way a bill can carry a price nobody set. Every one
  // sold by a staff session is written to the audit log (and flagged when large), so the owner sees them in Theft Control.
  if (actor.role !== 'owner') {
    const tillItems = lines.value.map((l, i) => ({ l, name: String(order.items?.[i]?.item_name || 'Custom item') })).filter((x) => x.l.menu_item_id.startsWith('temp-')).slice(0, 5);
    for (const { l, name } of tillItems) {
      const lineTotal = l.price * l.qty;
      try {
        await writeAudit({
          ownerId, actor, action: 'menu_item_added', orderId: id, amount: lineTotal,
          details: { kind: 'till_item', item_name: name, price: l.price, qty: l.qty, order_number: order.order_number ?? null },
          flagged: lineTotal >= 500,
          flagReason: lineTotal >= 500 ? `${name} was typed in at the till and sold for ₹${lineTotal}` : '',
          req,
        });
      } catch (err) {
        console.warn('Till item record notice:', err);
      }
    }
  }

  if (actor.role !== 'owner' && discount > 0) {
    await writeAudit({
      ownerId, actor, action: 'discount_applied', amount: discount, approver, orderId: id,
      details: { order_number: order.order_number ?? null, discount_approval_id: order.discount_approval_id ?? null },
      req,
    });
    const settings = await alertSettingsFor(ownerId);
    const subtotal = bill.subtotal;
    const percent = subtotal > 0 ? (discount / subtotal) * 100 : 0;
    if (settings.discount_alert && percent >= settings.discount_alert_percent) {
      await raiseAlert({
        ownerId, type: 'discount_alert', staff: actor, amount: discount, orderId: id,
        severity: percent >= 25 ? 'high' : 'medium',
        details: `${actor.name} applied a ${percent.toFixed(0)}% discount (₹${discount}).`,
      });
    }
  }

  return NextResponse.json({ ok: true, id });
}
