// Live check of the default menu: a new outlet with no menu gets the sample once, it stays steady (no flicker),
// the owner's own menu is never replaced, and the menu shows on the menu dashboard.
// Creates a throwaway outlet and deletes everything it created.
//
// Run:  npm run test:menu
import fs from 'node:fs';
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
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, 'menu-' + Date.now());
const db = getFirestore(app);
const auth = getAuth(app);

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}
async function signIn(page, token) {
  await page.evaluate(async ({ cfg, tok }) => {
    const appMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
    const authMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
    const fbApp = appMod.initializeApp(cfg);
    await authMod.signInWithCustomToken(authMod.getAuth(fbApp), tok);
  }, { cfg: webConfig, tok: token });
}
const countItems = async (owner) => (await db.collection('menu_items').where('owner_id', '==', owner).get()).size;

async function main() {
  const tag = crypto.randomBytes(4).toString('hex');
  const owner = 'menu-test-' + tag;
  const made = { users: [owner] };
  const browser = await chromium.launch({ headless: true });
  try {
    await db.collection('users').doc(owner).set({
      uid: owner, owner_name: 'Menu Test', email: owner + '@example.invalid', phone: '9999900011',
      restaurant_name: 'Menu Test Restaurant ' + tag, business_type: 'Restaurant', address: 'Test Road, Chennai 600001',
      state: 'Tamil Nadu', fssai_no: '12345678901234', order_types: ['dine_in'], table_count: 2,
      upi_id: 'menu@okaxis', default_paper_width: '80mm', is_test: true,
      trial_started_at: new Date().toISOString(), trial_ends_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    });
    const page = await (await browser.newContext()).newPage();
        page.on('console', (m) => { if (['warning','error'].includes(m.type())) console.log('PAGE', m.type(), m.text().slice(0,220)); });
    await page.goto(`${BASE}/onboarding`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);
    await signIn(page, await auth.createCustomToken(owner));
    await page.goto(`${BASE}/menu-dashboard`, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // A new outlet gets the sample automatically, once.
    let n = 0;
    for (let i = 0; i < 20 && n === 0; i++) { await page.waitForTimeout(1500); n = await countItems(owner); }
    const initial = n;
    check('a new outlet with no menu gets the sample menu', initial > 0, `${initial} items`);
    await page.waitForTimeout(8000);
    check('a fresh load of the menu page stays on the menu page', new URL(page.url()).pathname.startsWith('/menu-dashboard'), new URL(page.url()).pathname);
    await page.waitForTimeout(3000);
    // The menu page can bounce to the dashboard while the sign-in settles; open it again if so.
    if (!new URL(page.url()).pathname.startsWith('/menu-dashboard')) {
      // Open it the way the owner does: from the sidebar, once the workspace has settled.
      await page.waitForURL(/\/dashboard/, { timeout: 20000 }).catch(() => {});
      await page.getByRole('link', { name: 'Menu Dashboard' }).first().click().catch(() => {});
      await page.waitForURL(/\/menu-dashboard/, { timeout: 20000 }).catch(() => {});
    }
    console.log('menu page address:', new URL(page.url()).pathname);
    check('the sample menu shows on the menu dashboard', await page.getByText('Chicken Fried Rice').first().isVisible({ timeout: 15000 }).catch(() => false));

    // It stays steady: no flicker, no duplicates, no second copy.
    await page.waitForTimeout(12000);
    const steady = await countItems(owner);
    check('the menu stays steady after loading', steady === initial, `${initial} then ${steady}`);

    // Loading the sample again does not duplicate it.
    const loadBtn = page.getByRole('button', { name: /Load Sample Menu|Load Demo Items/ }).first();
    if (await loadBtn.isVisible().catch(() => false)) {
      await loadBtn.click();
      await page.waitForTimeout(8000);
      check('loading the sample again does not duplicate it', (await countItems(owner)) === steady);
    }

    // The owner's own menu is never replaced by the sample: delete everything, and it stays empty.
    const batch = db.batch();
    for (const d of (await db.collection('menu_items').where('owner_id', '==', owner).get()).docs) batch.delete(d.ref);
    await batch.commit();
    await page.waitForTimeout(12000);
    check('a menu the owner emptied is not refilled with the sample', (await countItems(owner)) === 0);
    const flag = (await db.collection('users').doc(owner).get()).data()?.menu_seeded;
    check('the menu is marked as the owner\'s after they change it', flag === true);
  } catch (e) {
    console.error('ERROR', e && e.message ? e.message : e);
    results.push({ name: 'run completed', ok: false });
  } finally {
    await browser.close();
    for (const c of ['menu_items', 'menu_categories']) {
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
