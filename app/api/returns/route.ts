import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { randomBytes } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import { roleCan } from '@/lib/staffPermissions';
import { refundFor } from '@/lib/refund';
import { toPaise } from '@/lib/bill';
import { writeAudit } from '@/lib/theft/audit';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Records a refund for items returned from a bill. The browser can no longer write a return itself (see
// firestore.rules): the server checks the role, works out the amount from what the customer actually paid, refuses to
// refund more than was sold or paid, and does every change in one transaction, with an audit record.
const METHODS = ['cash', 'upi', 'card', 'due'] as const;

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'returns', 60, 10 * 60_000);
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

  const db = adminDb();
  const ownerSnap = await db.collection('users').doc(ownerId).get();
  if (!roleCan(ownerSnap.data()?.role_permissions, actor.role, 'process_refunds')) {
    return NextResponse.json({ error: 'Your role cannot process refunds.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const orderId = typeof body.order_id === 'string' ? body.order_id : '';
  const method = String(body.refund_method || '');
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
  const picksIn: unknown = body.picks;
  if (!orderId) return NextResponse.json({ error: 'Choose the bill.' }, { status: 400 });
  if (!(METHODS as readonly string[]).includes(method)) return NextResponse.json({ error: 'Choose how the refund is paid.' }, { status: 400 });
  if (!reason) return NextResponse.json({ error: 'Enter a reason for the return.' }, { status: 400 });
  if (!Array.isArray(picksIn) || picksIn.length === 0 || picksIn.length > 100) return NextResponse.json({ error: 'Choose at least one item to return.' }, { status: 400 });
  const picks = picksIn.map((p: any) => ({ index: Number(p?.index), qty: Number(p?.qty) }));
  if (picks.some((p) => !Number.isInteger(p.index) || !Number.isInteger(p.qty) || p.qty < 1 || p.qty > 999)) {
    return NextResponse.json({ error: 'Check the quantities to return.' }, { status: 400 });
  }
  if (new Set(picks.map((p) => p.index)).size !== picks.length) return NextResponse.json({ error: 'Each item can be listed once.' }, { status: 400 });

  const orderRef = db.collection('orders').doc(orderId);
  const preview = await orderRef.get();
  if (!preview.exists || preview.data()?.owner_id !== ownerId) return NextResponse.json({ error: 'That bill was not found.' }, { status: 404 });
  const first = preview.data() as any;

  // A refund goes back the way the bill was paid. Only the owner's own session may choose another way.
  const paidWith: string[] = Array.isArray(first.payments) && first.payments.length
    ? first.payments.map((p: any) => String(p.method))
    : [String(first.payment_method)];
  if (actor.role !== 'owner' && !paidWith.includes(method)) {
    return NextResponse.json({ error: `This bill was paid by ${paidWith.join(' / ')}. Refund it the same way, or ask the owner.` }, { status: 409 });
  }

  // The customer's credit balance, for a refund taken off what they owe (found before the transaction).
  let customerRef: FirebaseFirestore.DocumentReference | null = null;
  if (method === 'due') {
    if (first.payment_method !== 'due' && first.is_credit !== true) {
      return NextResponse.json({ error: 'Only a credit bill can be refunded against what the customer owes.' }, { status: 409 });
    }
    const raw = String(first.customer_phone || '');
    const digits = raw.replace(/\D/g, '').slice(-10);
    for (const value of [...new Set([digits, raw].filter(Boolean))]) {
      const found = await db.collection('customers').where('owner_id', '==', ownerId).where('phone', '==', value).limit(1).get();
      if (!found.empty) { customerRef = found.docs[0].ref; break; }
    }
    if (!customerRef) return NextResponse.json({ error: 'The credit customer for this bill was not found.' }, { status: 409 });
  }

  const retId = `ret-${Date.now()}-${randomBytes(3).toString('hex')}`;
  const nowIso = new Date().toISOString();

  type Outcome = { error: string; status: number } | { ok: true; total: number };
  const outcome: Outcome = await db.runTransaction(async (tx): Promise<Outcome> => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) return { error: 'That bill was not found.', status: 404 };
    const order = orderSnap.data() as any;
    const items: { menu_item_id: string; item_name: string; price: number; qty: number }[] = Array.isArray(order.items) ? order.items : [];
    const prior = await tx.get(db.collection('returns').where('owner_id', '==', ownerId).where('order_id', '==', orderId));
    const customerSnap = customerRef ? await tx.get(customerRef) : null;

    // What has already come back, per line (older returns have the item name only).
    const returned = items.map(() => 0);
    let alreadyRefunded = 0;
    prior.forEach((d) => {
      const r = d.data() as any;
      alreadyRefunded += Number(r.total) || 0;
      for (const l of Array.isArray(r.lines) ? r.lines : []) {
        const idx = Number.isInteger(l.item_index) ? l.item_index : items.findIndex((it, k) => it.item_name === l.name && returned[k] < it.qty);
        if (idx >= 0 && idx < returned.length) returned[idx] += Number(l.qty) || 0;
      }
    });
    for (const p of picks) {
      const it = items[p.index];
      if (!it) return { error: 'An item is not on this bill.', status: 400 };
      if (p.qty > it.qty - returned[p.index]) return { error: `Only ${Math.max(0, it.qty - returned[p.index])} of ${it.item_name} can still be returned.`, status: 409 };
    }

    const refund = refundFor({ items, discount: order.discount, tax: order.tax }, picks);
    if (refund.total <= 0) return { error: 'There is nothing to refund for those items.', status: 409 };
    if (toPaise(alreadyRefunded) + toPaise(refund.total) > toPaise(refund.maxRefundable)) {
      return { error: 'That would refund more than this bill was paid.', status: 409 };
    }

    const productRefs = picks.filter((p) => items[p.index].menu_item_id.startsWith('prod-')).map((p) => ({ p, ref: db.collection('products').doc(items[p.index].menu_item_id.slice(5)) }));
    const productSnaps = productRefs.length ? await tx.getAll(...productRefs.map((x) => x.ref)) : [];

    tx.set(db.collection('returns').doc(retId), {
      owner_id: ownerId,
      order_id: orderId,
      order_number: order.order_number ?? null,
      lines: refund.lines.map((l) => ({
        name: items[l.index].item_name,
        item_index: l.index,
        qty: l.qty,
        amount: l.amount,
        product_id: items[l.index].menu_item_id.startsWith('prod-') ? items[l.index].menu_item_id.slice(5) : null,
      })),
      total: refund.total,
      refund_method: method,
      reason,
      created_at: nowIso,
      taken_by: actor.name,
      taken_by_id: actor.id,
    });

    // Retail items go back on the shelf, as their own batch (their original expiry is unknown here).
    productSnaps.forEach((snap, i) => {
      if (!snap.exists || snap.data()?.owner_id !== ownerId) return;
      const { p } = productRefs[i];
      tx.update(snap.ref, { stock: FieldValue.increment(p.qty) });
      tx.set(db.collection('batches').doc(`bat-${retId}-${i}`), {
        owner_id: ownerId, product_id: snap.id, product_name: items[p.index].item_name, lot_no: `RETURN-${order.order_number ?? orderId}`,
        qty_remaining: p.qty, expiry_date: '', unit_cost: 0, received_at: nowIso,
      });
    });
    // Cash handed back comes out of the drawer.
    if (method === 'cash') {
      tx.set(db.collection('cash_drawer').doc(`cd-${retId}`), {
        owner_id: ownerId, type: 'out', amount: refund.total, note: `Refund for ${order.order_number ?? orderId}`,
        date: nowIso, source: 'auto', category: 'Refund', order_id: orderId,
      });
    }
    // Refunded against what the customer owes: their balance goes down (never below zero).
    if (method === 'due' && customerSnap?.exists) {
      tx.update(customerSnap.ref, { total_due: Math.max(0, (Number(customerSnap.data()?.total_due) || 0) - refund.total) });
    }
    return { ok: true, total: refund.total };
  });

  if ('error' in outcome) return NextResponse.json({ error: outcome.error }, { status: outcome.status });

  try {
    await writeAudit({
      ownerId, actor, action: 'refund_processed', orderId, amount: outcome.total,
      details: { return_id: retId, order_number: first.order_number ?? null, refund_method: method, reason },
      req,
    });
  } catch (err) {
    console.warn('Refund record notice:', err);
  }
  return NextResponse.json({ ok: true, id: retId, total: outcome.total });
}
