import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import fs from 'node:fs';

// Firestore rules checks, run against the Firestore emulator:  npm run test:rules
// Each case states who tries what and whether the rules must allow it, so a rules change that opens a hole (or closes a
// path the app needs) shows up here. Edit it together with firestore.rules.
const RULES = process.env.RULES_PATH || 'firestore.rules';
const env = await initializeTestEnvironment({
  projectId: 'demo-vyapar',
  firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(':')[1] || 8080) },
});

const OWNER = 'ownerA', OTHER = 'ownerB';
let pass = 0, fail = 0;
const results = [];
async function t(name, expectOk, fn) {
  try {
    if (expectOk) await assertSucceeds(fn()); else await assertFails(fn());
    pass++; results.push(['PASS', name]);
  } catch (e) {
    fail++; results.push(['FAIL', name + ' :: ' + String(e.message).split('\n')[0].slice(0, 120)]);
  }
}

// Seed with rules disabled.
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'users', OWNER), { uid: OWNER, restaurant_name: 'A', role: 'owner', subscription_status: 'trial', subscription_current_end: '2026-01-01', upi_id: 'a@upi', gstin: 'G1' });
  await setDoc(doc(db, 'users', OTHER), { uid: OTHER, restaurant_name: 'B', role: 'owner' });
  await setDoc(doc(db, 'orders', 'o1'), { owner_id: OWNER, total: 100, status: 'pending', discount: 0, items: [], payment_method: 'cash' });
  await setDoc(doc(db, 'opening_balances', `${OTHER}_2026-12-01`), { owner_id: OTHER, amount: 500 });
  await setDoc(doc(db, 'loyalty', `${OTHER}_9876543210`), { owner_id: OTHER, points: 50, name: 'Victim' });
  await setDoc(doc(db, 'activity_days', `${OTHER}_2026-12-01`), { owner_id: OTHER, date: '2026-12-01' });
  await setDoc(doc(db, 'opening_balances', `${OWNER}_2026-12-01`), { owner_id: OWNER, amount: 100 });
  await setDoc(doc(db, 'loyalty', `${OWNER}_9000000000`), { owner_id: OWNER, points: 1 });
  await setDoc(doc(db, 'activity_days', `${OWNER}_2026-12-01`), { owner_id: OWNER, date: '2026-12-01' });
  await setDoc(doc(db, 'staff', 's1'), { owner_id: OWNER, name: 'Cash', role: 'cashier', active: true });
  await setDoc(doc(db, 'staff_links', 's1'), { owner_id: OWNER, login_code: 'code123' });
  await setDoc(doc(db, 'staff_pins', 's1'), { owner_id: OWNER, pin: 's1$aa$bb' });
  await setDoc(doc(db, 'public_outlets', OWNER), { owner_id: OWNER, name: 'A', upi_id: 'a@upi', gstin: 'G1', accepting_online: true });
});

