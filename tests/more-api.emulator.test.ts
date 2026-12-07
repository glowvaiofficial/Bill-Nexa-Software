// End-to-end checks of: the menu photo reader's guards, customer due payments, loyalty / coupon / credit-limit handling when a bill is
// saved, and stock for guest orders. Runs against the Firebase emulators; skipped in a normal `npm test`. To run it: npm run test:emulators
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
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

const realFetch = globalThis.fetch;

async function idTokenFor(uid: string, claims?: Record<string, unknown>): Promise<string> {
  const custom = await getAuth(app()).createCustomToken(uid, claims);
  const res = await realFetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await res.json()).idToken;
}

let ipCounter = 0;
function post(url: string, body: unknown, token?: string, ip?: string) {
  ipCounter++;
  return new NextRequest(`http://localhost${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip ?? `10.3.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}
const json = async (r: Response) => ({ status: r.status, json: await r.json() });

describe.skipIf(!emulated)('photo reader, dues, loyalty, coupons and guest stock (emulators)', () => {
  const db = () => getFirestore(app());

  // ------------------------------------------------------------------------------------------------------------------------
  describe('menu photo reader', () => {
    let route: (r: NextRequest) => Promise<Response>;
    let calls: { url: string; headers: Record<string, string> }[] = [];
    let geminiReply: () => { status: number; body: unknown } = () => ({ status: 500, body: {} });
    const OWNER = 'photoOwner';
    const GOOD_PHOTO = 'QUJDRA=='.repeat(100);

    beforeAll(async () => {
      process.env.GEMINI_API_KEY = 'key-one';
      process.env.GEMINI_API_KEY_1 = 'key-two';
      process.env.GEMINI_API_KEY_2 = 'key-three';
      route = (await import('@/app/api/extract-menu/route')).POST;
      vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
        const href = String(url);
        if (href.includes('generativelanguage.googleapis.com')) {
          calls.push({ url: href, headers: Object.fromEntries(Object.entries((init?.headers as Record<string, string>) || {})) });
          const r = geminiReply();
          return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
        }
        return realFetch(url, init);
      });
      await db().collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'Photo', subscription_status: 'active', subscription_current_end: new Date(Date.now() + 20 * 86400_000).toISOString() });
    });
    afterAll(() => { vi.unstubAllGlobals(); });

    const read = async (body: Record<string, unknown>, token: string, ip?: string) => json(await route(post('/api/extract-menu', body, token, ip)));
    const menuReply = (text: unknown) => ({ status: 200, body: { candidates: [{ content: { parts: [{ text: JSON.stringify(text) }] } }] } });

    it('reads a menu, cleans the answer, and sends the key in a header, not the address', async () => {
      calls = [];
      geminiReply = () => menuReply({ is_menu_card: true, categories: [{ name: 'starters', items: [{ name: 'Paneer Tikka', price: 'Rs. 220' }, { name: 'Free', price: 0 }] }] });
      const owner = await idTokenFor(OWNER);
      const r = await read({ imageBase64: GOOD_PHOTO, mimeType: 'image/jpeg' }, owner);
      expect(r.status).toBe(200);
      expect(r.json.data.categories).toEqual([{ name: 'STARTERS', items: [{ name: 'Paneer Tikka', price: 220, half_price: null, full_price: 220 }] }]);
      expect(calls).toHaveLength(1);
      expect(calls[0].url).not.toContain('key');
      expect(calls[0].headers['x-goog-api-key']).toBe('key-one');
    });

    it('refuses anonymous callers, and staff who do not manage the menu', async () => {
      expect((await read({ imageBase64: GOOD_PHOTO }, '')).status).toBe(401);
      expect((await read({ imageBase64: GOOD_PHOTO }, 'not-a-token')).status).toBe(401);
      await db().collection('staff').doc('ph-cash').set({ owner_id: OWNER, name: 'C', role: 'cashier', active: true });
      await db().collection('staff').doc('ph-mgr').set({ owner_id: OWNER, name: 'M', role: 'manager', active: true });
      const cashier = await idTokenFor('staff_ph-cash', { owner_id: OWNER, role: 'cashier', staff_id: 'ph-cash', name: 'C' });
      const manager = await idTokenFor('staff_ph-mgr', { owner_id: OWNER, role: 'manager', staff_id: 'ph-mgr', name: 'M' });
      geminiReply = () => menuReply({ is_menu_card: true, categories: [{ name: 'a', items: [{ name: 'X', price: 5 }] }] });
      expect((await read({ imageBase64: GOOD_PHOTO }, cashier)).status).toBe(403);
      expect((await read({ imageBase64: GOOD_PHOTO }, manager)).status).toBe(200);
      await db().collection('staff').doc('ph-mgr').update({ active: false });
      expect((await read({ imageBase64: GOOD_PHOTO }, manager)).status).toBe(403);
    });

    it('is paused for an outlet whose plan has ended, and for a blocked outlet', async () => {
      await db().collection('users').doc('photoExpired').set({ uid: 'photoExpired', subscription_status: 'trial', trial_ends_at: new Date(Date.now() - 86400_000).toISOString() });
      const r = await read({ imageBase64: GOOD_PHOTO }, await idTokenFor('photoExpired'));
      expect(r.status).toBe(403);
      expect(r.json.error).toMatch(/plan has ended/);
      await db().collection('users').doc('photoBanned').set({ uid: 'photoBanned', account_status: 'banned' });
      expect((await read({ imageBase64: GOOD_PHOTO }, await idTokenFor('photoBanned'))).status).toBe(403);
    });

    it('refuses oversized, wrong-type and malformed uploads before spending anything', async () => {
      calls = [];
      const owner = await idTokenFor('photoLimits');
      await db().collection('users').doc('photoLimits').set({ uid: 'photoLimits' });
      expect((await read({ imageBase64: 'A'.repeat(4_000_001) }, owner)).status).toBe(413);
      expect((await read({ imageBase64: GOOD_PHOTO, mimeType: 'application/pdf' }, owner)).status).toBe(415);
      expect((await read({ imageBase64: 'data:image/jpeg;base64,AAAA' }, owner)).status).toBe(400);
      expect((await read({}, owner)).status).toBe(400);
      expect(calls).toHaveLength(0);
    });

    it('never makes more than six AI calls for one request, and shows no provider text', async () => {
      calls = [];
      geminiReply = () => ({ status: 503, body: { error: { message: 'SECRET-PROVIDER-DETAIL overloaded' } } });
      const owner = await idTokenFor('photoCalls');
      await db().collection('users').doc('photoCalls').set({ uid: 'photoCalls' });
      const r = await read({ imageBase64: GOOD_PHOTO }, owner);
      expect(r.status).toBe(502);
      expect(calls.length).toBeLessThanOrEqual(6);
      expect(calls.length).toBeGreaterThan(0);
      expect(JSON.stringify(r.json)).not.toContain('SECRET-PROVIDER-DETAIL');
      expect(r.json.details).toBeUndefined();
    }, 30_000); // the route waits between retries, so six failed calls take a few seconds

    it('limits an outlet, whatever token or address it uses', async () => {
      geminiReply = () => menuReply({ is_menu_card: true, categories: [{ name: 'a', items: [{ name: 'X', price: 5 }] }] });
      await db().collection('users').doc('photoRate').set({ uid: 'photoRate' });
      let last = 0;
      let allowed = 0;
      for (let i = 0; i < 14; i++) {
        // A fresh token and a fresh address each time: the allowance is the outlet's, not the token's.
        const token = await idTokenFor('photoRate');
        const r = await read({ imageBase64: GOOD_PHOTO }, token, `172.16.${i}.${i + 1}`);
        last = r.status;
        if (r.status === 200) allowed++;
      }
      expect(allowed).toBe(10);
      expect(last).toBe(429);
    });
  });

  // ------------------------------------------------------------------------------------------------------------------------
  describe('customer due payments', () => {
    let settle: (r: NextRequest) => Promise<Response>;
    const OWNER = 'duesOwner';
    let ownerToken = '';
    const call = async (body: Record<string, unknown>, token = ownerToken) => json(await settle(post('/api/dues/settle', body, token)));

    beforeAll(async () => {
      settle = (await import('@/app/api/dues/settle/route')).POST;
      await db().collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'Dues' });
      ownerToken = await idTokenFor(OWNER);
    });
    const seedCustomer = (id: string, due: number, owner = OWNER) => db().collection('customers').doc(id).set({ owner_id: owner, name: `Cust ${id}`, phone: '9876500111', total_due: due });

    it('lowers what is owed, writes a payment record, and puts cash in the drawer', async () => {
      await seedCustomer('c-cash', 500);
      const r = await call({ customer_id: 'c-cash', amount: 200, method: 'cash' });
      expect(r.status).toBe(200);
      expect(r.json).toMatchObject({ applied: 200, remaining: 300 });
      expect((await db().collection('customers').doc('c-cash').get()).data()!.total_due).toBe(300);
      const pay = (await db().collection('due_payments').doc(r.json.id).get()).data()!;
      expect(pay).toMatchObject({ owner_id: OWNER, customer_id: 'c-cash', amount: 200, method: 'cash', due_before: 500, due_after: 300, received_by: 'Owner' });
      expect((await db().collection('cash_drawer').doc(`cd-${r.json.id}`).get()).data()).toMatchObject({ type: 'in', amount: 200, source: 'auto', category: 'Khata Payment' });
      expect((await db().collection('audit_logs').where('owner_id', '==', OWNER).where('action_type', '==', 'cash_entry_recorded').get()).size).toBeGreaterThan(0);
    });

    it('does not touch the drawer for UPI or card', async () => {
      await seedCustomer('c-upi', 100);
      const r = await call({ customer_id: 'c-upi', amount: 100, method: 'upi' });
      expect(r.status).toBe(200);
      expect((await db().collection('cash_drawer').doc(`cd-${r.json.id}`).get()).exists).toBe(false);
      expect((await db().collection('customers').doc('c-upi').get()).data()!.total_due).toBe(0);
      expect((await call({ customer_id: 'c-upi', amount: 10, method: 'upi' })).status).toBe(409); // owes nothing now
    });

    it('refuses more than is owed, bad amounts and methods, and other outlets customers', async () => {
      await seedCustomer('c-over', 50);
      expect((await call({ customer_id: 'c-over', amount: 50.01, method: 'cash' })).status).toBe(409);
      for (const amount of [0, -5, NaN, 'abc', null]) expect((await call({ customer_id: 'c-over', amount, method: 'cash' })).status).toBe(400);
      expect((await call({ customer_id: 'c-over', amount: 10, method: 'cheque' })).status).toBe(400);
      expect((await call({ customer_id: 'nobody', amount: 10, method: 'cash' })).status).toBe(404);
      await seedCustomer('c-theirs', 100, 'someOtherOutlet');
      expect((await call({ customer_id: 'c-theirs', amount: 10, method: 'cash' })).status).toBe(404);
      expect((await db().collection('customers').doc('c-theirs').get()).data()!.total_due).toBe(100);
      expect((await db().collection('customers').doc('c-over').get()).data()!.total_due).toBe(50);
    });

    it('cannot be overpaid by two tills settling at the same moment', async () => {
      await seedCustomer('c-race', 100);
      const [a, b] = await Promise.all([call({ customer_id: 'c-race', amount: 100, method: 'cash' }), call({ customer_id: 'c-race', amount: 100, method: 'upi' })]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      expect((await db().collection('customers').doc('c-race').get()).data()!.total_due).toBe(0);
      expect((await db().collection('due_payments').where('customer_id', '==', 'c-race').get()).size).toBe(1);
    });

    it('is for the till and the credit book: cashiers yes, waiters and kitchen no, paused staff no', async () => {
      await seedCustomer('c-roles', 100);
      await db().collection('staff').doc('d-cash').set({ owner_id: OWNER, name: 'Cash', role: 'cashier', active: true });
      await db().collection('staff').doc('d-wait').set({ owner_id: OWNER, name: 'Wait', role: 'waiter', active: true });
      const cashier = await idTokenFor('staff_d-cash', { owner_id: OWNER, role: 'cashier', staff_id: 'd-cash', name: 'Cash' });
      const waiter = await idTokenFor('staff_d-wait', { owner_id: OWNER, role: 'waiter', staff_id: 'd-wait', name: 'Wait' });
      expect((await call({ customer_id: 'c-roles', amount: 10, method: 'cash' }, waiter)).status).toBe(403);
      const ok = await call({ customer_id: 'c-roles', amount: 10, method: 'cash' }, cashier);
      expect(ok.status).toBe(200);
      expect((await db().collection('due_payments').doc(ok.json.id).get()).data()).toMatchObject({ received_by: 'Cash', received_by_id: 'd-cash' });
      await db().collection('staff').doc('d-cash').update({ active: false });
      expect((await call({ customer_id: 'c-roles', amount: 10, method: 'cash' }, cashier)).status).toBe(403);
      expect((await settle(post('/api/dues/settle', { customer_id: 'c-roles', amount: 1 }, ''))).status).toBe(401);
    });
  });

  // ------------------------------------------------------------------------------------------------------------------------
  describe('loyalty, coupons and credit limits when a bill is saved', () => {
    let posOrder: (r: NextRequest) => Promise<Response>;
    const OWNER = 'loyOwner';
    let ownerToken = '';
    let cashierToken = '';
    const bill = (id: string, extra: Record<string, unknown> = {}) => ({
      id, order_number: `#${id}`, type: 'takeaway', payment_method: 'cash', status: 'pending', created_at: new Date().toISOString(),
      items: [{ menu_item_id: 'temp-1', item_name: 'Thing', qty: 1, price: 1000, variant: 'full' }], discount: 0, extra_charges: 0, tips: 0, total: 1000,
      customer_name: 'Meena', customer_phone: '9876500222', ...extra,
    });
    const save = async (order: Record<string, unknown>, token = ownerToken) => json(await posOrder(post('/api/pos/order', { order }, token)));
    const loyalty = async (phone = '9876500222') => (await db().collection('loyalty').doc(`${OWNER}_${phone}`).get()).data();

    beforeAll(async () => {
      posOrder = (await import('@/app/api/pos/order/route')).POST;
      await db().collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'Loy', gst_default_rate: 0, loyalty_earn_per_100: 1, loyalty_value_per_point: 1 });
      await db().collection('staff').doc('l-cash').set({ owner_id: OWNER, name: 'Cash', role: 'cashier', active: true });
      ownerToken = await idTokenFor(OWNER);
      cashierToken = await idTokenFor('staff_l-cash', { owner_id: OWNER, role: 'cashier', staff_id: 'l-cash', name: 'Cash' });
    });

    it('creates a loyalty record on the first bill and adds to it on the next, with points worked out by the server', async () => {
      // The browser claims 9999 points; the server ignores that and works out 10 (1 per 100 on 1000).
      expect((await save(bill('loy-1', { points_earned: 9999 }))).status).toBe(200);
      expect(await loyalty()).toMatchObject({ points: 10, visits: 1, lifetime_spend: 1000, name: 'Meena', phone: '9876500222' });
      expect((await db().collection('orders').doc('loy-1').get()).data()!.points_earned).toBe(10);
      expect((await save(bill('loy-2'))).status).toBe(200);
      expect(await loyalty()).toMatchObject({ points: 20, visits: 2, lifetime_spend: 2000 });
    });

    it('gives no points for a bill without a valid mobile number, or for a credit sale', async () => {
      expect((await save(bill('loy-3', { customer_phone: 'N/A' }))).status).toBe(200);
      expect((await db().collection('orders').doc('loy-3').get()).data()!.points_earned).toBeUndefined();
      expect((await save(bill('loy-4', { payment_method: 'due', customer_phone: '9876500333' }))).status).toBe(200);
      expect((await db().collection('orders').doc('loy-4').get()).data()!.points_earned).toBeUndefined();
      expect((await loyalty('9876500333'))).toMatchObject({ points: 0, visits: 1 });
    });

    it('spends points only if the customer has them, and never takes them below zero', async () => {
      // 20 points now. Using 5 points (worth 5) needs a discount of at least 5.
      const withPoints = (id: string, points: number, discount: number) => bill(id, { points_redeemed: points, discount, total: 1000 - discount });
      expect((await save(withPoints('loy-5', 5, 5))).status).toBe(200);
      expect((await loyalty())!.points).toBe(20 + 9 - 5); // earned 9 on 995, spent 5
      expect((await save(withPoints('loy-6', 500, 500))).status).toBe(409); // far more than they have
      expect((await save(withPoints('loy-7', 5, 0))).status).toBe(409); // points used but no discount to match
      expect((await save(bill('loy-8', { points_redeemed: 3, customer_phone: 'N/A', discount: 3, total: 997 }))).status).toBe(409); // no customer to take them from
      expect((await save(bill('loy-9', { points_redeemed: -2 }))).status).toBe(400);
      expect((await save(bill('loy-10', { points_redeemed: 1.5 }))).status).toBe(400);
      expect((await loyalty())!.points).toBeGreaterThanOrEqual(0);
      expect((await db().collection('orders').doc('loy-6').get()).exists).toBe(false);
    });

    it('does not let two tills spend the same points', async () => {
      await db().collection('loyalty').doc(`${OWNER}_9876500444`).set({ owner_id: OWNER, phone: '9876500444', name: 'Race', points: 30, visits: 1, lifetime_spend: 100 });
      const mk = (id: string) => bill(id, { customer_phone: '9876500444', points_redeemed: 30, discount: 30, total: 970 });
      const [a, b] = await Promise.all([save(mk('loy-race-1')), save(mk('loy-race-2'))]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      expect((await loyalty('9876500444'))!.points).toBe(9); // 30 - 30 + earned 9 on 970, once
    });

    it('counts a coupon use with the bill, and refuses it once used up, paused or expired', async () => {
      const coupon = (id: string, c: Record<string, unknown>) => db().collection('coupons').doc(id).set({ owner_id: OWNER, code: id.toUpperCase(), type: 'flat', value: 50, min_order: 0, valid_until: '', max_uses: null, uses: 0, active: true, ...c });
      await coupon('save50', { max_uses: 2 });
      const withCoupon = (id: string, code: string) => bill(id, { coupon_code: code, discount: 50, total: 950, customer_phone: 'N/A' });
      expect((await save(withCoupon('cp-1', 'SAVE50'))).status).toBe(200);
      expect((await save(withCoupon('cp-2', 'SAVE50'))).status).toBe(200);
      expect((await db().collection('coupons').doc('save50').get()).data()!.uses).toBe(2);
      expect((await save(withCoupon('cp-3', 'SAVE50'))).status).toBe(409);
      expect((await db().collection('coupons').doc('save50').get()).data()!.uses).toBe(2);
      await coupon('paused', { active: false });
      expect((await save(withCoupon('cp-4', 'PAUSED'))).status).toBe(409);
      await coupon('old', { valid_until: '2020-01-01' });
      expect((await save(withCoupon('cp-5', 'OLD'))).status).toBe(409);
      expect((await save(withCoupon('cp-6', 'NOSUCH'))).status).toBe(409);
      await coupon('big', { min_order: 5000 });
      expect((await save(withCoupon('cp-7', 'BIG'))).status).toBe(409);
    });

    it('does not let two tills use the last coupon use', async () => {
      await db().collection('coupons').doc('lastone').set({ owner_id: OWNER, code: 'LASTONE', type: 'flat', value: 50, min_order: 0, valid_until: '', max_uses: 1, uses: 0, active: true });
      const mk = (id: string) => bill(id, { coupon_code: 'LASTONE', discount: 50, total: 950, customer_phone: 'N/A' });
      const [a, b] = await Promise.all([save(mk('cp-race-1')), save(mk('cp-race-2'))]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      expect((await db().collection('coupons').doc('lastone').get()).data()!.uses).toBe(1);
    });

    it('stops a cashier taking a customer past their credit limit, but not a manager or the owner', async () => {
      await db().collection('customers').doc('cr-1').set({ owner_id: OWNER, name: 'Limited', phone: '9876500555', total_due: 800, credit_limit: 1000 });
      const credit = (id: string) => bill(id, { payment_method: 'due', customer_phone: '9876500555', customer_name: 'Limited' });
      const refused = await save(credit('cr-a'), cashierToken);
      expect(refused.status).toBe(409);
      expect(refused.json.error).toMatch(/credit limit of ₹1000/);
      expect((await db().collection('orders').doc('cr-a').get()).exists).toBe(false);
      expect((await save(credit('cr-b'))).status).toBe(200); // the owner can
      // Within the limit is fine for a cashier; a customer with no limit set is not limited.
      await db().collection('customers').doc('cr-1').update({ total_due: 0 });
      expect((await save(credit('cr-c'), cashierToken)).status).toBe(200);
      await db().collection('customers').doc('cr-2').set({ owner_id: OWNER, name: 'Free', phone: '9876500666', total_due: 99999 });
      expect((await save(bill('cr-d', { payment_method: 'due', customer_phone: '9876500666' }), cashierToken)).status).toBe(200);
    });
  });

  // ------------------------------------------------------------------------------------------------------------------------
  describe('stock for guest orders', () => {
    let online: (r: NextRequest) => Promise<Response>;
    let create: (r: NextRequest) => Promise<Response>;
    let addItems: (r: NextRequest) => Promise<Response>;
    const OWNER = 'stockOwner';

    beforeAll(async () => {
      online = (await import('@/app/api/online-order/route')).POST;
      create = (await import('@/app/api/table/create-session/route')).POST;
      addItems = (await import('@/app/api/table/add-items/route')).POST;
      const d = db();
      await d.collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'Stock' });
      await d.collection('public_outlets').doc(OWNER).set({ name: 'Stock', accepting_online: true, delivery_enabled: true, table_ordering_enabled: true });
      await d.collection('menu_items').doc('s-plain').set({ owner_id: OWNER, name: 'Plain', price: 100, is_available: true, stock: 0 });
      await d.collection('menu_items').doc('s-track').set({ owner_id: OWNER, name: 'Tracked', price: 100, is_available: true, track_stock: true, stock: 3 });
      await d.collection('menu_items').doc('s-last').set({ owner_id: OWNER, name: 'Last', price: 100, is_available: true, track_stock: true, stock: 1 });
      await d.collection('menu_items').doc('s-gone').set({ owner_id: OWNER, name: 'Gone', price: 100, is_available: false });
    });
    const order = async (items: { menu_item_id: string; qty: number }[], phone = '9876500777') =>
      json(await online(post('/api/online-order', { outletId: OWNER, type: 'takeaway', name: 'Guest', phone, items })));
    const stockOf = async (id: string) => (await db().collection('menu_items').doc(id).get()).data()!.stock;

    it('takes stock for tracked dishes, and never blocks a dish nobody set up for tracking', async () => {
      expect((await order([{ menu_item_id: 's-plain', qty: 5 }])).status).toBe(200); // stock 0 but not tracked
      expect(await stockOf('s-plain')).toBe(0);
      expect((await order([{ menu_item_id: 's-track', qty: 2 }])).status).toBe(200);
      expect(await stockOf('s-track')).toBe(1);
    });

    it('refuses more than is left, an unavailable dish, and a dish on two lines that adds up to too much', async () => {
      const r = await order([{ menu_item_id: 's-track', qty: 2 }]);
      expect(r.status).toBe(409);
      expect(r.json.error).toMatch(/Only 1 of Tracked left/);
      expect(await stockOf('s-track')).toBe(1);
      expect((await order([{ menu_item_id: 's-gone', qty: 1 }])).status).toBe(409);
      expect((await order([{ menu_item_id: 's-track', qty: 1 }, { menu_item_id: 's-track', qty: 1 }])).status).toBe(409);
      expect(await stockOf('s-track')).toBe(1);
    });

    it('lets only one of two customers take the last portion', async () => {
      const [a, b] = await Promise.all([order([{ menu_item_id: 's-last', qty: 1 }], '9876500801'), order([{ menu_item_id: 's-last', qty: 1 }], '9876500802')]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      expect(await stockOf('s-last')).toBe(0);
      expect((await order([{ menu_item_id: 's-last', qty: 1 }])).status).toBe(409);
    });

    it('applies the same rule to a table order, and takes the stock when it is placed', async () => {
      await db().collection('menu_items').doc('s-table').set({ owner_id: OWNER, name: 'Table dish', price: 50, is_available: true, track_stock: true, stock: 2 });
      const s = await json(await create(post('/api/table/create-session', { tableNumber: 9, restaurantId: OWNER })));
      expect(s.status).toBe(200);
      const add = async (item_id: string, qty: number) =>
        json(await addItems(post('/api/table/add-items', { tableNumber: 9, restaurantId: OWNER, sessionToken: s.json.sessionToken, items: [{ item_id, qty, variant: 'full' }] })));
      expect((await add('s-table', 3)).status).toBe(409);
      expect(await stockOf('s-table')).toBe(2);
      expect((await add('s-table', 2)).status).toBe(200);
      expect(await stockOf('s-table')).toBe(0);
      expect((await add('s-table', 1)).status).toBe(409);
      expect((await add('s-gone', 1)).status).toBe(409);
      expect((await add('s-plain', 1)).status).toBe(200);
    });
  });
});


