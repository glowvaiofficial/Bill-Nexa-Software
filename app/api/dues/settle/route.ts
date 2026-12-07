import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import { toPaise } from '@/lib/bill';
import { writeAudit } from '@/lib/theft/audit';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Records money received from a customer who owes (khata). Before, the screen only lowered the customer's balance: no record of
// who paid, how, or when, and cash received never reached the cash drawer, so the drawer and the credit book disagreed.
// Now one transaction lowers the balance, writes a payment record, and puts cash into the drawer.
const METHODS = ['cash', 'upi', 'card'] as const;

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'dues_settle', 60, 10 * 60_000);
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
  // The people who work the till and the credit book. Not the waiter or the kitchen.
  if (!['owner', 'manager', 'cashier'].includes(actor.role)) {
    return NextResponse.json({ error: 'Your role cannot record customer payments.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const customerId = typeof body.customer_id === 'string' ? body.customer_id : '';
  const method = String(body.method || 'cash');
  const amountPaise = toPaise(body.amount);
  if (!customerId) return NextResponse.json({ error: 'Choose the customer.' }, { status: 400 });
  if (!(METHODS as readonly string[]).includes(method)) return NextResponse.json({ error: 'Choose how it was paid.' }, { status: 400 });
  if (!(amountPaise > 0) || amountPaise > 100_000_000) return NextResponse.json({ error: 'Enter the amount received.' }, { status: 400 });

  const db = adminDb();
  const customerRef = db.collection('customers').doc(customerId);
  const payId = `dp-${Date.now()}-${randomBytes(3).toString('hex')}`;
  const nowIso = new Date().toISOString();

  type Outcome = { error: string; status: number } | { ok: true; applied: number; remaining: number };
  const outcome: Outcome = await db.runTransaction(async (tx): Promise<Outcome> => {
    const snap = await tx.get(customerRef);
    const c = snap.data();
    if (!snap.exists || !c || c.owner_id !== ownerId) return { error: 'That customer was not found.', status: 404 };
    const duePaise = Math.max(0, toPaise(c.total_due));
    if (duePaise <= 0) return { error: 'This customer owes nothing.', status: 409 };
    if (amountPaise > duePaise) return { error: `This customer owes only ₹${(duePaise / 100).toFixed(2)}.`, status: 409 };

    const remaining = duePaise - amountPaise;
    tx.update(customerRef, { total_due: remaining / 100 });
    tx.set(db.collection('due_payments').doc(payId), {
      owner_id: ownerId,
      customer_id: customerId,
      customer_name: String(c.name || ''),
      customer_phone: String(c.phone || ''),
      amount: amountPaise / 100,
      method,
      due_before: duePaise / 100,
      due_after: remaining / 100,
      received_by: actor.name,
      received_by_id: actor.id,
      date: nowIso,
    });
    // Cash received goes into the drawer, so the drawer, the Z-report and the credit book agree.
    if (method === 'cash') {
      tx.set(db.collection('cash_drawer').doc(`cd-${payId}`), {
        owner_id: ownerId, type: 'in', amount: amountPaise / 100, note: `Khata payment from ${String(c.name || 'customer')}`,
        date: nowIso, source: 'auto', category: 'Khata Payment', order_id: null,
      });
    }
    return { ok: true, applied: amountPaise / 100, remaining: remaining / 100 };
  });

  if ('error' in outcome) return NextResponse.json({ error: outcome.error }, { status: outcome.status });

  try {
    await writeAudit({
      ownerId, actor, action: 'cash_entry_recorded', amount: outcome.applied,
      details: { kind: 'khata_payment', payment_id: payId, customer_id: customerId, method, due_after: outcome.remaining },
      req,
    });
  } catch (err) {
    console.warn('Khata payment record notice:', err);
  }
  return NextResponse.json({ ok: true, id: payId, applied: outcome.applied, remaining: outcome.remaining });
}
