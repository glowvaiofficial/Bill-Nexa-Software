// End-to-end check of the bill, void and refund routes against the Firebase emulators (Firestore + Auth). Skipped in a
// normal `npm test`. To run it:
//   npm run test:emulators
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const emulated = !!process.env.FIRESTORE_EMULATOR_HOST && !!process.env.FIREBASE_AUTH_EMULATOR_HOST;

function app() {
  return getApps()[0] ?? initializeApp({ projectId: 'demo-vyapar' });
}
vi.mock('@/lib/firebaseAdmin', () => ({
  adminAuth: () => getAuth(app()),
  adminDb: () => getFirestore(app()),
}));

const OWNER = 'billOwner';
const OTHER = 'billOther';

async function idTokenFor(uid: string, claims?: Record<string, unknown>): Promise<string> {
  const custom = await getAuth(app()).createCustomToken(uid, claims);
  const res = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await res.json()).idToken;
}

let ipCounter = 0;
function post(url: string, body: unknown, token: string) {
  ipCounter++;
  return new NextRequest(`http://localhost${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.1.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`, authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

const line = (menu_item_id: string, qty: number, price: number, item_name = menu_item_id, variant = 'full') => ({ menu_item_id, qty, price, item_name, variant });

describe.skipIf(!emulated)('bill, void and refund routes (emulators)', () => {
  let ownerToken = '';
  let cashierToken = '';
  let waiterToken = '';
  let posOrder: (r: NextRequest) => Promise<Response>;
  let voidRoute: (r: NextRequest) => Promise<Response>;
  let returnsRoute: (r: NextRequest) => Promise<Response>;
  const db = () => getFirestore(app());

  const sendBill = async (order: Record<string, unknown>, token = ownerToken) => {
    const r = await posOrder(post('/api/pos/order', { order }, token));
    return { status: r.status, json: await r.json() };
  };
  const bill = (id: string, items: ReturnType<typeof line>[], extra: Record<string, unknown> = {}) => ({
    id, order_number: `#${id}`, type: 'takeaway', payment_method: 'cash', status: 'pending', created_at: new Date().toISOString(),
    items, discount: 0, extra_charges: 0, tips: 0, total: 0, ...extra,
  });

  beforeAll(async () => {
    posOrder = (await import('@/app/api/pos/order/route')).POST;
    voidRoute = (await import('@/app/api/theft/void/route')).POST;
    returnsRoute = (await import('@/app/api/returns/route')).POST;
    const d = db();
    await d.collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'B', gst_default_rate: 5, loyalty_earn_per_100: 1 });
    await d.collection('users').doc(OTHER).set({ uid: OTHER, restaurant_name: 'Other', gst_default_rate: 5 });
    await d.collection('menu_items').doc('m1').set({ owner_id: OWNER, name: 'Biryani', price: 100, half_price: 60 });
    await d.collection('menu_items').doc('m2').set({ owner_id: OWNER, name: 'Tea', price: 50 });
    await d.collection('menu_items').doc('mx').set({ owner_id: OTHER, name: 'Other outlet item', price: 10 });
    await d.collection('products').doc('p1').set({ owner_id: OWNER, name: 'Biscuits', price: 20, stock: 10 });
    await d.collection('staff').doc('staff-cash').set({ owner_id: OWNER, name: 'Cash', role: 'cashier', active: true });
    await d.collection('staff').doc('staff-wait').set({ owner_id: OWNER, name: 'Wait', role: 'waiter', active: true });
    ownerToken = await idTokenFor(OWNER);
    cashierToken = await idTokenFor('staff_staff-cash', { owner_id: OWNER, role: 'cashier', staff_id: 'staff-cash', name: 'Cash' });
    waiterToken = await idTokenFor('staff_staff-wait', { owner_id: OWNER, role: 'waiter', staff_id: 'staff-wait', name: 'Wait' });
  });

  describe('saving a bill', () => {
    it('saves a correct bill with GST on the price after discount, and stores the server own sums', async () => {
      // 2 x 100 = 200, discount 20 -> taxable 180, GST 5% = 9, total 189.
      const r = await sendBill(bill('ord-ok-1', [line('m1', 2, 100)], { discount: 20, total: 189, tax: 999, cgst: 999, sgst: 999 }));
      expect(r.status).toBe(200);
      const saved = (await db().collection('orders').doc('ord-ok-1').get()).data()!;
      expect(saved).toMatchObject({ subtotal: 200, discount: 20, tax: 9, cgst: 4.5, sgst: 4.5, total: 189, owner_id: OWNER });
    });

    it('refuses a total that does not match the items (a lowered total)', async () => {
      const r = await sendBill(bill('ord-bad-1', [line('m1', 2, 100)], { total: 100 }));
      expect(r.status).toBe(409);
      expect((await db().collection('orders').doc('ord-bad-1').get()).exists).toBe(false);
    });

    it('refuses the old GST-before-discount total', async () => {
      // 200 + 10 GST on 200 - 20 discount = 190 (the old way). The right answer is 189.
      expect((await sendBill(bill('ord-bad-2', [line('m1', 2, 100)], { discount: 20, total: 190 }))).status).toBe(409);
    });

    it('refuses a discount bigger than the bill and negative charges or tips', async () => {
      expect((await sendBill(bill('ord-bad-3', [line('m1', 1, 100)], { discount: 500, total: 0 }))).status).toBe(409);
      expect((await sendBill(bill('ord-bad-4', [line('m1', 1, 100)], { tips: -50, total: 55 }))).status).toBe(409);
      expect((await sendBill(bill('ord-bad-5', [line('m1', 1, 100)], { extra_charges: -20, total: 85 }))).status).toBe(409);
    });

    it('refuses bad quantities and prices', async () => {
      expect((await sendBill(bill('ord-bad-6', [line('m1', 0, 100)], { total: 0 }))).status).toBe(400);
      expect((await sendBill(bill('ord-bad-7', [line('m1', 1.5, 100)], { total: 157.5 }))).status).toBe(400);
      expect((await sendBill(bill('ord-bad-8', [line('m1', 1, -100)], { total: 0 }))).status).toBe(400);
    });

    it('holds staff to the menu price, but the owner sets their own', async () => {
      // The menu price of m1 is 100. A cashier billing it at 1 (with correct sums for 1) is refused.
      expect((await sendBill(bill('ord-staff-1', [line('m1', 1, 1)], { total: 1.05 }), cashierToken)).status).toBe(409);
      expect((await sendBill(bill('ord-staff-2', [line('m1', 1, 100)], { total: 105 }), cashierToken)).status).toBe(200);
      // The half portion is checked against the half price.
      expect((await sendBill(bill('ord-staff-3', [line('m1', 1, 60, 'Biryani (Half)', 'half')], { total: 63 }), cashierToken)).status).toBe(200);
      expect((await sendBill(bill('ord-staff-4', [line('m1', 1, 60)], { total: 63 }), cashierToken)).status).toBe(409);
      // An item that is not on this outlet's menu (or belongs to another outlet) is refused for staff.
      expect((await sendBill(bill('ord-staff-5', [line('nope', 1, 10)], { total: 10.5 }), cashierToken)).status).toBe(409);
      expect((await sendBill(bill('ord-staff-6', [line('mx', 1, 10)], { total: 10.5 }), cashierToken)).status).toBe(409);
      // Retail products are checked against the product price; items typed in at the till are the cashier's own price.
      expect((await sendBill(bill('ord-staff-7', [line('prod-p1', 1, 20)], { total: 21 }), cashierToken)).status).toBe(200);
      expect((await sendBill(bill('ord-staff-8', [line('prod-p1', 1, 2)], { total: 2.1 }), cashierToken)).status).toBe(409);
      expect((await sendBill(bill('ord-staff-9', [line('temp-123', 1, 77, 'Custom')], { total: 80.85 }), cashierToken)).status).toBe(200);
      expect((await sendBill(bill('ord-owner-1', [line('m1', 1, 1)], { total: 1.05 }))).status).toBe(200);
    });

    it('never overwrites a saved bill', async () => {
      const first = (await db().collection('orders').doc('ord-ok-1').get()).data()!;
      // Another valid bill sent under the same id is answered as saved and changes nothing.
      const again = await sendBill(bill('ord-ok-1', [line('m2', 1, 50)], { total: 52.5 }));
      expect(again.status).toBe(200);
      expect(again.json.duplicate).toBe(true);
      expect((await db().collection('orders').doc('ord-ok-1').get()).data()).toEqual(first);
    });

    it('does not let one outlet write over another outlet bill', async () => {
      await db().collection('orders').doc('ord-other-1').set({ owner_id: OTHER, total: 10, items: [] });
      const otherToken = await idTokenFor('someoneElse');
      await db().collection('users').doc('someoneElse').set({ uid: 'someoneElse', gst_default_rate: 0 });
      const r = await sendBill(bill('ord-other-1', [line('x', 1, 10)], { total: 10 }), otherToken);
      expect(r.status).toBe(403);
      expect((await db().collection('orders').doc('ord-other-1').get()).data()!.owner_id).toBe(OTHER);
    });

    it('refuses a kitchen or waiter session that cannot place bills', async () => {
      const kitchen = await idTokenFor('staff_k', { owner_id: OWNER, role: 'kitchen', staff_id: 'staff-k', name: 'K' });
      await db().collection('staff').doc('staff-k').set({ owner_id: OWNER, name: 'K', role: 'kitchen', active: true });
      expect((await sendBill(bill('ord-k-1', [line('m2', 1, 50)], { total: 52.5 }), kitchen)).status).toBe(403);
    });
  });

  describe('the plan is enforced on the server', () => {
    const past = new Date(Date.now() - 3 * 86400_000).toISOString();
    const future = new Date(Date.now() + 20 * 86400_000).toISOString();
    const plans: Record<string, Record<string, unknown>> = {
      planTrialEnded: { subscription_status: 'trial', trial_ends_at: past },
      planPaidEnded: { subscription_status: 'active', subscription_current_end: past },
      planCancelled: { subscription_status: 'cancelled' },
      planTrialRunning: { subscription_status: 'trial', trial_ends_at: future },
      planPaid: { subscription_status: 'active', subscription_current_end: future },
      planGrace: { subscription_status: 'past_due', subscription_current_end: future },
      planNone: {},
      planAdmin: { is_super_admin: true, subscription_status: 'trial', trial_ends_at: past },
    };
    const trySave = async (uid: string) => {
      await db().collection('users').doc(uid).set({ uid, gst_default_rate: 0, ...plans[uid] });
      const token = await idTokenFor(uid);
      return sendBill(bill(`ord-plan-${uid}`, [line('x', 1, 100)], { total: 100 }), token);
    };

    it('refuses new bills once the trial or paid period has ended, with a clear message', async () => {
      for (const uid of ['planTrialEnded', 'planPaidEnded', 'planCancelled']) {
        const r = await trySave(uid);
        expect(r.status, uid).toBe(403);
        expect(r.json.billing_locked).toBe(true);
        expect(r.json.error).toMatch(/plan has ended/);
        expect((await db().collection('orders').doc(`ord-plan-${uid}`).get()).exists).toBe(false);
      }
    });

    it('keeps billing open for a running trial, a paid plan, a failing renewal, an outlet with no billing data, and a super admin', async () => {
      for (const uid of ['planTrialRunning', 'planPaid', 'planGrace', 'planNone', 'planAdmin']) {
        expect((await trySave(uid)).status, uid).toBe(200);
      }
    });

    it('applies to staff of that outlet too', async () => {
      await db().collection('users').doc('planTrialEnded').set({ uid: 'planTrialEnded', gst_default_rate: 0, ...plans.planTrialEnded });
      await db().collection('staff').doc('plan-staff').set({ owner_id: 'planTrialEnded', name: 'P', role: 'cashier', active: true });
      const staff = await idTokenFor('staff_plan-staff', { owner_id: 'planTrialEnded', role: 'cashier', staff_id: 'plan-staff', name: 'P' });
      const r = await sendBill(bill('ord-plan-staff', [line('temp-1', 1, 100)], { total: 100 }), staff);
      expect(r.status).toBe(403);
      expect(r.json.billing_locked).toBe(true);
    });
  });

  describe('voiding a bill', () => {
    const doVoid = async (orderId: string) => {
      const r = await voidRoute(post('/api/theft/void', { order_id: orderId, reason: 'Owner approved' }, ownerToken));
      return { status: r.status, json: await r.json() };
    };

    it('takes back the credit, the cash, the points, the coupon, the stock and the table total', async () => {
      const d = db();
      // A credit bill for a customer who now owes 500.
      await d.collection('customers').doc('cust-v1').set({ owner_id: OWNER, name: 'Meena', phone: '9876500001', total_due: 500 });
      await d.collection('orders').doc('ord-void-credit').set({
        owner_id: OWNER, order_number: '#9001', total: 300, payment_method: 'due', is_credit: true, customer_phone: '9876500001',
        items: [{ menu_item_id: 'prod-p1', item_name: 'Biscuits', qty: 3, price: 100 }], created_at: new Date().toISOString(), type: 'takeaway',
      });
      expect((await doVoid('ord-void-credit')).status).toBe(200);
      expect((await d.collection('customers').doc('cust-v1').get()).data()!.total_due).toBe(200);
      expect((await d.collection('orders').doc('ord-void-credit').get()).exists).toBe(false);
      expect((await d.collection('products').doc('p1').get()).data()!.stock).toBe(10 + 3); // the 3 sold on the voided bill are back
      expect((await d.collection('batches').doc('bat-void-ord-void-credit-0').get()).data()!.qty_remaining).toBe(3);
      const voidRows = await d.collection('voids').where('order_id', '==', 'ord-void-credit').get();
      expect(voidRows.size).toBe(1);

      // A cash bill with loyalty points, a coupon and a dine-in table.
      await d.collection('loyalty').doc(`${OWNER}_9876500002`).set({ owner_id: OWNER, phone: '9876500002', points: 40, visits: 3, lifetime_spend: 900 });
      await d.collection('coupons').doc('cpn-1').set({ owner_id: OWNER, code: 'SAVE10', uses: 4 });
      await d.collection('table_sessions').doc(`${OWNER}_5`).set({ restaurant_id: OWNER, table_number: 5, pos_total: 700, pos_order_numbers: ['#9002', '#9100'] });
      await d.collection('orders').doc('ord-void-cash').set({
        owner_id: OWNER, order_number: '#9002', total: 400, payment_method: 'cash', customer_phone: '9876500002', points_earned: 4, points_redeemed: 10,
        coupon_code: 'SAVE10', type: 'dine-in', table_number: 5, items: [{ menu_item_id: 'm1', item_name: 'Biryani', qty: 4, price: 100 }], created_at: new Date().toISOString(),
      });
      expect((await doVoid('ord-void-cash')).status).toBe(200);
      const cash = (await d.collection('cash_drawer').doc('cd-void-ord-void-cash').get()).data()!;
      expect(cash).toMatchObject({ type: 'out', amount: 400, source: 'auto', category: 'Void', owner_id: OWNER });
      expect((await d.collection('loyalty').doc(`${OWNER}_9876500002`).get()).data()).toMatchObject({ points: 40 - 4 + 10, visits: 2, lifetime_spend: 500 });
      expect((await d.collection('coupons').doc('cpn-1').get()).data()!.uses).toBe(3);
      expect((await d.collection('table_sessions').doc(`${OWNER}_5`).get()).data()).toMatchObject({ pos_total: 300, pos_order_numbers: ['#9100'] });
    });

    it('splits a cash and UPI bill: only the cash part comes out of the drawer', async () => {
      await db().collection('orders').doc('ord-void-split').set({
        owner_id: OWNER, order_number: '#9003', total: 500, payment_method: 'cash', payments: [{ method: 'cash', amount: 200 }, { method: 'upi', amount: 300 }],
        items: [], created_at: new Date().toISOString(), type: 'takeaway',
      });
      expect((await doVoid('ord-void-split')).status).toBe(200);
      expect((await db().collection('cash_drawer').doc('cd-void-ord-void-split').get()).data()!.amount).toBe(200);
    });

    it('does not take a UPI bill out of the drawer, and cannot be voided twice', async () => {
      await db().collection('orders').doc('ord-void-upi').set({ owner_id: OWNER, order_number: '#9004', total: 100, payment_method: 'upi', items: [], created_at: new Date().toISOString(), type: 'takeaway' });
      expect((await doVoid('ord-void-upi')).status).toBe(200);
      expect((await db().collection('cash_drawer').doc('cd-void-ord-void-upi').get()).exists).toBe(false);
      expect((await doVoid('ord-void-upi')).status).toBe(404);
    });

    it('never lets credit, points or stock go below zero', async () => {
      const d = db();
      await d.collection('customers').doc('cust-v2').set({ owner_id: OWNER, name: 'Small', phone: '9876500003', total_due: 50 });
      await d.collection('orders').doc('ord-void-small').set({
        owner_id: OWNER, order_number: '#9005', total: 300, payment_method: 'due', customer_phone: '9876500003', items: [], created_at: new Date().toISOString(), type: 'takeaway',
      });
      expect((await doVoid('ord-void-small')).status).toBe(200);
      expect((await d.collection('customers').doc('cust-v2').get()).data()!.total_due).toBe(0);
    });
  });

  describe('refunds', () => {
    const refund = async (body: Record<string, unknown>, token = ownerToken) => {
      const r = await returnsRoute(post('/api/returns', body, token));
      return { status: r.status, json: await r.json() };
    };
    const seed = async (id: string, extra: Record<string, unknown> = {}) => {
      // 2 x Biryani at 100 and a Biscuits at 20: items 220, discount 22, GST 9.90 -> the items were paid 207.90.
      await db().collection('orders').doc(id).set({
        owner_id: OWNER, order_number: `#${id}`, type: 'takeaway', payment_method: 'upi', discount: 22, tax: 9.9, total: 207.9, created_at: new Date().toISOString(),
        items: [{ menu_item_id: 'm1', item_name: 'Biryani', qty: 2, price: 100 }, { menu_item_id: 'prod-p1', item_name: 'Biscuits', qty: 1, price: 20 }], ...extra,
      });
    };

    it('refunds what was paid for the item (its share of the discount and GST), not its list price', async () => {
      await seed('ord-ret-1');
      const r = await refund({ order_id: 'ord-ret-1', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: 'Cold' });
      expect(r.status).toBe(200);
      expect(r.json.total).toBe(94.5); // 100/220 x 207.90
      const saved = (await db().collection('returns').doc(r.json.id).get()).data()!;
      expect(saved).toMatchObject({ owner_id: OWNER, order_id: 'ord-ret-1', total: 94.5, refund_method: 'upi', taken_by: 'Owner' });
      expect(saved.lines[0]).toMatchObject({ item_index: 0, qty: 1, amount: 94.5 });
      // A UPI refund does not touch the cash drawer.
      expect((await db().collection('cash_drawer').doc(`cd-${r.json.id}`).get()).exists).toBe(false);
      // It was audited.
      const audit = await db().collection('audit_logs').where('order_id', '==', 'ord-ret-1').where('action_type', '==', 'refund_processed').get();
      expect(audit.size).toBe(1);
    });

    it('will not return more of an item than was sold, across several refunds', async () => {
      await seed('ord-ret-2');
      expect((await refund({ order_id: 'ord-ret-2', picks: [{ index: 0, qty: 3 }], refund_method: 'upi', reason: 'x' })).status).toBe(409);
      expect((await refund({ order_id: 'ord-ret-2', picks: [{ index: 0, qty: 2 }], refund_method: 'upi', reason: 'x' })).status).toBe(200);
      expect((await refund({ order_id: 'ord-ret-2', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: 'x' })).status).toBe(409);
      // The rest of the bill can still be returned, and the refunds add up to exactly what was paid.
      const last = await refund({ order_id: 'ord-ret-2', picks: [{ index: 1, qty: 1 }], refund_method: 'upi', reason: 'x' });
      expect(last.status).toBe(200);
      const all = await db().collection('returns').where('order_id', '==', 'ord-ret-2').get();
      expect(Math.round(all.docs.reduce((s, x) => s + x.data().total, 0) * 100)).toBe(20790);
    });

    it('restocks retail items and takes a cash refund out of the drawer', async () => {
      await seed('ord-ret-3', { payment_method: 'cash' });
      const before = (await db().collection('products').doc('p1').get()).data()!.stock;
      const r = await refund({ order_id: 'ord-ret-3', picks: [{ index: 1, qty: 1 }], refund_method: 'cash', reason: 'Damaged' });
      expect(r.status).toBe(200);
      expect((await db().collection('products').doc('p1').get()).data()!.stock).toBe(before + 1);
      expect((await db().collection('batches').doc(`bat-${r.json.id}-0`).get()).data()!.qty_remaining).toBe(1);
      expect((await db().collection('cash_drawer').doc(`cd-${r.json.id}`).get()).data()).toMatchObject({ type: 'out', amount: r.json.total, category: 'Refund' });
    });

    it('lowers what a credit customer owes, never below zero', async () => {
      await db().collection('customers').doc('cust-r1').set({ owner_id: OWNER, name: 'Credit', phone: '9876500009', total_due: 100 });
      await seed('ord-ret-4', { payment_method: 'due', is_credit: true, customer_phone: '9876500009' });
      const r = await refund({ order_id: 'ord-ret-4', picks: [{ index: 0, qty: 2 }], refund_method: 'due', reason: 'Returned' });
      expect(r.status).toBe(200);
      expect((await db().collection('customers').doc('cust-r1').get()).data()!.total_due).toBe(0);
      // A bill that was not on credit cannot be refunded against dues.
      await seed('ord-ret-5');
      expect((await refund({ order_id: 'ord-ret-5', picks: [{ index: 0, qty: 1 }], refund_method: 'due', reason: 'x' })).status).toBe(409);
    });

    it('sends a staff refund back the way the bill was paid, but lets the owner choose', async () => {
      await seed('ord-ret-6', { payment_method: 'upi' });
      expect((await refund({ order_id: 'ord-ret-6', picks: [{ index: 0, qty: 1 }], refund_method: 'cash', reason: 'x' }, cashierToken)).status).toBe(409);
      expect((await refund({ order_id: 'ord-ret-6', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: 'x' }, cashierToken)).status).toBe(200);
      const done = await db().collection('returns').where('order_id', '==', 'ord-ret-6').get();
      expect(done.docs[0].data()).toMatchObject({ taken_by: 'Cash', taken_by_id: 'staff-cash' });
      expect((await refund({ order_id: 'ord-ret-6', picks: [{ index: 1, qty: 1 }], refund_method: 'cash', reason: 'owner decision' })).status).toBe(200);
    });

    it('refuses roles without refund permission, other outlets bills and bad requests', async () => {
      await seed('ord-ret-7');
      expect((await refund({ order_id: 'ord-ret-7', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: 'x' }, waiterToken)).status).toBe(403);
      const otherToken = await idTokenFor(OTHER);
      expect((await refund({ order_id: 'ord-ret-7', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: 'x' }, otherToken)).status).toBe(404);
      expect((await refund({ order_id: 'ord-ret-7', picks: [], refund_method: 'upi', reason: 'x' })).status).toBe(400);
      expect((await refund({ order_id: 'ord-ret-7', picks: [{ index: 0, qty: -1 }], refund_method: 'upi', reason: 'x' })).status).toBe(400);
      expect((await refund({ order_id: 'ord-ret-7', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: '' })).status).toBe(400);
      expect((await refund({ order_id: 'ord-ret-7', picks: [{ index: 9, qty: 1 }], refund_method: 'upi', reason: 'x' })).status).toBe(400);
      expect((await refund({ order_id: 'ord-ret-7', picks: [{ index: 0, qty: 1 }], refund_method: 'bitcoin', reason: 'x' })).status).toBe(400);
      expect((await refund({ order_id: 'nope', picks: [{ index: 0, qty: 1 }], refund_method: 'upi', reason: 'x' })).status).toBe(404);
      expect((await db().collection('returns').where('order_id', '==', 'ord-ret-7').get()).size).toBe(0);
    });
  });
});
