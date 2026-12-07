// Live checks against the deployed site. Creates a throwaway restaurant outlet with an owner, a manager, a cashier and a
// super admin, runs the checks, then deletes everything it created. Never touches a real outlet.
//
// Run:  npm run test:live
// Needs (environment, or a .env file in the project root):
//   FIREBASE_SERVICE_ACCOUNT_JSON, NEXT_PUBLIC_FIREBASE_API_KEY
// Optional: LIVE_BASE_URL (default https://bill-nexa-software.vercel.app)
import fs from 'node:fs';
import crypto from 'node:crypto';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Load .env for local runs. Values are never printed.
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
}
const need = ['FIREBASE_SERVICE_ACCOUNT_JSON', 'NEXT_PUBLIC_FIREBASE_API_KEY'];
const missing = need.filter((k) => !process.env[k]);
if (missing.length) {
  console.error('Missing environment: ' + missing.join(', '));
  process.exit(2);
}

const BASE = process.env.LIVE_BASE_URL || 'https://bill-nexa-software.vercel.app';
const PROJECT = 'hfc-billing-software';
const KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, 'live-' + Date.now());
const db = getFirestore(app);
const auth = getAuth(app);

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}
const pinHash = (owner, pin) => crypto.createHash('sha256').update(`${owner}:${pin}`).digest('hex');

async function idToken(customToken) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });
  const d = await r.json();
  return { ok: !!d.idToken, idToken: d.idToken, refreshToken: d.refreshToken, error: d.error?.message || '' };
}
async function api(path, token, body, method = 'POST') {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = {};
  try { data = await r.json(); } catch { /* empty body */ }
  return { status: r.status, data };
}
async function rulesRead(token, owner, collection) {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: 'owner_id' }, op: 'EQUAL', value: { stringValue: owner } } }, limit: 1 } }),
  });
  return { status: r.status, text: await r.text() };
}
async function rulesCreateOrder(token, id, fields) {
  const enc = (v) => {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'string') return { stringValue: v };
    if (typeof v === 'number') return { doubleValue: v };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
  };
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/orders?documentId=${id}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, enc(v)])) }),
  });
  return r.status;
}