describe.skipIf(!emulated)('items typed in at the till are accountable (emulators)', () => {
  const OWNER = 'tillOwner';
  it('writes an audit record for each till item a staff session sells, flags large ones, and ignores the owner', async () => {
    const posOrder = (await import('@/app/api/pos/order/route')).POST;
    const d = getFirestore(app());
    await d.collection('users').doc(OWNER).set({ uid: OWNER, gst_default_rate: 0 });
    await d.collection('staff').doc('t-cash').set({ owner_id: OWNER, name: 'Till Cash', role: 'cashier', active: true });
    const cashier = await idTokenFor('staff_t-cash', { owner_id: OWNER, role: 'cashier', staff_id: 't-cash', name: 'Till Cash' });
    const owner = await idTokenFor(OWNER);
    const make = (id: string, price: number) => ({
      id, order_number: `#${id}`, type: 'takeaway', payment_method: 'cash', status: 'pending', created_at: new Date().toISOString(), discount: 0, extra_charges: 0, tips: 0, total: price,
      items: [{ menu_item_id: 'temp-9', item_name: 'Special thali', qty: 1, price, variant: 'full' }],
    });
    const send = async (order: object, token: string) => (await posOrder(post('/api/pos/order', { order }, token))).status;
    expect(await send(make('till-small', 120), cashier)).toBe(200);
    expect(await send(make('till-big', 900), cashier)).toBe(200);
    expect(await send(make('till-owner', 900), owner)).toBe(200);
    const rows = await d.collection('audit_logs').where('owner_id', '==', OWNER).where('action_type', '==', 'menu_item_added').get();
    const byOrder = Object.fromEntries(rows.docs.map((r) => [r.data().order_id, r.data()]));
    expect(Object.keys(byOrder).sort()).toEqual(['till-big', 'till-small']);
    expect(byOrder['till-small']).toMatchObject({ flagged: false, amount: 120, staff_name: 'Till Cash' });
    expect(byOrder['till-small'].action_details).toMatchObject({ kind: 'till_item', item_name: 'Special thali', price: 120 });
    expect(byOrder['till-big']).toMatchObject({ flagged: true, amount: 900 });
    expect(byOrder['till-big'].flag_reason).toMatch(/Special thali.*₹900/);
  });
});
