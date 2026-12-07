// Browser checks of the key screens on the deployed site: a cashier's shift, staff meal and cash drop, the owner's
// staff and Theft Control pages. Creates a throwaway restaurant outlet and deletes everything it created.
//
// Run:  npm run test:screens
// Needs the same environment as test:live (FIREBASE_SERVICE_ACCOUNT_JSON, NEXT_PUBLIC_FIREBASE_*). Optional: LIVE_BASE_URL.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { chromium } from 'playwright';

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
}
const need = ['FIREBASE_SERVICE_ACCOUNT_JSON', 'NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_APP_ID'];
const missing = need.filter((k) => !process.env[k]);
if (missing.length) {
  console.error('Missing environment: ' + missing.join(', '));
  process.exit(2);
}

const BASE = process.env.LIVE_BASE_URL || 'https://bill-nexa-software.vercel.app';
const webConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, 'screens-' + Date.now());
const db = getFirestore(app);
const auth = getAuth(app);

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}
const pinHash = (owner, pin) => crypto.createHash('sha256').update(`${owner}:${pin}`).digest('hex');
const dayKey = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

async function signIn(page, token) {
  await page.evaluate(async ({ cfg, tok }) => {
    const appMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
    const authMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
    const fbApp = appMod.initializeApp(cfg);
    await authMod.signInWithCustomToken(authMod.getAuth(fbApp), tok);
  }, { cfg: webConfig, tok: token });
}
async function keys(scope, digits) {
  for (const d of digits) await scope.getByRole('button', { name: d, exact: true }).first().click();
}