const owner = env.authenticatedContext(OWNER, { email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const passwordOwner = env.authenticatedContext(OWNER, { email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
const anon = env.unauthenticatedContext().firestore();
const staffTok = (role) => env.authenticatedContext('staff_s1', { owner_id: OWNER, staff_id: 's1', role, name: 'S' }).firestore();
const cashier = staffTok('cashier'), manager = staffTok('manager'), kitchen = staffTok('kitchen');

// C1: no unauthenticated order/ticket creation
await t('anon cannot create qr_order order', false, () => setDoc(doc(anon, 'orders', 'fake1'), { owner_id: OWNER, source: 'qr_order', total: 1 }));
await t('anon cannot create qr_order kitchen ticket', false, () => setDoc(doc(anon, 'kitchen_tickets', 'kt1'), { owner_id: OWNER, source: 'qr_order' }));
await t('signed-in other user cannot create order for victim', false, () => setDoc(doc(env.authenticatedContext(OTHER).firestore(), 'orders', 'fake2'), { owner_id: OWNER, source: 'qr_order', total: 1 }));
await t('owner can still create own order', true, () => setDoc(doc(owner, 'orders', 'o2'), { owner_id: OWNER, total: 50, status: 'pending', discount: 0 }));
await t('password session cannot read an existing owner profile', false, () => getDoc(doc(passwordOwner, 'users', OWNER)));
await t('password session cannot create an order for an existing profile', false, () => setDoc(doc(passwordOwner, 'orders', 'password-order'), { owner_id: OWNER, total: 1, status: 'pending', discount: 0 }));
await t('owner can still create own kitchen ticket', true, () => setDoc(doc(owner, 'kitchen_tickets', 'kt2'), { owner_id: OWNER, source: 'pos' }));
await t('staff can still create kitchen ticket for own outlet', true, () => setDoc(doc(cashier, 'kitchen_tickets', 'kt3'), { owner_id: OWNER, source: 'pos' }));

// H4: orders
await t('kitchen staff can update order status (kitchen screen)', true, () => updateDoc(doc(kitchen, 'orders', 'o1'), { status: 'cooking' }));
await t('cashier cannot rewrite order total', false, () => updateDoc(doc(cashier, 'orders', 'o1'), { total: 0 }));
await t('cashier cannot rewrite order items', false, () => updateDoc(doc(cashier, 'orders', 'o1'), { items: [{ name: 'x' }] }));
await t('cashier cannot reassign order owner', false, () => updateDoc(doc(cashier, 'orders', 'o1'), { owner_id: OTHER }));
await t('cashier cannot delete order', false, () => deleteDoc(doc(cashier, 'orders', 'o1')));
await t('manager (staff session) cannot delete order', false, () => deleteDoc(doc(manager, 'orders', 'o1')));
await t('owner can update order total', true, () => updateDoc(doc(owner, 'orders', 'o1'), { total: 90 }));
await t('owner cannot reassign order to another outlet', false, () => updateDoc(doc(owner, 'orders', 'o1'), { owner_id: OTHER }));
await t('owner can delete order', true, () => deleteDoc(doc(owner, 'orders', 'o2')));

// H2: billing fields on users
await t('owner cannot push subscription_current_end', false, () => updateDoc(doc(owner, 'users', OWNER), { subscription_current_end: '2099-01-01' }));
await t('owner cannot set razorpay_subscription_id', false, () => updateDoc(doc(owner, 'users', OWNER), { razorpay_subscription_id: 'sub_other' }));
await t('owner cannot set last_paid_at', false, () => updateDoc(doc(owner, 'users', OWNER), { last_paid_at: 'x' }));
await t('owner cannot unfreeze via is_frozen', false, () => updateDoc(doc(owner, 'users', OWNER), { is_frozen: false }));
await t('owner cannot extend trial_extended_days', false, () => updateDoc(doc(owner, 'users', OWNER), { trial_extended_days: 999 }));
await t('owner cannot set plan (was already blocked)', false, () => updateDoc(doc(owner, 'users', OWNER), { plan: 'x' }));
await t('owner can still save invoice_prefix (settings)', true, () => updateDoc(doc(owner, 'users', OWNER), { invoice_prefix: 'INV' }));
await t('owner login bookkeeping merge still works', true, () => setDoc(doc(owner, 'users', OWNER), { last_login_at: 'now' }, { merge: true }));

// H3: cross-tenant takeover
for (const [col, id] of [['opening_balances', `${OTHER}_2026-12-01`], ['loyalty', `${OTHER}_9876543210`], ['activity_days', `${OTHER}_2026-12-01`]]) {
  await t(`attacker cannot take over ${col}`, false, () => updateDoc(doc(owner, col, id), { owner_id: OWNER }));
  await t(`attacker cannot merge-write victim ${col}`, false, () => setDoc(doc(owner, col, id), { owner_id: OWNER, points: 9999 }, { merge: true }));
}
await t('owner can update own opening_balances', true, () => setDoc(doc(owner, 'opening_balances', `${OWNER}_2026-12-01`), { owner_id: OWNER, amount: 200 }, { merge: true }));
await t('owner can update own loyalty (staff checkout path)', true, () => setDoc(doc(cashier, 'loyalty', `${OWNER}_9000000000`), { owner_id: OWNER, points: 5 }, { merge: true }));
await t('owner login activity merge still works', true, () => setDoc(doc(owner, 'activity_days', `${OWNER}_2026-12-01`), { owner_id: OWNER, date: '2026-12-01', last_seen_at: 'now' }, { merge: true }));
await t('owner can create new activity day', true, () => setDoc(doc(owner, 'activity_days', `${OWNER}_2026-12-02`), { owner_id: OWNER, date: '2026-12-02' }));
await t('owner can create new loyalty member', true, () => setDoc(doc(owner, 'loyalty', `${OWNER}_9111111111`), { owner_id: OWNER, points: 1 }));

// H1: staff writes
await t('manager cannot create owner-role staff', false, () => setDoc(doc(manager, 'staff', 'evil'), { owner_id: OWNER, name: 'Evil', role: 'owner', pin_hash: 'h', login_code: 'c', active: true }));
await t('manager cannot overwrite a PIN hash', false, () => updateDoc(doc(manager, 'staff', 's1'), { pin_hash: 'mine' }));
await t('manager cannot delete staff', false, () => deleteDoc(doc(manager, 'staff', 's1')));
await t('owner browser can no longer create staff (server only)', false, () => setDoc(doc(owner, 'staff', 's2'), { owner_id: OWNER, name: 'New', role: 'cashier', pin_hash: 'h', login_code: 'c', active: true }));
await t('owner browser can no longer reset a PIN directly', false, () => updateDoc(doc(owner, 'staff', 's2'), { pin_hash: 'h2' }));
await t('owner browser can no longer pause staff directly', false, () => updateDoc(doc(owner, 'staff', 's2'), { active: false }));
await t('staff can still read roster', true, () => getDoc(doc(cashier, 'staff', 's1')));
await t('owner can read staff login links', true, () => getDoc(doc(owner, 'staff_links', 's1')));
await t('cashier cannot read staff login links', false, () => getDoc(doc(cashier, 'staff_links', 's1')));
await t('manager cannot read staff login links', false, () => getDoc(doc(manager, 'staff_links', 's1')));
await t('other outlet cannot read staff login links', false, () => getDoc(doc(env.authenticatedContext(OTHER).firestore(), 'staff_links', 's1')));
await t('nobody can write staff login links', false, () => setDoc(doc(owner, 'staff_links', 's1'), { owner_id: OWNER, login_code: 'mine' }));
await t('owner cannot read PIN hashes', false, () => getDoc(doc(owner, 'staff_pins', 's1')));
await t('manager cannot read PIN hashes', false, () => getDoc(doc(manager, 'staff_pins', 's1')));
await t('cashier cannot read PIN hashes', false, () => getDoc(doc(cashier, 'staff_pins', 's1')));
await t('nobody can write PIN hashes', false, () => setDoc(doc(owner, 'staff_pins', 's1'), { owner_id: OWNER, pin: 'mine' }));
await t('staff roster list query returns no secrets fields to read', true, async () => { const d = await getDoc(doc(cashier, 'staff', 's1')); if (d.data().pin_hash !== undefined) throw new Error('secret on roster'); });

// H10: upi_id
await t('manager cannot change public upi_id', false, () => updateDoc(doc(manager, 'public_outlets', OWNER), { upi_id: 'evil@upi' }));
await t('manager cannot change public gstin', false, () => updateDoc(doc(manager, 'public_outlets', OWNER), { gstin: 'EVIL' }));
await t('manager cannot change users upi_id', false, () => updateDoc(doc(manager, 'users', OWNER), { upi_id: 'evil@upi' }));
await t('manager can change other public setting', true, () => updateDoc(doc(manager, 'public_outlets', OWNER), { accepting_online: false }));
await t('manager merge-save with unchanged upi_id works (settings page)', true, () => setDoc(doc(manager, 'public_outlets', OWNER), { accepting_online: true, upi_id: 'a@upi' }, { merge: true }));
await t('owner can change upi_id', true, () => updateDoc(doc(owner, 'public_outlets', OWNER), { upi_id: 'new@upi' }));
await t('owner can change users upi_id', true, () => updateDoc(doc(owner, 'users', OWNER), { upi_id: 'new@upi' }));

// H12: bootstrap super admin
const unverified = env.authenticatedContext('evil1', { email: 'sathveek12345@gmail.com', email_verified: false, firebase: { sign_in_provider: 'password' } }).firestore();
const unverifiedGoogle = env.authenticatedContext('evil2', { email: 'sathveek12345@gmail.com', email_verified: false, firebase: { sign_in_provider: 'google.com' } }).firestore();
const verifiedPassword = env.authenticatedContext('evil3', { email: 'sathveek12345@gmail.com', email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
const real = env.authenticatedContext('admin1', { email: 'sathveek12345@gmail.com', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
await t('unverified password account cannot self-grant super admin', false, () => setDoc(doc(unverified, 'users', 'evil1'), { uid: 'evil1', is_super_admin: true }));
await t('unverified google account cannot self-grant super admin', false, () => setDoc(doc(unverifiedGoogle, 'users', 'evil2'), { uid: 'evil2', is_super_admin: true }));
await t('verified password account cannot self-grant super admin', false, () => setDoc(doc(verifiedPassword, 'users', 'evil3'), { uid: 'evil3', is_super_admin: true }));
await t('verified google bootstrap admin still works', true, () => setDoc(doc(real, 'users', 'admin1'), { uid: 'admin1', is_super_admin: true }));

// Regression: ordinary owner basics + super admin
await t('new verified Google owner can create own profile', true, () => setDoc(doc(env.authenticatedContext('newowner', { email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore(), 'users', 'newowner'), { uid: 'newowner', restaurant_name: '', role: 'owner' }));
await t('verified password account cannot create owner profile', false, () => setDoc(doc(env.authenticatedContext('passwordowner', { email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore(), 'users', 'passwordowner'), { uid: 'passwordowner', restaurant_name: '', role: 'owner' }));
await t('unverified Google account cannot create owner profile', false, () => setDoc(doc(env.authenticatedContext('unverifiedowner', { email_verified: false, firebase: { sign_in_provider: 'google.com' } }).firestore(), 'users', 'unverifiedowner'), { uid: 'unverifiedowner', restaurant_name: '', role: 'owner' }));
await t('owner cannot create profile with billing keys', false, () => setDoc(doc(env.authenticatedContext('n2').firestore(), 'users', 'n2'), { uid: 'n2', subscription_current_end: '2099' }));
await t('owner cannot self-grant is_super_admin', false, () => updateDoc(doc(owner, 'users', OWNER), { is_super_admin: true }));
await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users', 'sa'), { uid: 'sa', is_super_admin: true }); });
const sa = env.authenticatedContext('sa', { email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const passwordSa = env.authenticatedContext('sa', { email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
await t('super admin can still toggle is_frozen', true, () => updateDoc(doc(sa, 'users', OWNER), { is_frozen: true }));
await t('password session cannot use an existing super-admin profile', false, () => updateDoc(doc(passwordSa, 'users', OWNER), { is_frozen: false }));
await t('super admin can still delete order', true, () => deleteDoc(doc(sa, 'orders', 'o1')));
await t('super admin can still edit staff', true, () => updateDoc(doc(sa, 'staff', 's1'), { active: false }));


// Step 4: refunds are written by the server only
await t('owner browser cannot write a return directly', false, () => setDoc(doc(owner, 'returns', 'r1'), { owner_id: OWNER, total: 9999, lines: [] }));
await t('cashier browser cannot write a return directly', false, () => setDoc(doc(cashier, 'returns', 'r2'), { owner_id: OWNER, total: 9999, lines: [] }));
await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'returns', 'r9'), { owner_id: OWNER, total: 5, lines: [] }); });
await t('owner can read own returns', true, () => getDoc(doc(owner, 'returns', 'r9')));
await t('other outlet cannot read these returns', false, () => getDoc(doc(env.authenticatedContext(OTHER).firestore(), 'returns', 'r9')));
await t('nobody can edit or delete a return', false, () => updateDoc(doc(owner, 'returns', 'r9'), { total: 0 }));
await t('nobody can delete a return', false, () => deleteDoc(doc(owner, 'returns', 'r9')));
await t('staff checkout still writes auto cash sale entry', true, () => setDoc(doc(cashier, 'cash_drawer', 'cd-1'), { owner_id: OWNER, type: 'in', amount: 10, source: 'auto', category: 'Cash Sales', order_id: 'o1', note: 'x', date: 'now' }));
await t('staff cannot write a cash-out entry (voids and refunds are server only)', false, () => setDoc(doc(cashier, 'cash_drawer', 'cd-2'), { owner_id: OWNER, type: 'out', amount: 10, source: 'auto', category: 'Refund', note: 'x', date: 'now' }));


// Step 5: public receipts use random ids
const RID = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
await t('owner can create a receipt under a random 128-bit id', true, () => setDoc(doc(owner, 'receipts', RID), { owner_id: OWNER, total: 10, items: [] }));
await t('staff checkout can create a receipt under a random id', true, () => setDoc(doc(cashier, 'receipts', 'b' + RID.slice(1)), { owner_id: OWNER, total: 10, items: [] }));
await t('a receipt cannot be created under the short order-number id', false, () => setDoc(doc(owner, 'receipts', '2958453'), { owner_id: OWNER, total: 10, items: [] }));
await t('a receipt cannot be created under an id that is not 32 lowercase hex', false, () => setDoc(doc(owner, 'receipts', 'A1B2C3D4E5F60718293A4B5C6D7E8F90'), { owner_id: OWNER, total: 10, items: [] }));
await t('a receipt cannot be created under a longer id', false, () => setDoc(doc(owner, 'receipts', RID + 'ab'), { owner_id: OWNER, total: 10, items: [] }));
await t('a stranger cannot create a receipt', false, () => setDoc(doc(anon, 'receipts', 'c' + RID.slice(1)), { owner_id: OWNER, total: 10, items: [] }));
await t('another outlet cannot create a receipt for this outlet', false, () => setDoc(doc(env.authenticatedContext(OTHER).firestore(), 'receipts', 'd' + RID.slice(1)), { owner_id: OWNER, total: 10, items: [] }));
await t('anyone with the link can read that one receipt', true, () => getDoc(doc(anon, 'receipts', RID)));
await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'receipts', '2958453'), { owner_id: OWNER, total: 5, items: [] }); });
await t('old short-id receipts stay readable so links already sent keep working', true, () => getDoc(doc(anon, 'receipts', '2958453')));
await t('another outlet cannot change a receipt', false, () => updateDoc(doc(env.authenticatedContext(OTHER).firestore(), 'receipts', RID), { total: 1 }));
await t('the owner can still update their receipt', true, () => updateDoc(doc(owner, 'receipts', RID), { payment_method: 'upi' }));


// Closing the last public read, stock for staff, and the customer payment ledger
await env.withSecurityRulesDisabled(async (ctx) => {
  const d = ctx.firestore();
  await setDoc(doc(d, 'table_sessions', `${OWNER}_7`), { restaurant_id: OWNER, table_number: 7, status: 'active', orders: [], subtotal: 0 });
  await setDoc(doc(d, 'menu_items', 'dish1'), { owner_id: OWNER, name: 'Dish', price: 100, stock: 5, track_stock: true });
  await setDoc(doc(d, 'due_payments', 'dp1'), { owner_id: OWNER, customer_id: 'c1', amount: 10, method: 'cash' });
});
await t('a stranger cannot read a table session by guessing its id', false, () => getDoc(doc(anon, 'table_sessions', `${OWNER}_7`)));
await t('another outlet cannot read this outlet table session', false, () => getDoc(doc(env.authenticatedContext(OTHER).firestore(), 'table_sessions', `${OWNER}_7`)));
await t('nobody can list table sessions anonymously', false, async () => { const { getDocs, collection } = await import('firebase/firestore'); return getDocs(collection(anon, 'table_sessions')); });
await t('the owner reads their own table session', true, () => getDoc(doc(owner, 'table_sessions', `${OWNER}_7`)));
await t('staff read their outlet table session', true, () => getDoc(doc(cashier, 'table_sessions', `${OWNER}_7`)));
await t('a cashier can lower a dish stock when a bill is saved', true, () => updateDoc(doc(cashier, 'menu_items', 'dish1'), { stock: 4 }));
await t('a cashier cannot change a dish price', false, () => updateDoc(doc(cashier, 'menu_items', 'dish1'), { price: 1 }));
await t('a cashier cannot change stock together with the price', false, () => updateDoc(doc(cashier, 'menu_items', 'dish1'), { stock: 4, price: 1 }));
await t('a cashier cannot switch a dish off', false, () => updateDoc(doc(cashier, 'menu_items', 'dish1'), { is_available: false }));
await t('a manager can still edit a dish', true, () => updateDoc(doc(manager, 'menu_items', 'dish1'), { price: 120 }));
await t('another outlet cannot change this dish stock', false, () => updateDoc(doc(env.authenticatedContext(OTHER).firestore(), 'menu_items', 'dish1'), { stock: 0 }));
await t('the owner cannot write a customer payment record from the browser', false, () => setDoc(doc(owner, 'due_payments', 'dp2'), { owner_id: OWNER, customer_id: 'c1', amount: 999 }));
await t('a cashier cannot write a customer payment record from the browser', false, () => setDoc(doc(cashier, 'due_payments', 'dp3'), { owner_id: OWNER, customer_id: 'c1', amount: 999 }));
await t('the owner reads their customer payments', true, () => getDoc(doc(owner, 'due_payments', 'dp1')));
await t('another outlet cannot read these customer payments', false, () => getDoc(doc(env.authenticatedContext(OTHER).firestore(), 'due_payments', 'dp1')));
await t('nobody edits or deletes a customer payment', false, () => updateDoc(doc(owner, 'due_payments', 'dp1'), { amount: 1 }));
await t('nobody deletes a customer payment', false, () => deleteDoc(doc(owner, 'due_payments', 'dp1')));
await t('staff can still save a stock log entry', true, () => setDoc(doc(cashier, 'stock_logs', 'sl1'), { owner_id: OWNER, logged_by: 'Cash', source: 'Item Stock page', items: [], date: 'now' }));

for (const [s, n] of results) console.log(s, n);
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
