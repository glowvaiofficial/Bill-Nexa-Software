// Screenshots of the real app for the public website. Creates a demo outlet ("Glow Kitchen") with sample
// data, signs in as its owner, captures each screen at a fixed evening time, saves them as WebP under
// public/site/shots, and deletes everything it created, whether or not the captures succeed.
//
// Run:  npx next build && npx next start -p 3100   (in another terminal)
//       npm run shots
// Needs the same environment as test:live (FIREBASE_SERVICE_ACCOUNT_JSON, NEXT_PUBLIC_FIREBASE_*).
// Optional: SHOTS_BASE_URL (default http://localhost:3100), SHOTS_ONLY=pos,kitchen (capture only these).
// If a run is killed before it cleans up: node scripts/site-shots.mjs --cleanup <uid>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldPath } from 'firebase-admin/firestore';
import { chromium } from 'playwright';
import sharp from 'sharp';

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

const BASE = process.env.SHOTS_BASE_URL || 'http://localhost:3100';
const ONLY = (process.env.SHOTS_ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
const OUT = path.join('public', 'site', 'shots');
const webConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, 'shots-' + Date.now());
const db = getFirestore(app);
const auth = getAuth(app);

// ---------- Cleanup: the same collections the admin panel's permanent delete clears ----------
const OWNER_COLLECTIONS = [
  'menu_items', 'menu_categories', 'floor_tables', 'shifts', 'shift_logs', 'orders', 'kitchen_tickets', 'products',
  'loyalty', 'coupons', 'cash_drawer', 'customers', 'voids', 'batches', 'staff', 'raw_materials', 'expenses',
  'employees', 'audit_logs', 'theft_alerts', 'shift_sessions', 'shift_approvals', 'discount_approvals',
  'staff_meals', 'stock_logs', 'purchases', 'suppliers', 'returns', 'campaigns', 'receipts', 'activity_days',
];
async function deleteQuery(q) {
  let total = 0;
  for (;;) {
    const snap = await q.limit(400).get();
    if (snap.empty) break;
    const batch = db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    total += snap.size;
    if (snap.size < 400) break;
  }
  return total;
}
async function cleanup(uid) {
  if (!uid.startsWith('demo-shots-')) throw new Error('Refusing to clean up an account that is not a demo outlet: ' + uid);
  const staff = await db.collection('staff').where('owner_id', '==', uid).get();
  let n = 0;
  for (const c of OWNER_COLLECTIONS) n += await deleteQuery(db.collection(c).where('owner_id', '==', uid));
  n += await deleteQuery(db.collection('table_sessions').where('restaurant_id', '==', uid));
  for (const c of ['opening_balances', 'counters']) {
    n += await deleteQuery(db.collection(c).where(FieldPath.documentId(), '>=', uid + '_').where(FieldPath.documentId(), '<', uid + '_'));
  }
  await db.collection('stock_state').doc(uid).delete().catch(() => undefined);
  await db.collection('public_outlets').doc(uid).delete().catch(() => undefined);
  for (const d of staff.docs) {
    await db.collection('pin_lockouts').doc(d.id).delete().catch(() => undefined);
    await auth.deleteUser('staff_' + d.id).catch(() => undefined);
  }
  await db.collection('users').doc(uid).delete();
  await auth.deleteUser(uid).catch(() => undefined);
  return n;
}

if (process.argv[2] === '--cleanup') {
  const uid = process.argv[3] || '';
  console.log(`Removed ${await cleanup(uid)} records for ${uid}.`);
  process.exit(0);
}

// ---------- Time: every screen is captured as if it were 8:15 pm yesterday (IST), mid dinner service ----------
const IST = 5.5 * 3600_000;
const istDay = (offset) => new Date(Date.now() + IST + offset * 86_400_000).toISOString().slice(0, 10);
const SHOT_DAY = istDay(-1);
const at = (day, hh, mm) => new Date(`${day}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+05:30`).toISOString();
const SHOT_TIME = new Date(at(SHOT_DAY, 20, 15));
const dayBefore = (n) => new Date(new Date(`${SHOT_DAY}T12:00:00+05:30`).getTime() - n * 86_400_000).toISOString().slice(0, 10);
const minutesBefore = (m) => new Date(SHOT_TIME.getTime() - m * 60_000).toISOString();

