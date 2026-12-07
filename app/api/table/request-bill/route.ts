import { NextRequest, NextResponse } from 'next/server';
import { tableTokenMatches } from '@/lib/tableToken';
import { limitRequest } from '@/lib/rateLimit';
import { db, doc, getDoc, runTransaction } from '@/lib/serverFirestore';
import { normalizeTableNumber } from '@/lib/tableSession';

// A table discount above the outlet's limit goes on the bill only with a manager's approval for this table and amount.
// A discount the owner set personally (discount_set_by 'owner') is never blocked. Returns the reason, or null if it may go on.
async function discountBlockReason(restaurantId: string, docId: string, d: any): Promise<string | null> {
  const discount = Number(d.discount) || 0;
  if (discount <= 0 || d.discount_set_by === 'owner') return null;
  const user = await getDoc(doc(db, 'users', restaurantId));
  const limit = user.exists() ? user.data().discount_limit : null;
  if (typeof limit !== 'number' || discount <= limit) return null;
  const approvalId = typeof d.discount_approval_id === 'string' ? d.discount_approval_id : '';
  if (approvalId) {
    const a = await getDoc(doc(db, 'discount_approvals', approvalId));
    const x = a.exists() ? a.data() : null;
    if (x && x.owner_id === restaurantId && x.target === `table_sessions/${docId}` && x.amount === discount && Number(x.expires_ms) > Date.now()) return null;
  }
  return 'This table has a discount above the limit that no manager has approved. Ask staff to apply it again.';
}

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'table', 60, 60_000);
  if (limited) return limited;
  try {
    const body = await req.json();
    const { restaurantId, sessionToken } = body;
    const tableNumber = normalizeTableNumber(body.tableNumber);

    if (tableNumber === null || typeof restaurantId !== 'string' || !restaurantId || typeof sessionToken !== 'string' || !sessionToken) {
      return NextResponse.json({ error: 'tableNumber, restaurantId, and sessionToken are required' }, { status: 400 });
    }

    const docId = `${restaurantId}_${tableNumber}`;
    const docRef = doc(db, 'table_sessions', docId);

    const pre = await getDoc(docRef);
    if (pre.exists() && tableTokenMatches(pre.data(), sessionToken)) {
      const blocked = await discountBlockReason(restaurantId, docId, pre.data());
      if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
    }

    // The status change and the POS bill are ONE transaction. Before they were two steps: if the second failed, the
    // table was left "bill requested" with no bill, and a retry was refused, so that food was never billed. A double
    // tap or a retry now sees the finished transaction and is refused cleanly instead of making a second bill.
    // The bill's id comes from the table and the moment this sitting began, so one sitting can only ever have one bill
    // and a later sitting at the same table can never overwrite it.
    const total = await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        throw Object.assign(new Error('Session not found'), { httpStatus: 404 });
      }
      const d = snap.data() as any;
      if (!tableTokenMatches(d, sessionToken)) {
        throw Object.assign(new Error('Invalid session token'), { httpStatus: 403 });
      }
      if (d.status === 'payment_pending') {
        throw Object.assign(new Error('Bill already requested'), { httpStatus: 409 });
      }
      if (d.status !== 'active' || !Array.isArray(d.orders) || d.orders.length === 0) {
        throw Object.assign(new Error('There is nothing to bill yet. Please order something first.'), { httpStatus: 409 });
      }

      const startedMs = Date.parse(String(d.started_at)) || 0;
      const orderId = `qr-ord-${docId}-${startedMs}`;
      const allItems = d.orders.flatMap((round: any, r: number) =>
        (round.items || []).map((i: any, n: number) => ({
          id: `item-${orderId}-${r}-${n}`,
          menu_item_id: i.item_id || '',
          item_name: i.item_name,
          qty: i.qty,
          price: i.price,
          variant: i.variant || 'full',
        })),
      );
      const billTotal = d.grand_total || d.subtotal || 0;
      const nowIso = new Date().toISOString();

      tx.update(docRef, { status: 'payment_pending', last_activity: nowIso });
      // Shows on ongoing orders and the kitchen screen like any other bill.
      tx.set(doc(db, 'orders', orderId), {
        id: orderId,
        owner_id: restaurantId,
        source: 'qr_order',
        order_number: `#QR-${tableNumber}-${startedMs.toString().slice(-4)}`,
        type: 'dine-in',
        table_id: `tbl-${tableNumber}`,
        table_number: tableNumber,
        status: 'pending',
        payment_method: 'upi',
        total: billTotal,
        subtotal: d.subtotal || 0,
        tax: 0,
        discount: d.discount || 0,
        items: allItems,
        customer_name: `Table #${tableNumber} Guest`,
        customer_phone: '',
        created_at: nowIso,
        session_id: docId,
      });
      return billTotal;
    });

    return NextResponse.json({ success: true, total });
  } catch (caught: unknown) {
    const err = caught as { message?: string; httpStatus?: number; code?: number } | null;
    console.error('Request bill error:', err);
    if (err?.httpStatus) return NextResponse.json({ error: err.message }, { status: err.httpStatus });
    return NextResponse.json({ error: 'Something went wrong. Please ask the staff for the bill.' }, { status: 500 });
  }
}
