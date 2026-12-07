// End-to-end check of the guest table-ordering routes, the prepaid payment sync and outlet deletion against the Firebase
// emulators (Firestore + Auth). Skipped in a normal `npm test`. To run it:
//   npm run test:emulators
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

const OWNER = 'tableOwner';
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
function post(url: string, body: unknown, token?: string) {
  ipCounter++;
  return new NextRequest(`http://localhost${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.2.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

describe.skipIf(!emulated)('table ordering, payments and deletion (emulators)', () => {
  const db = () => getFirestore(app());

  describe('guest table ordering', () => {
    let create: (r: NextRequest) => Promise<Response>;
    let addItems: (r: NextRequest) => Promise<Response>;
    let requestBill: (r: NextRequest) => Promise<Response>;
    let checkLock: (r: NextRequest) => Promise<Response>;
    let release: (r: NextRequest) => Promise<Response>;
    let ownerToken = '';

    const call = async (fn: (r: NextRequest) => Promise<Response>, url: string, body: unknown, token?: string) => {
      const r = await fn(post(url, body, token));
      return { status: r.status, json: await r.json() };
    };
    const open = async (table: number | string) => {
      const r = await call(create, '/api/table/create-session', { tableNumber: table, restaurantId: OWNER });
      return { ...r, token: r.json.sessionToken as string };
    };

    beforeAll(async () => {
      create = (await import('@/app/api/table/create-session/route')).POST;
      addItems = (await import('@/app/api/table/add-items/route')).POST;
      requestBill = (await import('@/app/api/table/request-bill/route')).POST;
      checkLock = (await import('@/app/api/table/check-lock/route')).POST;
      release = (await import('@/app/api/table/release-table/route')).POST;
      const d = db();
      await d.collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'T' });
      await d.collection('public_outlets').doc(OWNER).set({ name: 'T', table_ordering_enabled: true });
      for (const n of [1, 2, 3, 4, 5, 6]) await d.collection('floor_tables').doc(`${OWNER}_t${n}`).set({ owner_id: OWNER, table_number: n });
      await d.collection('menu_items').doc('t-m1').set({ owner_id: OWNER, name: 'Biryani', price: 100, half_price: 60, is_available: true });
      await d.collection('menu_items').doc('t-zero').set({ owner_id: OWNER, name: 'Free', price: 0, is_available: true });
      await d.collection('menu_items').doc('t-off').set({ owner_id: OWNER, name: 'Off', price: 10, is_available: false });
      ownerToken = await idTokenFor(OWNER);
    });

    it('refuses a table number that is not a whole number 1 to 999', async () => {
      for (const bad of ['T5', '0', '1000', '-1', '1.5', '', 'table 5']) {
        expect((await call(create, '/api/table/create-session', { tableNumber: bad, restaurantId: OWNER })).status).toBe(400);
      }
      expect((await db().collection('table_sessions').get()).size).toBe(0);
    });

    it('refuses a table that is not on the floor plan, and a restaurant that does not exist', async () => {
      expect((await call(create, '/api/table/create-session', { tableNumber: 40, restaurantId: OWNER })).status).toBe(404);
      expect((await call(create, '/api/table/create-session', { tableNumber: 1, restaurantId: 'nobody' })).status).toBe(404);
    });

    it('opens a table, keeps the token off the stored session in plain text, and never sends it back inside the session', async () => {
      const r = await open(1);
      expect(r.status).toBe(200);
      expect(r.token).toMatch(/^[0-9a-f-]{36}$/);
      expect(r.json.session.session_token_hash).toBeUndefined();
      expect(r.json.session.session_token).toBeUndefined();
      const stored = (await db().collection('table_sessions').doc(`${OWNER}_1`).get()).data()!;
      expect(stored.session_token).toBe('');
      expect(stored.session_token_hash).toMatch(/^[a-f0-9]{64}$/);
      expect(stored.table_number).toBe(1);
    });

    it('lets only one of two guests who scan at the same moment have the table', async () => {
      const [a, b] = await Promise.all([open(2), open(2)]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      const winner = a.status === 200 ? a : b;
      // The winner still owns the table: the loser did not overwrite their token.
      const items = [{ item_id: 't-m1', qty: 1, variant: 'full' }];
      expect((await call(addItems, '/api/table/add-items', { tableNumber: 2, restaurantId: OWNER, sessionToken: winner.token, items })).status).toBe(200);
    });

    it('treats 3 and "3" as the same table', async () => {
      expect((await open(3)).status).toBe(200);
      expect((await open('3')).status).toBe(409);
      expect((await open(' 03 ')).status).toBe(409);
    });

    it('reopens a table nobody has touched for three hours', async () => {
      const first = await open(4);
      expect(first.status).toBe(200);
      expect((await open(4)).status).toBe(409);
      await db().collection('table_sessions').doc(`${OWNER}_4`).update({ last_activity: new Date(Date.now() - 4 * 3600_000).toISOString() });
      expect((await open(4)).status).toBe(200);
    });

    it('adds items at the menu price, and refuses bad requests', async () => {
      const s = await open(5);
      const send = (items: unknown, extra: Record<string, unknown> = {}, token = s.token) =>
        call(addItems, '/api/table/add-items', { tableNumber: 5, restaurantId: OWNER, sessionToken: token, items, ...extra });

      const ok = await send([{ item_id: 't-m1', qty: 2, variant: 'full', price: 1 }], { notes: 'n'.repeat(500) });
      expect(ok.status).toBe(200);
      expect(ok.json.newTotal).toBe(200); // the 1 the guest sent for the price is ignored
      const stored = (await db().collection('table_sessions').doc(`${OWNER}_5`).get()).data()!;
      expect(stored.orders[0].notes).toHaveLength(300);

      expect((await send([{ item_id: 't-m1', qty: 1 }], {}, 'wrong-token')).status).toBe(403);
      expect((await send([{ item_id: 't-m1', qty: 0 }])).status).toBe(400);
      expect((await send([{ item_id: 't-m1', qty: 1.5 }])).status).toBe(400);
      expect((await send([{ item_id: 't-off', qty: 1 }])).status).toBe(409);
      expect((await send([{ item_id: 't-zero', qty: 1 }])).status).toBe(409);
      expect((await send([{ item_id: 'missing', qty: 1 }])).status).toBe(409);
      expect((await send([{ item_id: 't-m1', qty: 1 }], { tableNumber: 'x' })).status).toBe(400);
    });

    it('makes one bill when the bill is requested, once, and closes the order afterwards', async () => {
      const s = await open(6);
      const add = (qty: number) => call(addItems, '/api/table/add-items', { tableNumber: 6, restaurantId: OWNER, sessionToken: s.token, items: [{ item_id: 't-m1', qty, variant: 'full' }] });
      // Nothing ordered yet: nothing to bill.
      expect((await call(requestBill, '/api/table/request-bill', { tableNumber: 6, restaurantId: OWNER, sessionToken: s.token })).status).toBe(409);
      expect((await add(2)).status).toBe(200);
      expect((await add(1)).status).toBe(200);

      const bill = await call(requestBill, '/api/table/request-bill', { tableNumber: 6, restaurantId: OWNER, sessionToken: s.token });
      expect(bill.status).toBe(200);
      expect(bill.json.total).toBe(300);
      const orders = await db().collection('orders').where('session_id', '==', `${OWNER}_6`).get();
      expect(orders.size).toBe(1);
      const order = orders.docs[0].data();
      expect(order).toMatchObject({ owner_id: OWNER, source: 'qr_order', table_number: 6, total: 300, subtotal: 300, type: 'dine-in' });
      expect(order.items.reduce((n: number, i: any) => n + i.qty, 0)).toBe(3);
      expect((await db().collection('table_sessions').doc(`${OWNER}_6`).get()).data()!.status).toBe('payment_pending');

      // A second tap does not make a second bill.
      const again = await call(requestBill, '/api/table/request-bill', { tableNumber: 6, restaurantId: OWNER, sessionToken: s.token });
      expect(again.status).toBe(409);
      expect(again.json.error).toBe('Bill already requested');
      expect((await db().collection('orders').where('session_id', '==', `${OWNER}_6`).get()).size).toBe(1);

      // Food cannot be added after the bill: the table stays on the bill that was made.
      const late = await add(5);
      expect(late.status).toBe(409);
      const session = (await db().collection('table_sessions').doc(`${OWNER}_6`).get()).data()!;
      expect(session.status).toBe('payment_pending');
      expect(session.subtotal).toBe(300);
      expect(session.orders).toHaveLength(2);
      expect((await db().collection('orders').where('session_id', '==', `${OWNER}_6`).get()).size).toBe(1);
    });

    it('does not let a later sitting at the same table overwrite an earlier bill', async () => {
      await db().collection('table_sessions').doc(`${OWNER}_6`).update({ status: 'available', session_token_hash: '' });
      const second = await open(6);
      expect(second.status).toBe(200);
      await call(addItems, '/api/table/add-items', { tableNumber: 6, restaurantId: OWNER, sessionToken: second.token, items: [{ item_id: 't-m1', qty: 1, variant: 'full' }] });
      expect((await call(requestBill, '/api/table/request-bill', { tableNumber: 6, restaurantId: OWNER, sessionToken: second.token })).status).toBe(200);
      const orders = await db().collection('orders').where('session_id', '==', `${OWNER}_6`).get();
      expect(orders.size).toBe(2);
      expect(orders.docs.map((d) => d.data().total).sort()).toEqual([100, 300]);
    });

    it('tells the owner guest and a stranger apart, and never returns the token fields', async () => {
      const s = await open(1).catch(() => null);
      const existing = (await db().collection('table_sessions').doc(`${OWNER}_1`).get()).data()!;
      expect(existing.status).toBe('active');
      // Mint a known token for table 1 so we can check both views.
      const { hashTableToken } = await import('@/lib/tableToken');
      await db().collection('table_sessions').doc(`${OWNER}_1`).update({ session_token_hash: hashTableToken('known-token') });
      const mine = await call(checkLock, '/api/table/check-lock', { tableNumber: 1, restaurantId: OWNER, sessionToken: 'known-token' });
      expect(mine.json.status).toBe('your_session');
      expect(mine.json.session.session_token_hash).toBeUndefined();
      expect(mine.json.session.session_token).toBeUndefined();
      const stranger = await call(checkLock, '/api/table/check-lock', { tableNumber: 1, restaurantId: OWNER, sessionToken: 'other' });
      expect(stranger.json.status).toBe('locked');
      expect(stranger.json.session).toBeUndefined();
      expect(s === null || s.status === 409).toBe(true);
    });

    it('lets signed-in staff release a table, but not the kitchen, other outlets or strangers', async () => {
      const kitchen = await idTokenFor('staff_k1', { owner_id: OWNER, role: 'kitchen', staff_id: 'k1', name: 'K' });
      await db().collection('staff').doc('k1').set({ owner_id: OWNER, name: 'K', role: 'kitchen', active: true });
      const cashier = await idTokenFor('staff_c1', { owner_id: OWNER, role: 'cashier', staff_id: 'c1', name: 'C' });
      await db().collection('staff').doc('c1').set({ owner_id: OWNER, name: 'C', role: 'cashier', active: true });
      const other = await idTokenFor('someOtherOutlet');

      expect((await call(release, '/api/table/release-table', { tableNumber: 1, restaurantId: OWNER })).status).toBe(401);
      expect((await call(release, '/api/table/release-table', { tableNumber: 1, restaurantId: OWNER }, kitchen)).status).toBe(403);
      expect((await call(release, '/api/table/release-table', { tableNumber: 1, restaurantId: OWNER }, other)).status).toBe(403);
      expect((await db().collection('table_sessions').doc(`${OWNER}_1`).get()).data()!.status).toBe('active');
      expect((await call(release, '/api/table/release-table', { tableNumber: 1, restaurantId: OWNER }, cashier)).status).toBe(200);
      const freed = (await db().collection('table_sessions').doc(`${OWNER}_1`).get()).data()!;
      expect(freed.status).toBe('available');
      expect(freed.session_token_hash).toBe('');
      // A table with no session record is already free.
      expect((await call(release, '/api/table/release-table', { tableNumber: 99, restaurantId: OWNER }, ownerToken)).status).toBe(200);
      // A paused person is refused at once.
      await db().collection('staff').doc('c1').update({ active: false });
      expect((await call(release, '/api/table/release-table', { tableNumber: 1, restaurantId: OWNER }, cashier)).status).toBe(403);
    });
  });

  describe('prepaid payments', () => {
    let syncPaymentLink: (ref: string) => Promise<string>;
    let applyPaidPayment: (ref: string) => Promise<string>;
    let linkReply: (id: string) => Record<string, unknown>;
    let sideEffect: (() => Promise<void>) | null = null;

    beforeAll(async () => {
      process.env.RAZOR_PAY_KEY = 'rzp_test_key';
      process.env.RAZOR_PAY_VALUE_SECRET = 'rzp_test_secret';
      const mod = await import('@/lib/billingPrepaid');
      syncPaymentLink = mod.syncPaymentLink;
      applyPaidPayment = mod.applyPaidPayment;
      // Razorpay is faked; the emulators still get the real fetch.
      vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
        const href = String(url);
        if (href.includes('api.razorpay.com')) {
          const id = href.split('/payment_links/')[1];
          if (sideEffect) { const run = sideEffect; sideEffect = null; await run(); }
          return new Response(JSON.stringify(linkReply(id)), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        return realFetch(url, init);
      });
    });
    afterAll(() => { vi.unstubAllGlobals(); });

    const seedPayment = async (ref: string, owner: string, extra: Record<string, unknown> = {}) => {
      await db().collection('users').doc(owner).set({ uid: owner, subscription_status: 'trial' }, { merge: true });
      await db().collection('billing_payments').doc(ref).set({
        owner_uid: owner, reference_id: ref, months: 1, amount: 49900, status: 'created', payment_link_id: `plink_${ref}`, short_url: 'https://rzp.io/x', ...extra,
      });
    };

    it('applies a paid link once: extends the period, writes one ledger row, and records the payment that succeeded', async () => {
      await seedPayment('ref-ok', 'payOwner1');
      linkReply = () => ({ status: 'paid', payments: [{ id: 'pay_failed', status: 'failed' }, { id: 'pay_ok', status: 'captured' }] });
      expect(await applyPaidPayment('ref-ok')).toBe('applied');
      const user = (await db().collection('users').doc('payOwner1').get()).data()!;
      expect(user.subscription_status).toBe('active');
      const end = new Date(user.subscription_current_end).getTime();
      expect(end).toBeGreaterThan(Date.now() + 27 * 86400_000);
      expect(end).toBeLessThan(Date.now() + 32 * 86400_000);
      const ledger = (await db().collection('billing_ledger').doc('pay_ref-ok').get()).data()!;
      expect(ledger.payment_id).toBe('pay_ok'); // not the failed attempt that came first
      // Calling again changes nothing.
      expect(await applyPaidPayment('ref-ok')).toBe('already');
      expect((await db().collection('users').doc('payOwner1').get()).data()!.subscription_current_end).toBe(user.subscription_current_end);
    });

    it('does not put a paid payment back to "created" when another caller finishes it while Razorpay is being asked', async () => {
      await seedPayment('ref-race', 'payOwner2');
      linkReply = () => ({ status: 'created', payments: [] });
      // While this call waits for Razorpay, the webhook marks the payment paid.
      sideEffect = async () => { await db().collection('billing_payments').doc('ref-race').update({ status: 'paid', paid_at: 'now' }); };
      expect(await syncPaymentLink('ref-race')).toBe('paid');
      expect((await db().collection('billing_payments').doc('ref-race').get()).data()!.status).toBe('paid');
    });

    it('does not extend the subscription a second time for a payment that is already in the ledger', async () => {
      await seedPayment('ref-twice', 'payOwner3', { status: 'created' });
      const currentEnd = new Date(Date.now() + 10 * 86400_000).toISOString();
      await db().collection('users').doc('payOwner3').set({ subscription_status: 'active', subscription_current_end: currentEnd }, { merge: true });
      // The ledger row exists (the payment was applied before), though the payment's status was wrongly reverted.
      await db().collection('billing_ledger').doc('pay_ref-twice').set({ type: 'invoice.paid', owner_uid: 'payOwner3', amount_paid: 49900 });
      linkReply = () => ({ status: 'paid', payments: [{ id: 'pay_1', status: 'captured' }] });
      expect(await applyPaidPayment('ref-twice')).toBe('already');
      expect((await db().collection('users').doc('payOwner3').get()).data()!.subscription_current_end).toBe(currentEnd);
      expect((await db().collection('billing_payments').doc('ref-twice').get()).data()!.status).toBe('paid');
    });

    it('leaves final payments alone and keeps a failed attempt open', async () => {
      await seedPayment('ref-exp', 'payOwner4', { status: 'expired' });
      linkReply = () => ({ status: 'paid', payments: [] });
      expect(await syncPaymentLink('ref-exp')).toBe('expired');
      await seedPayment('ref-open', 'payOwner5');
      linkReply = () => ({ status: 'created', payments: [{ id: 'p1', status: 'failed', error_description: 'Card declined' }] });
      expect(await syncPaymentLink('ref-open')).toBe('created');
      expect((await db().collection('billing_payments').doc('ref-open').get()).data()).toMatchObject({ status: 'created', attempts_failed: 1, last_failure_reason: 'Card declined' });
    });

    it('closes an expired link and clears the outlet pending reference', async () => {
      await seedPayment('ref-close', 'payOwner6');
      await db().collection('users').doc('payOwner6').set({ payment_pending_ref: 'ref-close' }, { merge: true });
      linkReply = () => ({ status: 'expired', payments: [] });
      expect(await syncPaymentLink('ref-close')).toBe('expired');
      expect((await db().collection('users').doc('payOwner6').get()).data()!.payment_pending_ref).toBeNull();
    });
  });

  describe('deleting an outlet', () => {
    let deleteOutletCompletely: (uid: string) => Promise<Record<string, number>>;
    let DeleteRefused: new (...a: any[]) => Error;

    beforeAll(async () => {
      const mod = await import('@/lib/accountDelete');
      deleteOutletCompletely = mod.deleteOutletCompletely;
      DeleteRefused = mod.DeleteRefused;
    });

    it('refuses an outlet that has payment history', async () => {
      await db().collection('users').doc('delPaid').set({ uid: 'delPaid', restaurant_name: 'Paid' });
      await db().collection('billing_payments').doc('delPaid-pay').set({ owner_uid: 'delPaid', status: 'paid' });
      await expect(deleteOutletCompletely('delPaid')).rejects.toBeInstanceOf(DeleteRefused);
      expect((await db().collection('users').doc('delPaid').get()).exists).toBe(true);

      await db().collection('users').doc('delLedger').set({ uid: 'delLedger' });
      await db().collection('billing_ledger').doc('delLedger-row').set({ owner_uid: 'delLedger', type: 'invoice.paid' });
      await expect(deleteOutletCompletely('delLedger')).rejects.toBeInstanceOf(DeleteRefused);
      expect((await db().collection('users').doc('delLedger').get()).exists).toBe(true);
    });

    it('removes everything of an outlet without payments, and nothing of another outlet with a similar id', async () => {
      const d = db();
      await d.collection('users').doc('delMe').set({ uid: 'delMe', restaurant_name: 'Gone' });
      await d.collection('users').doc('delMe0').set({ uid: 'delMe0', restaurant_name: 'Neighbour' });
      await d.collection('staff').doc('del-s1').set({ owner_id: 'delMe', name: 'S', role: 'cashier', active: true });
      await d.collection('staff_pins').doc('del-s1').set({ owner_id: 'delMe', pin: 's1$aa$bb' });
      await d.collection('staff_links').doc('del-s1').set({ owner_id: 'delMe', login_code: 'abc' });
      for (const k of ['del-s1', 'login_del-s1', 'switch_del-s1']) await d.collection('pin_lockouts').doc(k).set({ failures: 1 });
      await d.collection('orders').doc('del-o1').set({ owner_id: 'delMe', total: 1 });
      await d.collection('opening_balances').doc('delMe_2026-12-01').set({ owner_id: 'delMe', amount: 1 });
      await d.collection('counters').doc('delMe_invoice').set({ owner_id: 'delMe', seq: 4 });
      await d.collection('opening_balances').doc('delMe0_2026-12-01').set({ owner_id: 'delMe0', amount: 2 });
      await d.collection('orders').doc('del-o2').set({ owner_id: 'delMe0', total: 2 });
      await d.collection('public_outlets').doc('delMe').set({ name: 'Gone' });

      const counts = await deleteOutletCompletely('delMe');
      expect(counts.orders).toBe(1);
      expect(counts.staff_pins).toBe(1);
      expect(counts.staff_links).toBe(1);
      expect(counts.opening_balances).toBe(1);
      expect(counts.counters).toBe(1);

      for (const [c, id] of [['users', 'delMe'], ['staff', 'del-s1'], ['staff_pins', 'del-s1'], ['staff_links', 'del-s1'], ['orders', 'del-o1'],
        ['opening_balances', 'delMe_2026-12-01'], ['counters', 'delMe_invoice'], ['public_outlets', 'delMe'],
        ['pin_lockouts', 'del-s1'], ['pin_lockouts', 'login_del-s1'], ['pin_lockouts', 'switch_del-s1']]) {
        expect((await d.collection(c).doc(id).get()).exists, `${c}/${id} should be gone`).toBe(false);
      }
      // The neighbour whose id starts the same way is untouched.
      expect((await d.collection('users').doc('delMe0').get()).exists).toBe(true);
      expect((await d.collection('orders').doc('del-o2').get()).exists).toBe(true);
      expect((await d.collection('opening_balances').doc('delMe0_2026-12-01').get()).exists).toBe(true);
    });

    it('will not delete a super admin or an outlet that is not there', async () => {
      await db().collection('users').doc('delAdmin').set({ uid: 'delAdmin', is_super_admin: true });
      await expect(deleteOutletCompletely('delAdmin')).rejects.toBeInstanceOf(DeleteRefused);
      await expect(deleteOutletCompletely('nobody-here')).rejects.toBeInstanceOf(DeleteRefused);
    });
  });
});