async function main() {
  const tag = crypto.randomBytes(4).toString('hex');
  const owner = 'screens-owner-' + tag;
  const ids = { mgr: 'scr-mgr-' + tag, csh: 'scr-csh-' + tag, own: 'scr-own-' + tag };
  const codes = { csh: crypto.randomBytes(12).toString('hex').slice(0, 20) };
  const made = { users: [owner], staff: Object.values(ids) };
  const browser = await chromium.launch({ headless: true });
  try {
    await db.collection('users').doc(owner).set({
      uid: owner, owner_name: 'Screens Test', email: owner + '@example.invalid', phone: '9999900010',
      restaurant_name: 'Screens Test Restaurant ' + tag, business_type: 'Restaurant', address: 'Test Road, Chennai 600001',
      state: 'Tamil Nadu', fssai_no: '12345678901234', order_types: ['dine_in'], table_count: 2,
      upi_id: 'screens@okaxis', default_paper_width: '80mm', discount_limit: 100, is_test: true,
      trial_started_at: new Date().toISOString(), trial_ends_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    });
    await db.collection('staff').doc(ids.mgr).set({ owner_id: owner, name: 'Test Manager', role: 'manager', pin_hash: pinHash(owner, '4321'), login_code: crypto.randomBytes(12).toString('hex').slice(0, 20), active: true, is_test: true });
    await db.collection('staff').doc(ids.csh).set({ owner_id: owner, name: 'Test Cashier', role: 'cashier', pin_hash: pinHash(owner, '1111'), login_code: codes.csh, active: true, is_test: true });
    await db.collection('staff').doc(ids.own).set({ owner_id: owner, name: 'Test Owner', role: 'owner', pin_hash: pinHash(owner, '9999'), login_code: crypto.randomBytes(12).toString('hex').slice(0, 20), active: true, is_test: true });

    // ---- Cashier: the real login link and keypad, then shift, staff meal and cash drop ----
    const cashierCtx = await browser.newContext();
    const c = await cashierCtx.newPage();
    await c.goto(`${BASE}/staff/${codes.csh}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await c.waitForTimeout(2000);
    await keys(c, '1111');
    await c.waitForURL(/\/place-order/, { timeout: 60000 }).catch(() => {});
    check('cashier signs in with the login link and PIN', /\/place-order/.test(c.url()), c.url());

    await c.goto(`${BASE}/cash-drawer`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await c.waitForTimeout(4000);
    const openBtn = c.getByRole('button', { name: /Open today/i });
    if (await openBtn.isVisible().catch(() => false)) {
      await openBtn.click();
      await c.getByRole('dialog').waitFor({ timeout: 15000 });
      await c.locator('#shift-staff').selectOption(ids.csh);
      await c.getByLabel('Count by notes and coins').uncheck();
      await c.locator('#shift-manual').fill('500');
      await c.getByRole('button', { name: 'Open shift' }).click();
      await c.getByRole('dialog').waitFor({ timeout: 15000 });
      await keys(c.getByRole('dialog'), '1111');
      await c.getByLabel('Submit PIN').click();
    }
    check('the shift opens and the status bar shows it', await c.getByText('Shift Active').waitFor({ timeout: 20000 }).then(() => true).catch(() => false));

    const mealBtn = c.getByRole('button', { name: 'Staff meal', exact: true });
    await mealBtn.click();
    await c.getByLabel('What was served').fill('2 thalis');
    await c.getByLabel('Value (₹)').fill('150');
    await c.getByRole('button', { name: 'Record', exact: true }).click();
    await c.getByRole('dialog').waitFor({ timeout: 10000 });
    await c.locator('#manager-pin-approver').selectOption(ids.mgr);
    await keys(c.getByRole('dialog'), '4321');
    await c.getByRole('button', { name: 'Approve and record' }).click();
    check('a staff meal is recorded after the manager PIN', await c.getByText(/Staff meal of ₹150 recorded/).waitFor({ timeout: 15000 }).then(() => true).catch(() => false));

    await c.getByRole('button', { name: 'Cash drop', exact: true }).click();
    await c.locator('#drop-amount').fill('200');
    await c.locator('#drop-reason').selectOption('Drawer too full');
    await c.getByRole('button', { name: 'Continue' }).click();
    check('a cash drop asks for a manager PIN', await c.getByText('Manager approval for cash drop').waitFor({ timeout: 10000 }).then(() => true).catch(() => false));

    await c.goto(`${BASE}/theft-control`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await c.waitForTimeout(4000);
    check('a cashier is refused the Theft Control page', await c.getByText('Not open to your role').isVisible().catch(() => false));
    await cashierCtx.close();

    // ---- Owner: staff, alerts, audit log and Theft Control ----
    const ownerCtx = await browser.newContext();
    const o = await ownerCtx.newPage();
    await o.goto(`${BASE}/onboarding`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await o.waitForTimeout(2000);
    await signIn(o, (await auth.createCustomToken(owner)));
    // The outlet has staff, so the owner's workspace starts with "who is working". The app keeps the chosen person in
    // session storage; the owner's own record is chosen there (the same state the name-and-PIN step produces).
    await o.evaluate((s) => sessionStorage.setItem('hfc_active_staff', JSON.stringify(s)), { id: ids.own, owner_id: owner, name: 'Test Owner', role: 'owner', active: true });
    await o.goto(`${BASE}/staff-access`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await o.waitForTimeout(5000);
    check('the owner opens Staff & Security', await o.getByText('Staff & Security').first().isVisible().catch(() => false));
    await o.getByRole('button', { name: 'Roles & Permissions' }).click();
    await o.getByRole('button', { name: 'Alert Settings' }).click();
    check('the owner sees Alert settings', await o.getByText('Alert settings').first().isVisible().catch(() => false));
    await o.getByRole('button', { name: 'Audit Log' }).click();
    check('the owner sees the audit log with CSV export', await o.getByRole('button', { name: 'Export to CSV' }).isVisible().catch(() => false));

    await o.goto(`${BASE}/theft-control`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await o.waitForTimeout(5000);
    check('the owner opens Theft Control', await o.getByText('Theft Control Center').isVisible().catch(() => false));
    await o.screenshot({ path: path.join(os.tmpdir(), 'live-theft-control.png') }).catch(() => {});
    await ownerCtx.close();
  } catch (e) {
    console.error('ERROR', e && e.message ? e.message : e);
    results.push({ name: 'run completed', ok: false });
  } finally {
    await browser.close();
    for (const id of made.staff) {
      await db.collection('pin_lockouts').doc(id).delete().catch(() => {});
      await auth.deleteUser('staff_' + id).catch(() => {});
      await db.collection('staff').doc(id).delete().catch(() => {});
    }
    for (const c of ['orders', 'menu_items', 'audit_logs', 'theft_alerts', 'cash_drawer', 'shift_sessions', 'shifts', 'staff_meals', 'discount_approvals', 'shift_approvals', 'activity_days']) {
      for (const d of (await db.collection(c).where('owner_id', '==', owner).get()).docs) await d.ref.delete();
    }
    await db.collection('users').doc(owner).delete().catch(() => {});
    await auth.deleteUser(owner).catch(() => {});
    console.log('cleanup done');
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} of ${results.length} checks passed`);
  process.exitCode = failed.length ? 1 : 0;
}

main();
