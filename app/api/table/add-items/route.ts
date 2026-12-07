import { NextRequest, NextResponse } from 'next/server';
import { tableTokenMatches } from '@/lib/tableToken';
import { outletOpenForOrders, CLOSED_FOR_ORDERS_MESSAGE } from '@/lib/outletAccess';
import { limitRequest } from '@/lib/rateLimit';
import { db, doc, runTransaction, setDoc } from '@/lib/serverFirestore';
import { normalizeTableNumber } from '@/lib/tableSession';
import { isStockTracked, sellBlockReason } from '@/lib/stockRules';

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'table', 60, 60_000);
  if (limited) return limited;
  try {
    const body = await req.json();
    const { restaurantId, sessionToken, items } = body;
    const tableNumber = normalizeTableNumber(body.tableNumber);
    // The note on the whole round: text only, kept short.
    const notes = typeof body.notes === 'string' ? body.notes.slice(0, 300) : '';

    if (tableNumber === null || typeof restaurantId !== 'string' || !restaurantId || typeof sessionToken !== 'string' || !sessionToken || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'tableNumber, restaurantId, sessionToken, and items are required' }, { status: 400 });
    }
    if (!(await outletOpenForOrders(restaurantId))) {
      return NextResponse.json({ error: CLOSED_FOR_ORDERS_MESSAGE }, { status: 403 });
    }
    if (items.length > 50 || items.some((i: any) => !i || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 50 || typeof i.item_id !== 'string')) {
      return NextResponse.json({ error: 'Check the quantities on your order.' }, { status: 400 });
    }

    const docId = `${restaurantId}_${tableNumber}`;
    const docRef = doc(db, 'table_sessions', docId);

    // The session read, the round-number/subtotal computed from it, and the write back used to
    // be three separate steps with no transaction around them. Two guests at the same table
    // tapping "place order" within the same moment could both read the same `orders: []`, both
    // compute "round 1", and the second updateDoc would silently overwrite the first — one round
    // of food vanishes from the bill even though its kitchen ticket was already created and the
    // kitchen prepares it for free. A Firestore transaction makes the read-compute-write atomic:
    // Firestore itself retries one of the two calls against the now-current data instead of
    // letting either clobber the other.
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        throw Object.assign(new Error('Session not found'), { httpStatus: 404 });
      }
      const data = snap.data() as any;
      if (!tableTokenMatches(data, sessionToken)) {
        throw Object.assign(new Error('Invalid session token'), { httpStatus: 403 });
      }
      // Once the bill is requested the table's order is closed: the POS bill has been made from it. Adding food now
      // would reopen the table, leave the new items off that bill and, on a second request, bill everything twice.
      if (data.status !== 'active') {
        throw Object.assign(new Error('The bill has been requested, so no more items can be added. Please ask the staff.'), { httpStatus: 409 });
      }
      if ((data.orders?.length || 0) >= 100) {
        throw Object.assign(new Error('This table has reached the limit of rounds. Please ask the staff.'), { httpStatus: 409 });
      }

      // Prices and names come from the outlet's own menu. What the guest's browser sends
      // about money is ignored. Reads inside a transaction must all happen before any writes.
      const priced: { item_id: string; item_name: string; variant: 'full' | 'half'; price: number; qty: number; station: 'kitchen' | 'bar'; notes: string }[] = [];
      // Stock taken by this round, per item (one item can be on two lines), for the items the owner tracks.
      const taking = new Map<string, { qty: number; stock: number }>();
      for (const item of items) {
        const menuSnap = await tx.get(doc(db, 'menu_items', item.item_id));
        const menu = menuSnap.exists() ? (menuSnap.data() as any) : null;
        if (!menu || menu.owner_id !== restaurantId || menu.is_available === false) {
          throw Object.assign(new Error('Some items are no longer available. Please review your order.'), { httpStatus: 409 });
        }
        const wanted = (taking.get(item.item_id)?.qty || 0) + item.qty;
        const why = sellBlockReason({ id: item.item_id, name: String(menu.name), is_available: menu.is_available, track_stock: menu.track_stock, stock: menu.stock }, 0, wanted);
        if (why) throw Object.assign(new Error(`${why} Please review your order.`), { httpStatus: 409 });
        if (isStockTracked({ id: item.item_id, track_stock: menu.track_stock })) taking.set(item.item_id, { qty: wanted, stock: Number(menu.stock) || 0 });
        const variant: 'full' | 'half' = item.variant === 'half' && menu.half_price ? 'half' : 'full';
        const unitPrice = Number(variant === 'half' ? menu.half_price : menu.price);
        if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
          throw Object.assign(new Error('Some items are no longer available. Please review your order.'), { httpStatus: 409 });
        }
        priced.push({
          item_id: item.item_id,
          item_name: `${menu.name} (${variant === 'half' ? '1 Person' : '2 Persons'})`,
          variant,
          price: unitPrice,
          qty: item.qty,
          station: menu.station === 'bar' ? 'bar' : 'kitchen',
          notes: typeof item.notes === 'string' ? item.notes.slice(0, 200) : '',
        });
      }

      const roundTotal = priced.reduce((sum, item) => sum + item.price * item.qty, 0);
      const newRound = {
        round: (data.orders?.length || 0) + 1,
        placed_at: new Date().toISOString(),
        items: priced.map((item) => ({
          item_id: item.item_id,
          item_name: item.item_name,
          variant: item.variant,
          price: item.price,
          qty: item.qty,
          subtotal: item.price * item.qty,
          notes: item.notes,
        })),
        round_total: roundTotal,
        notes,
      };

      const newSubtotal = (data.subtotal || 0) + roundTotal;
      const newGrandTotal = Math.max(0, newSubtotal - (data.discount || 0));

      // The items the owner tracks lose what this round takes (checked above, in this same transaction).
      for (const [itemId, t] of taking) tx.update(doc(db, 'menu_items', itemId), { stock: Math.max(0, t.stock - t.qty) });

      tx.update(docRef, {
        orders: [...(data.orders || []), newRound],
        subtotal: newSubtotal,
        grand_total: newGrandTotal,
        last_activity: new Date().toISOString(),
      });

      return { newRound, newSubtotal, priced };
    });

    const ticketId = `kt-${docId}-${result.newRound.round}-${Date.now()}`;
    await setDoc(doc(db, 'kitchen_tickets', ticketId), {
      owner_id: restaurantId,
      order_id: docId,
      order_number: `Table ${tableNumber} · Round ${result.newRound.round}`,
      table_number: Number(tableNumber) || null,
      order_type: 'dine-in',
      items: result.priced.map((i) => ({ name: i.item_name, qty: i.qty, variant: i.variant, station: i.station })),
      notes: notes || '',
      status: 'new',
      source: 'qr_order',
      created_at: new Date().toISOString(),
    }).catch((err) => console.warn('Kitchen ticket notice:', err));

    return NextResponse.json({
      success: true,
      newTotal: result.newSubtotal,
      roundNumber: result.newRound.round,
    });
  } catch (caught: unknown) {
    const err = caught as { message?: string; httpStatus?: number; code?: number } | null;
    console.error('Add items error:', err);
    if (err?.httpStatus) return NextResponse.json({ error: err.message }, { status: err.httpStatus });
    return NextResponse.json({ error: 'Something went wrong. Please try again, or ask the staff.' }, { status: 500 });
  }
}