// A small seeded random generator, so every run produces the same outlet.
let randState = 20261026;
const rand = () => ((randState = (randState * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (list) => list[Math.floor(rand() * list.length)];
const between = (a, b) => a + Math.floor(rand() * (b - a + 1));

// ---------- The demo outlet ----------
const tag = crypto.randomBytes(4).toString('hex');
const uid = 'demo-shots-' + tag;
const id = (kind, n) => `${uid}_${kind}${n}`;
const pinHash = (pin) => crypto.createHash('sha256').update(`${uid}:${pin}`).digest('hex');

const CATEGORIES = ['Tiffins', 'Biryani', 'Starters', 'Curries & Breads', 'Chinese', 'Beverages', 'Desserts'];
// [category index, name, full price, half price or null, station, stock]
const MENU = [
  [0, 'Idli (2 pcs)', 40, null], [0, 'Masala Dosa', 70, null], [0, 'Plain Dosa', 50, null], [0, 'Onion Uttapam', 80, null],
  [0, 'Pesarattu Upma', 85, null], [0, 'Medu Vada (2 pcs)', 45, null], [0, 'Poori Curry', 60, null],
  [1, 'Chicken Dum Biryani', 260, 150], [1, 'Mutton Biryani', 340, 190, 'kitchen', 9], [1, 'Veg Biryani', 200, 120],
  [1, 'Paneer Biryani', 230, 130], [1, 'Egg Biryani', 210, 120],
  [2, 'Chicken 65', 280, 160], [2, 'Apollo Fish', 320, 180, 'kitchen', 6], [2, 'Chilli Paneer', 240, 140],
  [2, 'Gobi Manchurian', 190, 110], [2, 'Chilli Chicken', 280, 160],
  [3, 'Andhra Veg Meals', 160, null], [3, 'Chicken Curry', 240, 140], [3, 'Paneer Butter Masala', 230, 130],
  [3, 'Dal Tadka', 150, null], [3, 'Butter Naan', 45, null], [3, 'Tandoori Roti', 30, null],
  [4, 'Veg Fried Rice', 180, 100], [4, 'Chicken Fried Rice', 220, 120], [4, 'Veg Noodles', 170, 95], [4, 'Schezwan Noodles', 200, 110],
  [5, 'Filter Coffee', 30, null, 'bar'], [5, 'Masala Chai', 25, null, 'bar'], [5, 'Fresh Lime Soda', 60, null, 'bar'],
  [5, 'Mango Lassi', 80, null, 'bar'], [5, 'Sweet Lassi', 70, null, 'bar'], [5, 'Soft Drink (750 ml)', 50, null, 'bar'],
  [6, 'Double Ka Meetha', 90, null, 'kitchen', 14], [6, 'Gulab Jamun (2 pcs)', 60, null], [6, 'Ice Cream Scoop', 70, null],
];
const ITEMS = MENU.map(([c, name, price, half, station, stock], i) => ({
  id: id('m', i + 1), owner_id: uid, category_id: id('c', c + 1), menu_card: 'Main Menu', name, price,
  half_price: half, is_available: true, stock: stock ?? 50, track_stock: stock != null, station: station || 'kitchen',
}));
const byName = Object.fromEntries(ITEMS.map((m) => [m.name, m]));

const STAFF = [
  { key: 'owner', name: 'Ravi Kumar', role: 'owner', pin: '9999' },
  { key: 'mgr', name: 'Kiran', role: 'manager', pin: '4321' },
  { key: 'csh', name: 'Sravani', role: 'cashier', pin: '1111' },
  { key: 'wtr', name: 'Ramesh', role: 'waiter', pin: '2222' },
  { key: 'ktn', name: 'Basha', role: 'kitchen', pin: '3333' },
].map((s, i) => ({ ...s, id: `${uid}-staff${i + 1}`, code: crypto.randomBytes(12).toString('hex').slice(0, 20) }));
const S = Object.fromEntries(STAFF.map((s) => [s.key, s]));

const GUESTS = [
  ['Anjali', '9100000101'], ['Prakash', '9100000102'], ['Meena', '9100000103'], ['Suresh', '9100000104'],
  ['Divya', '9100000105'], ['Harsha', '9100000106'], ['Lakshmi', '9100000107'], ['Vamsi', '9100000108'],
  ['Pooja', '9100000109'], ['Naveen', '9100000110'], ['Keerthi', '9100000111'], ['Rahul', '9100000112'],
];

function lineFor(item, qty, half) {
  const price = half && item.half_price != null ? item.half_price : item.price;
  // Named the way the billing screen names them: the portion label in brackets.
  const label = half ? '1 Person' : item.half_price != null ? '2 Persons' : '1 Person';
  return { menu_item_id: item.id, item_name: `${item.name} (${label})`, qty, price, variant: half ? 'half' : 'full' };
}
function basket(hour) {
  const pool = hour < 11 ? [0] : hour < 16 ? [1, 2, 3, 4, 5] : [1, 1, 2, 3, 4, 5, 6];
  const lines = [];
  const count = between(1, hour < 11 ? 3 : 4);
  for (let i = 0; i < count; i++) {
    const cat = pick(pool);
    const choices = ITEMS.filter((m) => m.category_id === id('c', cat + 1));
    const item = pick(choices);
    if (lines.some((l) => l.menu_item_id === item.id)) continue;
    lines.push(lineFor(item, between(1, cat === 5 ? 3 : 2), item.half_price != null && rand() < 0.3));
  }
  if (hour >= 11 && rand() < 0.6) lines.push(lineFor(byName[pick(['Soft Drink (750 ml)', 'Fresh Lime Soda', 'Sweet Lassi'])], between(1, 2), false));
  return lines;
}

let invoiceSeq = 0;
const orders = [];
function addOrder({ when, type, method, status = 'completed', lines, table = null, staff = S.csh, guest = null, extra = {} }) {
  invoiceSeq += 1;
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const discount = extra.discount || 0;
  const tax = Math.round(subtotal * 5) / 100;
  const cgst = Math.round((tax / 2) * 100) / 100;
  const n = orders.length + 1;
  const order = {
    id: `ord-${tag}-${n}`, owner_id: uid, order_number: `#${String(4100 + n)}${String(between(100, 999))}`,
    invoice_seq: invoiceSeq, invoice_no: `DK-${String(invoiceSeq).padStart(5, '0')}`, tax_rate: 5, cgst, sgst: Math.round((tax - cgst) * 100) / 100,
    table_id: table ? id('t', table) : null, table_number: table, type, status, payment_method: method,
    total: Math.round((subtotal + tax - discount) * 100) / 100, tax, discount, extra_charges: 0, tips: 0,
    billed_by: staff.id, billed_by_name: staff.name, taken_by: type === 'dine-in' ? S.wtr.name : staff.name,
    customer_name: guest ? guest[0] : 'Walk-in Guest', customer_phone: guest ? guest[1] : '',
    created_at: when, items: lines.map((l, i) => ({ id: `oi-${n}-${i}`, ...l })), points_redeemed: 0, print_count: 1,
    ...extra,
  };
  orders.push(order);
  return order;
}

function buildOrders() {
  // Thirteen days of history, busier at the weekend.
  for (let d = 13; d >= 1; d--) {
    const day = dayBefore(d);
    const weekend = [0, 6].includes(new Date(`${day}T12:00:00+05:30`).getUTCDay());
    const count = between(weekend ? 30 : 20, weekend ? 38 : 28);
    for (let i = 0; i < count; i++) {
      const hour = pick([8, 8, 9, 10, 12, 13, 13, 14, 15, 19, 20, 20, 21, 21, 22]);
      const type = pick(['dine-in', 'dine-in', 'dine-in', 'takeaway', 'takeaway', 'delivery']);
      addOrder({
        when: at(day, hour, between(0, 59)), type, method: pick(['upi', 'upi', 'upi', 'cash', 'cash', 'card', 'due']),
        lines: basket(hour), table: type === 'dine-in' ? between(1, 12) : null, staff: pick([S.csh, S.csh, S.mgr]),
        guest: rand() < 0.35 ? pick(GUESTS) : null,
      });
    }
  }
  // The shot day, up to 8:15 pm.
  const times = [[7, 50], [8, 5], [8, 20], [8, 40], [9, 2], [9, 25], [10, 10], [12, 35], [12, 50], [13, 5], [13, 18], [13, 40], [14, 2], [14, 30], [15, 10], [17, 45], [18, 30], [19, 5], [19, 20], [19, 31], [19, 42]];
  times.forEach(([h, m], i) => {
    const type = h < 11 ? pick(['dine-in', 'takeaway']) : pick(['dine-in', 'dine-in', 'takeaway', 'delivery']);
    addOrder({
      when: at(SHOT_DAY, h, m), type, method: pick(['upi', 'upi', 'cash', 'cash', 'card']),
      lines: basket(h), table: type === 'dine-in' ? [1, 3, 5, 6, 8, 10, 11, 12][i % 8] : null, staff: i % 3 ? S.csh : S.mgr,
      guest: rand() < 0.4 ? pick(GUESTS) : null,
      extra: i === 9 ? { discount: 50, coupon_code: 'FLAT50' } : {},
    });
  });
  // Zomato and Swiggy orders entered at the counter.
  [['Zomato', '7184420931', 13, 22, 25], ['Swiggy', '5521846673', 14, 10, 22], ['Zomato', '7184459310', 19, 12, 25], ['Swiggy', '5521902218', 19, 48, 22]].forEach(([platform, ext, h, m, pct]) => {
    addOrder({
      when: at(SHOT_DAY, h, m), type: 'delivery', method: 'upi', lines: basket(h), staff: S.csh,
      status: h === 19 && m === 48 ? 'cooking' : 'completed',
      extra: { source: 'aggregator', platform, external_id: ext, commission_pct: pct, payment_details: `${platform} prepaid`, order_number: `#${platform.slice(0, 2).toUpperCase()}-${ext.slice(-5)}` },
    });
  });
  // Open orders at 8:15 pm: these are on the kitchen screen and the ongoing orders list.
  const open = [
    { table: 2, mins: 6, status: 'cooking', lines: [lineFor(byName['Chicken Dum Biryani'], 2, false), lineFor(byName['Chicken 65'], 1, true), lineFor(byName['Soft Drink (750 ml)'], 2, false)], notes: 'Less spicy' },
    { table: 7, mins: 17, status: 'cooking', lines: [lineFor(byName['Andhra Veg Meals'], 2, false), lineFor(byName['Paneer Butter Masala'], 1, false), lineFor(byName['Butter Naan'], 4, false)], source: 'qr_order' },
    { table: 9, mins: 3, status: 'pending', lines: [lineFor(byName['Mutton Biryani'], 2, false), lineFor(byName['Apollo Fish'], 1, false), lineFor(byName['Mango Lassi'], 3, false)] },
    { table: null, mins: 2, status: 'pending', type: 'takeaway', lines: [lineFor(byName['Veg Fried Rice'], 1, false), lineFor(byName['Gobi Manchurian'], 1, true)], guest: GUESTS[3] },
    { table: null, mins: 4, status: 'pending', type: 'delivery', source: 'online', lines: [lineFor(byName['Egg Biryani'], 2, false), lineFor(byName['Double Ka Meetha'], 2, false)], guest: GUESTS[6], notes: 'Ring the bell, 2nd floor' },
    { table: 4, mins: 24, status: 'served', lines: [lineFor(byName['Chicken Curry'], 1, false), lineFor(byName['Tandoori Roti'], 6, false), lineFor(byName['Dal Tadka'], 1, false), lineFor(byName['Gulab Jamun (2 pcs)'], 2, false)] },
  ];
  return open.map((o) => {
    const order = addOrder({
      when: minutesBefore(o.mins), type: o.type || 'dine-in', method: o.source === 'online' ? 'upi' : 'cash', status: o.status,
      lines: o.lines, table: o.table, staff: S.csh, guest: o.guest || null,
      extra: { ...(o.source ? { source: o.source } : {}), ...(o.notes ? { special_request: o.notes } : {}) },
    });
    return { order, ...o };
  });
}

async function writeAll(docs) {
  for (let i = 0; i < docs.length; i += 400) {
    const batch = db.batch();
    for (const [col, docId, data] of docs.slice(i, i + 400)) batch.set(db.collection(col).doc(docId), data);
    await batch.commit();
  }
}

async function seed() {
  const created = at(dayBefore(40), 11, 0);
  const profile = {
    uid, role: 'owner', owner_name: 'Ravi Kumar', email: `${uid}@example.invalid`, phone: '9876543210',
    restaurant_name: 'Glow Kitchen', business_type: 'Restaurant', address: 'MG Road, Labbipet, Vijayawada 520010',
    state: 'Andhra Pradesh', fssai_no: '12345678901234', gstin: '37ABCDE1234F1Z5', show_gstin_on_bill: true, gst_default_rate: 5,
    order_types: ['dine_in', 'takeaway', 'delivery'], table_count: 12, upi_id: 'glowkitchen@upi', default_paper_width: '80mm',
    discount_limit: 100, invoice_prefix: 'DK', receipt_footer: 'Thank you! Visit again.', loyalty_earn_per_100: 5,
    loyalty_value_per_point: 1, expiry_warn_days: 7, menu_seeded: true, menu_source: 'manual', is_test: true, is_demo: true,
    created_at: created, trial_started_at: created, trial_ends_at: at(dayBefore(33), 11, 0),
    subscription_status: 'active', subscription_source: 'admin', plan: 'growth_pro', paid_plan_label: 'Yearly, 12 months',
    subscription_current_start: at(dayBefore(33), 11, 0), subscription_current_end: at(dayBefore(-330), 11, 0),
  };
  const docs = [];
  docs.push(['users', uid, profile]);
  docs.push(['public_outlets', uid, { name: profile.restaurant_name, phone: profile.phone, address: profile.address, state: profile.state, fssai_no: profile.fssai_no, gstin: profile.gstin, upi_id: profile.upi_id }]);
  CATEGORIES.forEach((name, i) => docs.push(['menu_categories', id('c', i + 1), { id: id('c', i + 1), owner_id: uid, name, sort_order: i + 1, menu_card: 'Main Menu' }]));
  ITEMS.forEach((m) => docs.push(['menu_items', m.id, m]));

  // Floor plan: twelve tables in three sections, four of them in use.
  const sections = (n) => (n <= 8 ? 'Main Hall' : n <= 10 ? 'Family Room' : 'Terrace');
  for (let n = 1; n <= 12; n++) docs.push(['floor_tables', id('t', n), { owner_id: uid, table_number: n, section: sections(n), seats: n <= 8 ? (n % 4 === 1 ? 6 : 4) : n <= 10 ? 8 : 2 }]);

  const openOrders = buildOrders();
  const sessionTotals = {};
  for (const o of openOrders) if (o.table) sessionTotals[o.table] = (sessionTotals[o.table] || 0) + o.order.total;
  for (const [table, total] of Object.entries(sessionTotals)) {
    const n = Number(table);
    docs.push(['table_sessions', `${uid}_${n}`, {
      id: `${uid}_${n}`, restaurant_id: uid, table_number: n, status: n === 4 ? 'payment_pending' : 'active', session_token: '', session_token_hash: '',
      orders: [], subtotal: 0, discount: 0, grand_total: n === 7 ? total : 0, pos_total: n === 7 ? 0 : total, pos_order_numbers: [], last_activity: SHOT_TIME.toISOString(),
    }]);
  }
  orders.forEach((o) => docs.push(['orders', o.id, o]));

  // Kitchen tickets for the open orders.
  openOrders.filter((o) => o.status !== 'served').forEach((o) => docs.push(['kitchen_tickets', `kt-${o.order.id}`, {
    owner_id: uid, order_id: o.order.id, order_number: o.order.order_number, table_number: o.table, order_type: o.order.type,
    items: o.order.items.map((i) => ({ name: i.item_name, qty: i.qty, variant: i.variant, station: ITEMS.find((m) => m.id === i.menu_item_id)?.station || 'kitchen' })),
    notes: o.notes || '', status: o.status === 'cooking' ? 'cooking' : 'new', source: o.source || 'pos', created_at: o.order.created_at,
    started_at: o.status === 'cooking' ? minutesBefore(o.mins - 2) : null,
  }]));

  // A digital receipt for one finished bill.
  const receiptOrder = orders.filter((o) => o.status === 'completed' && o.type === 'dine-in' && o.items.length >= 3).pop();
  const receipt = {
    order_number: receiptOrder.order_number, owner_id: uid, restaurant_name: profile.restaurant_name, restaurant_phone: profile.phone,
    restaurant_address: profile.address, restaurant_fssai: profile.fssai_no, restaurant_gstin: profile.gstin, restaurant_upi: profile.upi_id,
    restaurant_footer: profile.receipt_footer, type: receiptOrder.type, table_number: receiptOrder.table_number, customer_name: receiptOrder.customer_name,
    customer_phone: receiptOrder.customer_phone, items: receiptOrder.items.map((i) => ({ item_name: i.item_name, qty: i.qty, price: i.price, variant: i.variant })),
    subtotal: receiptOrder.items.reduce((s, i) => s + i.price * i.qty, 0), discount: receiptOrder.discount, tax: receiptOrder.tax, total: receiptOrder.total,
    payment_method: receiptOrder.payment_method, created_at: receiptOrder.created_at,
  };
  docs.push(['receipts', receiptOrder.id, receipt]);
  docs.push(['receipts', receiptOrder.order_number.replace(/^#/, ''), receipt]);

  // Staff with PINs, and the employee register.
  STAFF.forEach((s) => docs.push(['staff', s.id, { owner_id: uid, name: s.name, role: s.role, pin_hash: pinHash(s.pin), login_code: s.code, active: true, is_test: true, created_at: created }]));
  [['Ravi Kumar', 'Owner', 0, '2019-06-01'], ['Kiran', 'Floor Manager', 28000, '2021-02-15'], ['Sravani', 'Cashier', 18000, '2022-08-01'],
    ['Ramesh', 'Captain / Waiter', 15000, '2023-01-10'], ['Basha', 'Head Cook', 32000, '2020-11-20'], ['Satish', 'Tandoor Cook', 22000, '2024-03-05']]
    .forEach(([name, role, salary, joined], i) => docs.push(['employees', id('e', i + 1), { owner_id: uid, name, role, phone: `91000002${String(i + 10)}`, salary, joined_at: joined }]));

  // Khata customers and loyalty members.
  [['Srinivasa Rao', '9100000201', 1450, 22, 18400], ['Lakshmi Catering', '9100000202', 3200, 9, 41250], ['Sai Ram Hostel', '9100000203', 4800, 31, 96300],
    ['Padma', '9100000204', 860, 14, 9120], ['Venkat', '9100000205', 2120, 11, 13870], ['Madhavi', '9100000206', 0, 26, 21540], ['Gopal Kirana', '9100000207', 540, 6, 4310]]
    .forEach(([name, phone, due, visits, spend], i) => docs.push(['customers', id('cu', i + 1), { owner_id: uid, name, phone, total_due: due, credit_limit: 5000, visits_count: visits, total_spend: spend }]));
  GUESTS.forEach(([name, phone], i) => docs.push(['loyalty', `${uid}_${phone}`, { owner_id: uid, phone, name, points: [420, 315, 260, 198, 182, 150, 133, 120, 96, 75, 64, 40][i], visits: [24, 19, 15, 12, 11, 9, 8, 8, 6, 5, 4, 3][i], lifetime_spend: [8400, 6300, 5200, 3960, 3640, 3000, 2660, 2400, 1920, 1500, 1280, 800][i], updated_at: at(dayBefore(i % 5), 20, 0) }]));

  // Offers, campaigns, stock, money.
  [['WEEKEND10', 'percent', 10, 500, 23, 200, true], ['FLAT50', 'flat', 50, 300, 41, null, true], ['BIRYANI20', 'percent', 20, 800, 12, 50, false]]
    .forEach(([code, type, value, min, uses, max, active], i) => docs.push(['coupons', id('cp', i + 1), { owner_id: uid, code, type, value, min_order: min, valid_until: istDay(30), max_uses: max, uses, active, created_at: at(dayBefore(20 - i), 10, 0) }]));
  docs.push(['campaigns', id('cm', 1), { owner_id: uid, title: 'Weekend biryani offer', message: 'Hi! This weekend at Glow Kitchen: 10% off on biryani for dine-in. Use code WEEKEND10. See you soon!', audience: 'loyalty members', recipients: GUESTS.slice(0, 8).map(([name, phone], i) => ({ phone, name, sent_at: i < 5 ? at(dayBefore(2), 18, 10 + i) : null })), created_at: at(dayBefore(2), 18, 0) }]);
  docs.push(['campaigns', id('cm', 2), { owner_id: uid, title: 'Diwali sweets pre-order', message: 'Order Double Ka Meetha and Gulab Jamun boxes for Diwali at Glow Kitchen. Call us to book.', audience: 'loyalty members + khata customers', recipients: GUESTS.slice(0, 10).map(([name, phone]) => ({ phone, name, sent_at: at(dayBefore(6), 11, 30) })), created_at: at(dayBefore(6), 11, 0) }]);
  [['Basmati Rice', 'kg', 85, 20], ['Chicken', 'kg', 18, 25], ['Mutton', 'kg', 6, 8], ['Sunflower Oil', 'liters', 40, 15], ['Onions', 'kg', 62, 20],
    ['Paneer', 'kg', 9, 5], ['Milk', 'liters', 30, 10], ['Coffee Powder', 'kg', 3.5, 2], ['Garam Masala', 'kg', 2.2, 1]]
    .forEach(([name, unit, quantity, min], i) => docs.push(['raw_materials', id('rm', i + 1), { owner_id: uid, name, unit, quantity, min_threshold: min }]));
  [['Commercial gas cylinders (2)', 3700, 'Utilities', 1], ['Vegetables, Rythu Bazar', 2450, 'Supplies', 0], ['Electricity bill', 6820, 'Utilities', 4], ['Staff tea and snacks', 340, 'Miscellaneous', 0],
    ['Packing covers and containers', 1890, 'Supplies', 2], ['Shop rent, October', 35000, 'Rent', 9], ['Kitchen exhaust repair', 1250, 'Maintenance', 6]]
    .forEach(([title, amount, category, d], i) => docs.push(['expenses', id('ex', i + 1), { owner_id: uid, title, amount, category, date: at(d === 0 ? SHOT_DAY : dayBefore(d), 11 + i, 15) }]));

  // Today's cash drawer: the open shift, every cash bill, a cash drop and a market purchase.
  docs.push(['shift_sessions', `${uid}_${SHOT_DAY}`, { id: `${uid}_${SHOT_DAY}`, owner_id: uid, date: SHOT_DAY, staff_id: S.mgr.id, staff_name: S.mgr.name, opened_at: at(SHOT_DAY, 7, 30), opening_cash: 3000, denominations: null, status: 'active' }]);
  docs.push(['opening_balances', `${uid}_${SHOT_DAY}`, { owner_id: uid, date: SHOT_DAY, amount: 3000 }]);
  let cd = 0;
  for (const o of orders) {
    const day = new Date(new Date(o.created_at).getTime() + IST).toISOString().slice(0, 10);
    if (day === SHOT_DAY && o.payment_method === 'cash') docs.push(['cash_drawer', `cd-${tag}-${++cd}`, { owner_id: uid, type: 'in', amount: o.total, note: `Order #${o.order_number} (Cash)`, date: o.created_at, source: 'auto', category: 'Cash Sales' }]);
  }
  docs.push(['cash_drawer', `cd-${tag}-${++cd}`, { owner_id: uid, type: 'out', amount: 5000, note: 'Cash drop to safe (approved by Kiran)', date: at(SHOT_DAY, 15, 30), source: 'manual', category: 'Cash Drop' }]);
  docs.push(['cash_drawer', `cd-${tag}-${++cd}`, { owner_id: uid, type: 'out', amount: 640, note: 'Curry leaves, coriander and lemons', date: at(SHOT_DAY, 10, 40), source: 'manual', category: 'Supplies' }]);
  [[1, 3000, 14250, 6100, 11150, 11150, 0], [2, 3000, 18940, 7400, 14540, 14420, -120], [3, 3000, 12600, 5000, 10600, 10600, 0], [4, 3000, 16480, 8200, 11280, 11300, 20]]
    .forEach(([d, opening, cin, cout, closing, actual, diff], i) => docs.push(['shifts', id('sh', i + 1), { owner_id: uid, date: dayBefore(d), opening, cash_in: cin, cash_out: cout, closing, actual_cash: actual, difference: diff, closed_by: S.mgr.name, difference_reason: diff < 0 ? 'Change given short on a large note' : null, closed_at: at(dayBefore(d), 23, 5) }]));

  // Theft Control: the audit trail and the owner's alerts for the day.
  // A voided bill leaves the sales; the void itself stays on record.
  const voided = orders.find((o) => o.type === 'dine-in' && o.status === 'completed' && new Date(o.created_at) > new Date(at(SHOT_DAY, 13, 0)) && o.id !== receiptOrder.id);
  if (voided) voided.is_deleted = true;
  const audits = [
    [S.mgr, 'shift_opened', at(SHOT_DAY, 7, 30), 3000, { opening_cash: 3000 }, null],
    [S.csh, 'staff_login', at(SHOT_DAY, 7, 42), null, { device: 'Counter tablet' }, null],
    [S.wtr, 'staff_login', at(SHOT_DAY, 11, 55), null, { device: 'Captain phone' }, null],
    [S.csh, 'discount_applied', at(SHOT_DAY, 13, 5), 50, { coupon: 'FLAT50', bill: 'DK coupon' }, null],
    [S.csh, 'discount_applied', at(SHOT_DAY, 14, 30), 180, { percent: 15, reason: 'Regular customer, birthday' }, { name: S.mgr.name, role: 'manager' }],
    [S.mgr, 'manager_approval_given', at(SHOT_DAY, 14, 30), 180, { for: 'discount', staff: S.csh.name }, null],
    [S.wtr, 'failed_pin_attempt', at(SHOT_DAY, 15, 2), null, { attempts: 3, locked_minutes: 5 }, null],
    [S.mgr, 'cash_drop', at(SHOT_DAY, 15, 30), 5000, { to: 'Safe' }, null],
    [S.ktn, 'staff_meal_logged', at(SHOT_DAY, 16, 10), 160, { item: 'Andhra Veg Meals' }, { name: S.mgr.name, role: 'manager' }],
    [S.csh, 'order_voided', at(SHOT_DAY, 18, 52), voided ? voided.total : 340, { reason: 'Customer left before the food came', bill: voided ? voided.invoice_no : 'DK' }, { name: S.mgr.name, role: 'manager' }],
    [S.owner, 'price_changed', at(dayBefore(1), 10, 5), null, { item: 'Paneer Butter Masala', from: 220, to: 230 }, null],
    [S.owner, 'menu_item_added', at(dayBefore(1), 10, 8), null, { item: 'Pesarattu Upma', price: 85 }, null],
    [S.mgr, 'shift_closed', at(dayBefore(1), 23, 5), 11300, { expected: 11280, counted: 11300 }, null],
  ];
  audits.forEach(([who, action, ts, amount, details, approvedBy], i) => docs.push(['audit_logs', id('au', i + 1), {
    owner_id: uid, staff_id: who.id, staff_name: who.name, staff_role: who.role, action_type: action, action_details: details,
    order_id: action === 'order_voided' && voided ? voided.id : null, amount, approved_by: approvedBy, timestamp: ts,
    flagged: action === 'order_voided' || action === 'failed_pin_attempt', flag_reason: action === 'order_voided' ? 'Void after the bill was printed' : action === 'failed_pin_attempt' ? 'Three wrong PINs in a row' : '',
  }]));
  [['void_after_print', 'high', S.csh, `Bill ${voided ? voided.invoice_no : ''} voided after it was printed. Reason: customer left before the food came.`, voided ? voided.total : 340, at(SHOT_DAY, 18, 52), false],
    ['failed_pin', 'medium', S.wtr, 'Three wrong PINs in a row on the captain phone. The PIN was locked for 5 minutes.', null, at(SHOT_DAY, 15, 2), false],
    ['discount_over_limit', 'medium', S.csh, 'A 15% discount of ₹180 needed a manager PIN. Approved by Kiran.', 180, at(SHOT_DAY, 14, 30), true],
    ['stock_mismatch', 'low', S.ktn, 'Mutton Biryani: the evening count is 1 plate less than the sales say.', null, at(dayBefore(1), 22, 40), true]]
    .forEach(([type, severity, who, details, amount, ts, read], i) => docs.push(['theft_alerts', id('al', i + 1), { owner_id: uid, alert_type: type, severity, staff_id: who.id, staff_name: who.name, details, amount, order_id: null, timestamp: ts, is_read: read, whatsapp_sent: false }]));
  if (voided) docs.push(['voids', id('vo', 1), { owner_id: uid, order_id: voided.id, order_number: voided.order_number, total: voided.total, payment_method: voided.payment_method, created_at: voided.created_at, voided_at: at(SHOT_DAY, 18, 52) }]);

  // Retail shelf: packaged goods with barcodes, suppliers, purchase bills and dated batches.
  const PRODUCTS = [
    ['8901234500017', 'Drinking Water 1 L', 'Beverages', 20, 12, 18, 140, 30], ['8901234500024', 'Potato Chips 52 g', 'Snacks', 20, 15, 12, 64, 20],
    ['8901234500031', 'Cola 750 ml', 'Beverages', 45, 36, 28, 48, 24], ['8901234500048', 'Mango Drink 600 ml', 'Beverages', 40, 30, 12, 9, 12],
    ['8901234500055', 'Fresh Curd 400 g', 'Dairy', 35, 28, 5, 22, 10], ['8901234500062', 'Paneer 200 g', 'Dairy', 90, 72, 5, 14, 8],
    ['8901234500079', 'Ghee 200 ml', 'Dairy', 160, 132, 12, 18, 6], ['8901234500086', 'Gulab Jamun Tin 1 kg', 'Sweets', 240, 190, 12, 5, 6],
  ];
  PRODUCTS.forEach(([barcode, name, category, price, cost, gst, stock, low], i) => docs.push(['products', id('p', i + 1), { owner_id: uid, barcode, name, category, price, cost, gst_rate: gst, stock, low_stock_at: low, active: true, created_at: at(dayBefore(30), 10, i) }]));
  const SUPPLIERS = [['Sri Venkateswara Traders', '9100000301', '37ABCDE5678G1Z2'], ['Krishna Dairy', '9100000302', ''], ['Godavari Agencies', '9100000303', '37ABCDE9012H1Z8']];
  SUPPLIERS.forEach(([name, phone, gstin], i) => docs.push(['suppliers', id('su', i + 1), { owner_id: uid, name, phone, gstin, created_at: at(dayBefore(30), 9, i) }]));
  const purchases = [
    [0, 'SVT/2241', 3, [[0, 120, 12, null], [1, 60, 15, istDay(120)], [2, 48, 36, istDay(150)]], 1.0],
    [1, 'KD-0917', 1, [[4, 30, 28, istDay(2)], [5, 20, 72, istDay(4)], [6, 24, 132, istDay(160)]], 0.5],
    [2, 'GA/7712', 6, [[3, 24, 30, istDay(-2)], [7, 8, 190, istDay(200)]], 1.0],
  ];
  purchases.forEach(([s, invoice, d, lines, paidShare], i) => {
    const total = lines.reduce((sum, [, qty, cost]) => sum + qty * cost, 0);
    docs.push(['purchases', id('pu', i + 1), {
      owner_id: uid, supplier_id: id('su', s + 1), supplier_name: SUPPLIERS[s][0], invoice_no: invoice, purchase_date: dayBefore(d),
      lines: lines.map(([p, qty, cost, exp]) => ({ product_id: id('p', p + 1), name: PRODUCTS[p][1], qty, unit_cost: cost, ...(exp ? { expiry_date: exp } : {}) })),
      total, paid: Math.round(total * paidShare), created_at: at(dayBefore(d), 11, 0),
    }]);
    lines.forEach(([p, qty, cost, exp], j) => exp && docs.push(['batches', id('ba', i * 10 + j + 1), {
      owner_id: uid, product_id: id('p', p + 1), product_name: PRODUCTS[p][1], lot_no: `${invoice}-${j + 1}`, qty_remaining: Math.max(2, Math.round(qty * 0.4)),
      expiry_date: exp, unit_cost: cost, received_at: at(dayBefore(d), 11, 0),
    }]));
  });
  const returned = orders.filter((o) => o.type === 'takeaway' && o.status === 'completed' && o.items.length >= 2)[3];
  if (returned) docs.push(['returns', id('rt', 1), { owner_id: uid, order_id: returned.id, order_number: returned.order_number, lines: [{ name: returned.items[0].item_name, qty: 1, amount: returned.items[0].price, product_id: null }], total: returned.items[0].price, refund_method: 'upi', reason: 'Wrong item packed', created_at: new Date(new Date(returned.created_at).getTime() + 40 * 60_000).toISOString(), taken_by: S.mgr.name }]);

  await writeAll(docs);
  return { receiptOrder, docs: docs.length };
}

// ---------- Capture ----------
async function signIn(page, token) {
  await page.evaluate(async ({ cfg, tok }) => {
    const appMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
    const authMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
    const fbApp = appMod.initializeApp(cfg);
    await authMod.signInWithCustomToken(authMod.getAuth(fbApp), tok);
  }, { cfg: webConfig, tok: token });
}

// The outlet has staff, so a shared device first asks who is working. The owner picks their own name and PIN.
async function unlock(page) {
  const picker = page.getByText('Select your name');
  if (!(await picker.isVisible().catch(() => false))) return;
  await page.getByRole('button', { name: /Ravi Kumar/ }).first().click();
  for (const d of S.owner.pin) await page.getByRole('button', { name: d, exact: true }).first().click();
  await page.waitForTimeout(3000);
}

// Firestore keeps a connection open, so the network never goes idle; wait for the screen to fill instead.
async function settle(page, ms = 2500) {
  await page.waitForLoadState('load').catch(() => undefined);
  await page.waitForTimeout(1500);
  await unlock(page);
  await page.waitForTimeout(ms);
  // A dated announcement from the admin panel would date every picture.
  const dismiss = page.getByRole('button', { name: 'Dismiss', exact: true });
  if (await dismiss.isVisible().catch(() => false)) {
    await dismiss.click();
    await page.waitForTimeout(400);
  }
}

const saved = {};
async function save(name, png) {
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${name}.webp`);
  const info = await sharp(png).webp({ quality: 82 }).toFile(file);
  saved[name] = { w: info.width, h: info.height };
  console.log(`saved ${name} (${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB)`);
}

// A dish with a half price offers "+ Half" and "+ Add" (which asks for the portion); any other dish has one "Add".
async function addToCart(page, name, portion = 'plain') {
  const card = page.locator('div.rounded-xl', { has: page.locator('h3', { hasText: name }) }).first();
  await card.scrollIntoViewIfNeeded();
  if (portion === 'half') {
    await card.getByRole('button', { name: /\+ Half/ }).first().click();
  } else if (portion === 'full') {
    await card.getByRole('button', { name: /\+ Add/ }).first().click();
    await page.getByText('2 Persons', { exact: true }).click();
    await page.getByRole('button', { name: /^Add\s*•/ }).click();
  } else {
    await card.getByRole('button', { name: /^\s*Add\s*$/ }).first().click();
  }
  await page.waitForTimeout(300);
}

async function main() {
  console.log(`Demo outlet ${uid}. Screens are captured as at ${SHOT_TIME.toISOString()} (8:15 pm IST, ${SHOT_DAY}).`);
  fs.writeFileSync(path.join(process.env.TEMP || '.', 'site-shots-last-uid.txt'), uid);
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const { receiptOrder, docs } = await seed();
    console.log(`Seeded ${docs} records.`);
    await auth.createUser({ uid, email: `${uid}@example.invalid`, displayName: 'Ravi Kumar' }).catch(() => undefined);
    const token = await auth.createCustomToken(uid);

    const want = (name) => ONLY.length === 0 || ONLY.includes(name);
    const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-IN', timezoneId: 'Asia/Kolkata' });
    await desktop.clock.setFixedTime(SHOT_TIME);
    const page = await desktop.newPage();
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
    await signIn(page, token);
    await page.goto(BASE + '/dashboard', { waitUntil: 'domcontentloaded' });
    await settle(page, 5000);

    const screens = [
      ['dashboard', '/dashboard'], ['floor', '/floor'], ['kitchen', '/kitchen'], ['ongoing', '/ongoing-orders'], ['table-qr', '/table-qr'],
      ['menu', '/menu-dashboard'], ['stock', '/items-stock'], ['raw-materials', '/raw-materials'], ['products', '/products'],
      ['purchases', '/purchases'], ['expiry', '/expiry'], ['returns', '/returns'], ['cash-drawer', '/cash-drawer'], ['expenses', '/expenses'],
      ['khata', '/due-customers'], ['employees', '/employees'], ['staff', '/staff-access'], ['audit', '/staff-access?tab=audit'],
      ['theft', '/theft-control'], ['reports', '/sales-reports'], ['history', '/order-history'], ['z-report', '/z-report'],
      ['coupons', '/marketing'], ['aggregators', '/aggregators'], ['loyalty', '/loyalty'], ['campaigns', '/campaigns'],
      ['notifications', '/notifications'], ['settings', '/settings'], ['billing', '/billing'],
    ];
    for (const [name, route] of screens) {
      if (!want(name)) continue;
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
      await settle(page);
      await save(name, await page.screenshot());
    }

    if (want('pos')) {
      await page.goto(BASE + '/place-order', { waitUntil: 'domcontentloaded' });
      await settle(page, 3500);
      await addToCart(page, 'Chicken Dum Biryani', 'full');
      await addToCart(page, 'Chicken Dum Biryani', 'full');
      await addToCart(page, 'Chicken 65', 'half');
      await addToCart(page, 'Butter Naan');
      await addToCart(page, 'Butter Naan');
      await addToCart(page, 'Soft Drink (750 ml)');
      await page.mouse.move(5, 5);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(3500);
      await save('pos', await page.screenshot());
    }
    await desktop.close();

    // Phone screens: the counter on a phone, the guest's table menu, online ordering, the digital bill and staff sign-in.
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata' });
    await phone.clock.setFixedTime(SHOT_TIME);
    const mob = await phone.newPage();
    if (want('receipt')) {
      await mob.goto(`${BASE}/receipt?id=${encodeURIComponent(receiptOrder.id)}`, { waitUntil: 'domcontentloaded' });
      await settle(mob, 3500);
      await save('receipt', await mob.screenshot());
    }
    if (want('online-order')) {
      await mob.goto(`${BASE}/order/${uid}`, { waitUntil: 'domcontentloaded' });
      await settle(mob, 3500);
      await save('online-order', await mob.screenshot());
    }
    if (want('guest-table')) {
      await mob.goto(`${BASE}/table/3?r=${uid}`, { waitUntil: 'domcontentloaded' });
      await settle(mob, 4000);
      await save('guest-table', await mob.screenshot());
    }
    if (want('staff-login')) {
      await mob.goto(`${BASE}/staff/${S.csh.code}`, { waitUntil: 'domcontentloaded' });
      await settle(mob, 3000);
      await save('staff-login', await mob.screenshot());
    }
    if (want('pos-phone')) {
      await mob.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
      await signIn(mob, token);
      await mob.goto(BASE + '/place-order', { waitUntil: 'domcontentloaded' });
      await settle(mob, 4000);
      await save('pos-phone', await mob.screenshot());
    }
    await phone.close();

    fs.writeFileSync(path.join(OUT, 'sizes.json'), JSON.stringify({ ...(fs.existsSync(path.join(OUT, 'sizes.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'sizes.json'), 'utf8')) : {}), ...saved }, null, 2) + '\n');
  } finally {
    await browser.close().catch(() => undefined);
    const n = await cleanup(uid).catch((err) => { console.error('CLEANUP FAILED for ' + uid + ': ' + err.message); return -1; });
    if (n >= 0) console.log(`Cleaned up ${n} records and the demo login.`);
  }
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