async function main() {
  const tag = crypto.randomBytes(4).toString('hex');
  const owner = 'live-owner-' + tag;
  const admin = 'live-admin-' + tag;
  const staff = { mgr: 'live-mgr-' + tag, csh: 'live-csh-' + tag };
  const codes = { mgr: crypto.randomBytes(12).toString('hex').slice(0, 20), csh: crypto.randomBytes(12).toString('hex').slice(0, 20) };
  const orderId = 'live-bill-' + tag;
  const discountOrderId = 'live-disc-' + tag;
  const made = { users: [owner, admin], staff: [staff.mgr, staff.csh], orders: [orderId, discountOrderId] };
  try {
    await db.collection('users').doc(admin).set({ uid: admin, is_super_admin: true, email: admin + '@example.invalid', is_test: true });
    await db.collection('users').doc(owner).set({
      uid: owner, owner_name: 'Live Test', email: owner + '@example.invalid', phone: '9999900009',
      restaurant_name: 'Live Test Restaurant ' + tag, business_type: 'Restaurant', address: 'Test Road, Chennai 600001',
      state: 'Tamil Nadu', fssai_no: '12345678901234', order_types: ['dine_in'], table_count: 2,
      upi_id: 'live@okaxis', default_paper_width: '80mm', discount_limit: 100, is_test: true,
    });
    // A menu item, so that a read of the outlet's data has something to return (an empty result proves nothing).
    await db.collection('menu_items').doc('live-item-' + tag).set({ id: 'live-item-' + tag, owner_id: owner, name: 'Live Tea', price: 10, category_id: 'live', is_available: true, stock: 0, track_stock: false });
    await db.collection('staff').doc(staff.mgr).set({ owner_id: owner, name: 'Live Manager', role: 'manager', pin_hash: pinHash(owner, '4321'), login_code: codes.mgr, active: true, is_test: true });
    await db.collection('staff').doc(staff.csh).set({ owner_id: owner, name: 'Live Cashier', role: 'cashier', pin_hash: pinHash(owner, '1111'), login_code: codes.csh, active: true, is_test: true });

    // 1. Sign-in through the real staff login route.
    const mgrLogin = await api('/api/staff-login', null, { code: codes.mgr, pin: '4321' });
    const cshLogin = await api('/api/staff-login', null, { code: codes.csh, pin: '1111' });
    check('manager and cashier sign in with the login link and PIN', mgrLogin.status === 200 && cshLogin.status === 200);
    const mgrTok = (await idToken(mgrLogin.data.token)).idToken;
    const cshTok = (await idToken(cshLogin.data.token)).idToken;
    const adminTok = (await idToken(await auth.createCustomToken(admin))).idToken;

    // 2. A bill from the cashier: a small bill goes through; a discount above the limit needs approval.
    const small = await api('/api/pos/order', cshTok, { order: { id: orderId, total: 500, subtotal: 500, discount: 0, items: [{ menu_item_id: 'x', qty: 1, price: 500 }], order_number: 'L1', type: 'dine-in', status: 'pending', payment_method: 'cash', created_at: new Date().toISOString() } });
    check('a cashier bill without a discount is saved through the server', small.status === 200, `status ${small.status}`);
    const refused = await api('/api/pos/order', cshTok, { order: { id: discountOrderId, total: 900, subtotal: 1000, discount: 500, items: [], created_at: new Date().toISOString() } });
    check('a cashier discount above the limit without approval is refused', refused.status === 403, `status ${refused.status}`);
    const approval = await api('/api/theft/discount-approval', cshTok, { amount: 500, target: `orders/${discountOrderId}`, reason: 'Regular customer', approver_staff_id: staff.mgr, approver_pin: '4321' });
    check('the manager approves that discount', approval.status === 200 && !!approval.data.approval_id, `status ${approval.status}`);
    const approved = await api('/api/pos/order', cshTok, { order: { id: discountOrderId, total: 500, subtotal: 1000, discount: 500, discount_approval_id: approval.data.approval_id, items: [], created_at: new Date().toISOString() } });
    check('the same discount is saved with its approval', approved.status === 200, `status ${approved.status}`);

    // 3. The database refuses a cashier writing a bill directly (the server is the only path for staff bills).
    const direct = await rulesCreateOrder(cshTok, 'live-direct-' + tag, { owner_id: owner, total: 10, created_at: new Date().toISOString(), is_deleted: false });
    check('a cashier cannot write a bill straight to the database', direct === 403, `status ${direct}`);

    // 4. Voids: a restaurant needs a manager PIN.
    const noPin = await api('/api/theft/void', cshTok, { order_id: orderId, reason: 'Customer changed their mind' });
    check('a void without a manager PIN is refused at a restaurant', noPin.status === 400, `status ${noPin.status}`);
    const withPin = await api('/api/theft/void', cshTok, { order_id: orderId, reason: 'Customer changed their mind', approver_staff_id: staff.mgr, approver_pin: '4321' });
    check('a void with the manager PIN goes through', withPin.status === 200, `status ${withPin.status}`);

    // 5. Cash in and out: a manager PIN is needed at this outlet; then a shift opens once.
    const cashNoPin = await api('/api/theft/cash-entry', cshTok, { type: 'out', amount: 200, category: 'Tea', note: 'live' });
    check('cash out without a manager PIN is refused', cashNoPin.status === 400, `status ${cashNoPin.status}`);
    const cashPin = await api('/api/theft/cash-entry', cshTok, { type: 'out', amount: 200, category: 'Tea', note: 'live', approver_staff_id: staff.mgr, approver_pin: '4321' });
    check('cash out with the manager PIN is recorded', cashPin.status === 200, `status ${cashPin.status}`);
    const open1 = await api('/api/theft/shift-open', cshTok, { staff_id: staff.csh, pin: '1111', opening_cash: 500 });
    const open2 = await api('/api/theft/shift-open', cshTok, { staff_id: staff.csh, pin: '1111', opening_cash: 500 });
    check('the shift opens with the on-duty PIN, and not twice', open1.status === 200 && open2.status === 409, `${open1.status} then ${open2.status}`);

    // 6. The audit trail: written by the server, readable by the owner, not by a cashier.
    const logs = await db.collection('audit_logs').where('owner_id', '==', owner).get();
    const actions = new Set(logs.docs.map((d) => d.data().action_type));
    check('the server wrote the discount, void, cash and shift records', ['discount_applied', 'order_voided', 'cash_entry_recorded', 'shift_opened'].every((a) => actions.has(a)), [...actions].join(', '));
    const cshRead = await rulesRead(cshTok, owner, 'audit_logs');
    check('a cashier cannot read the audit log', cshRead.status === 403 || !cshRead.text.includes('"document"'), `status ${cshRead.status}`);

    // 7. Pause stops the outlet at once, in the database as well; restore brings it back.
    // The owner has never signed in here, so this also checks that a status set before the first sign-in holds.
    await api('/api/admin/account-control', adminTok, { uid: owner, action: 'pause', reason: 'live test' });
    const ownerPaused = (await idToken(await auth.createCustomToken(owner))).idToken;
    const pausedRead = await rulesRead(ownerPaused, owner, 'menu_items');
    check('a paused outlet cannot read its data', !pausedRead.text.includes('"document"'), `status ${pausedRead.status}`);
    await api('/api/admin/account-control', adminTok, { uid: owner, action: 'restore', reason: 'live test' });
    const ownerBack = (await idToken(await auth.createCustomToken(owner))).idToken;
    const backRead = await rulesRead(ownerBack, owner, 'menu_items');
    check('a restored outlet reads its data again', backRead.status === 200 && backRead.text.includes('"document"'), `status ${backRead.status}`);

    // 8. Three wrong manager PINs lock approvals (run last: it blocks the manager for five minutes).
    const wrong = [];
    for (let i = 0; i < 3; i++) wrong.push((await api('/api/theft/void', cshTok, { order_id: 'none', reason: 'Other', note: 'x', approver_staff_id: staff.mgr, approver_pin: '0000' })).status);
    check('three wrong PINs lock the approver on the third try', wrong[0] === 401 && wrong[1] === 401 && wrong[2] === 423, wrong.join(', '));

    // 9. Kick deletes permanently: refused for a wrong name, and the outlet is gone after the right name.
    const wrongName = await api('/api/admin/account-control', adminTok, { uid: owner, action: 'kick', reason: 'live test', confirm_name: 'not it' });
    check('kick refuses a wrong name', wrongName.status === 400, `status ${wrongName.status}`);
    const name = 'Live Test Restaurant ' + tag;
    const kicked = await api('/api/admin/account-control', adminTok, { uid: owner, action: 'kick', reason: 'live test', confirm_name: name });
    check('kick with the right name deletes the outlet', kicked.status === 200 && kicked.data.deleted === true, `status ${kicked.status}`);
    check('the outlet profile is gone from the database', !(await db.collection('users').doc(owner).get()).exists);
    made.users = made.users.filter((u) => u !== owner);
  } catch (e) {
    console.error('ERROR', e && e.message ? e.message : e);
    results.push({ name: 'run completed', ok: false });
  } finally {
    // Cleanup of everything this run created.
    for (const u of made.users) {
      await db.collection('users').doc(u).delete().catch(() => {});
      await auth.deleteUser(u).catch(() => {});
    }
    for (const s of made.staff) {
      await db.collection('staff').doc(s).delete().catch(() => {});
      await db.collection('pin_lockouts').doc(s).delete().catch(() => {});
      await auth.deleteUser('staff_' + s).catch(() => {});
    }
    for (const c of ['orders', 'menu_items', 'audit_logs', 'theft_alerts', 'cash_drawer', 'shift_sessions', 'shifts', 'discount_approvals', 'admin_audit']) {
      const field = c === 'admin_audit' ? 'target_uid' : 'owner_id';
      const snap = await db.collection(c).where(field, '==', owner).get().catch(() => null);
      if (snap) for (const d of snap.docs) await d.ref.delete();
    }
    for (const id of made.orders) await db.collection('orders').doc(id).delete().catch(() => {});
    await db.collection('orders').doc('live-direct-' + tag).delete().catch(() => {});
    for (const d of (await db.collection('admin_audit').where('actor_uid', '==', admin).get()).docs) await d.ref.delete();
    console.log('cleanup done');
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} of ${results.length} checks passed`);
  process.exitCode = failed.length ? 1 : 0;
}

main();
