import { NextRequest, NextResponse } from 'next/server';
import { outletOpenForOrders, CLOSED_FOR_ORDERS_MESSAGE } from '@/lib/outletAccess';
import { randomBytes } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { FieldValue } from 'firebase-admin/firestore';
import { isStockTracked, sellBlockReason } from '@/lib/stockRules';

export const runtime = 'nodejs';

// Public online ordering. Prices and totals are worked out here from the outlet's own
// menu, so nothing the browser sends about money is trusted.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const outletId = typeof body.outletId === 'string' ? body.outletId.trim() : '';
    const type = body.type === 'delivery' ? 'delivery' : body.type === 'takeaway' ? 'takeaway' : '';
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 300) : '';
    const lines: { menu_item_id: string; qty: number }[] = Array.isArray(body.items) ? body.items.slice(0, 50) : [];

    if (!outletId || !type || !name || !/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json({ error: 'Check your name, phone and order type.' }, { status: 400 });
    }
    if (type === 'delivery' && !address) {
      return NextResponse.json({ error: 'Enter the delivery address.' }, { status: 400 });
    }
    if (lines.length === 0 || lines.some((l) => !l || typeof l.menu_item_id !== 'string' || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 50)) {
      return NextResponse.json({ error: 'Add something to your order first.' }, { status: 400 });
    }

    // Scoped per-outlet, not just per-IP: an unscoped limit is shared across every restaurant a
    // given IP orders from, so a shared/NAT IP (common in India — an apartment block, an office)
    // could get a customer locked out of one restaurant purely because someone else on the same
    // IP recently ordered from a different one, while an attacker spreading requests across a
    // few IPs would otherwise still only need to clear one shared bucket to spam a single outlet.
    const limited = await limitRequest(req, 'online_order', 10, 10 * 60_000, outletId);
    if (limited) return limited;
    if (!(await outletOpenForOrders(outletId))) {
      return NextResponse.json({ error: CLOSED_FOR_ORDERS_MESSAGE }, { status: 403 });
    }

    const db = adminDb();
    const outlet = await db.collection('public_outlets').doc(outletId).get();
    if (!outlet.exists) {
      return NextResponse.json({ error: 'This restaurant is not taking online orders.' }, { status: 404 });
    }
    const settings = outlet.data() || {};
    if (settings.accepting_online === false) {
      return NextResponse.json({ error: 'Online ordering is paused right now. Please call the restaurant.' }, { status: 403 });
    }
    if (type === 'delivery' && settings.delivery_enabled === false) {
      return NextResponse.json({ error: 'Delivery is not available. Please choose pick up.' }, { status: 400 });
    }

    const menuSnap = await db.collection('menu_items').where('owner_id', '==', outletId).get();
    const menu = new Map(menuSnap.docs.map((d) => [d.id, { id: d.id, ...d.data() } as any]));

    const priced: { item: any; qty: number }[] = [];
    for (const line of lines) {
      const item = menu.get(line.menu_item_id);
      // A menu item with a missing/non-numeric price (malformed data, incomplete manual edit)
      // used to turn `total` into NaN below — every comparison against NaN is false, so the
      // minimum-order check silently never triggered and the order was committed with a
      // corrupted total instead of being rejected here with a clear reason.
      if (!item || item.is_available === false || !(Number(item.price) > 0)) {
        return NextResponse.json({ error: 'Some items are no longer available. Please review your order.' }, { status: 409 });
      }
      priced.push({ item, qty: line.qty });
    }
    // Items the owner tracks must have enough left. Counted per item, since one item can be on two lines.
    const qtyByItem = new Map<string, number>();
    for (const l of priced) qtyByItem.set(l.item.id, (qtyByItem.get(l.item.id) || 0) + l.qty);
    for (const [itemId, qty] of qtyByItem) {
      const item = menu.get(itemId);
      const why = sellBlockReason({ id: itemId, name: String(item.name), is_available: item.is_available, track_stock: item.track_stock, stock: item.stock }, 0, qty);
      if (why) return NextResponse.json({ error: `${why} Please review your order.` }, { status: 409 });
    }
    const total = priced.reduce((s, l) => s + Number(l.item.price) * l.qty, 0);
    const minOrder = Number(settings.min_order) || 0;
    if (total < minOrder) {
      return NextResponse.json({ error: `The minimum online order is ₹${minOrder}.` }, { status: 400 });
    }

    const id = `onl-${Date.now()}-${randomBytes(3).toString('hex')}`;
    const number = `#ON-${id.slice(-5).toUpperCase()}`;
    const now = new Date().toISOString();
    // The stock check and the order are one transaction, so two customers cannot both take the last portion.
    const trackedIds = [...qtyByItem.keys()].filter((itemId) => isStockTracked({ id: itemId, track_stock: menu.get(itemId).track_stock }));
    await db.runTransaction(async (batch) => {
    const fresh = trackedIds.length ? await batch.getAll(...trackedIds.map((itemId) => db.collection('menu_items').doc(itemId))) : [];
    for (const snap of fresh) {
      const d = snap.data() || {};
      const why = sellBlockReason({ id: snap.id, name: String(d.name), is_available: d.is_available, track_stock: d.track_stock, stock: d.stock }, 0, qtyByItem.get(snap.id) || 0);
      if (why) throw Object.assign(new Error(`${why} Please review your order.`), { httpStatus: 409 });
    }

    batch.set(db.collection('orders').doc(id), {
      id,
      owner_id: outletId,
      order_number: number,
      type,
      status: 'pending',
      source: 'online',
      payment_method: 'cash',
      total,
      tax: 0,
      discount: 0,
      items: priced.map(({ item, qty }) => ({
        id: `oi-${id}-${item.id}`,
        menu_item_id: item.id,
        item_name: item.name,
        qty,
        price: Number(item.price),
        variant: 'full',
      })),
      customer_name: name,
      customer_phone: phone,
      customer_address: type === 'delivery' ? address : '',
      created_at: now,
    });

    batch.set(db.collection('kitchen_tickets').doc(`kt-${id}`), {
      owner_id: outletId,
      order_id: id,
      order_number: number,
      table_number: null,
      order_type: type === 'delivery' ? 'delivery' : 'takeaway',
      items: priced.map(({ item, qty }) => ({ name: item.name, qty, variant: 'full', station: item.station === 'bar' ? 'bar' : 'kitchen' })),
      notes: `Online ${type} · ${name} ${phone}`,
      status: 'new',
      source: 'online',
      created_at: now,
    });

    for (const itemId of trackedIds) batch.update(db.collection('menu_items').doc(itemId), { stock: FieldValue.increment(-(qtyByItem.get(itemId) || 0)) });
    });
    return NextResponse.json({ success: true, orderNumber: number, total });
  } catch (caught: unknown) {
    const err = caught as { message?: string; httpStatus?: number; code?: number } | null;
    console.error('Online order error:', err);
    if (err?.httpStatus) return NextResponse.json({ error: err.message }, { status: err.httpStatus });
    const msg = String(err?.message || '');
    if (msg.includes('FIREBASE_SERVICE_ACCOUNT_JSON')) {
      return NextResponse.json({ error: 'Online ordering is not configured yet.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'We could not place your order. Please try again or call the restaurant.' }, { status: 500 });
  }
}
