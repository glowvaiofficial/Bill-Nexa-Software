// One-time cleanup of two kinds of data that were stored in a way anyone could read:
//
//   1. Public receipts (receipts/*): bills made before random receipt ids carry the customer's phone number, and are
//      readable by anyone who guesses the short id. This removes customer_phone from every receipt. The links already
//      sent keep working (rules still allow reading them); they just no longer show a phone number.
//
//   2. Table sessions (table_sessions/*): sessions opened before tokens were hashed stored the guest's token itself,
//      which any reader of the session could use to take over the table. This stores its hash instead and blanks the
//      token. The guest's session keeps working, because the server accepts the hash.
//
// Safe to run more than once. Dry run by default:
//   node scripts/privacy-cleanup.mjs            shows what would change, changes nothing
//   node scripts/privacy-cleanup.mjs --apply    does it
// Needs FIREBASE_SERVICE_ACCOUNT_JSON (environment, or a .env file in the project root). Values are never printed.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
}
if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  console.error('Missing environment: FIREBASE_SERVICE_ACCOUNT_JSON');
  process.exit(2);
}

const apply = process.argv.includes('--apply');
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, 'privacy-' + Date.now());
const db = getFirestore(app);

async function eachBatch(collection, fn) {
  let last = null;
  for (;;) {
    let q = db.collection(collection).orderBy('__name__').limit(400);
    if (last) q = q.startAfter(last);
    const snap = await q.get();
    if (snap.empty) return;
    const batch = db.batch();
    let writes = 0;
    for (const d of snap.docs) writes += fn(d, batch) ? 1 : 0;
    if (apply && writes) await batch.commit();
    last = snap.docs[snap.docs.length - 1];
    if (snap.size < 400) return;
  }
}

let receipts = 0, receiptsChecked = 0;
await eachBatch('receipts', (d, batch) => {
  receiptsChecked++;
  if (d.data().customer_phone === undefined) return false;
  receipts++;
  batch.update(d.ref, { customer_phone: FieldValue.delete() });
  return true;
});

let sessions = 0, sessionsChecked = 0;
await eachBatch('table_sessions', (d, batch) => {
  sessionsChecked++;
  const s = d.data();
  if (typeof s.session_token !== 'string' || !s.session_token) return false;
  sessions++;
  const update = { session_token: '' };
  // Keep the guest's session alive: store the hash the server checks against, unless one is already there.
  if (!s.session_token_hash) update.session_token_hash = crypto.createHash('sha256').update(s.session_token).digest('hex');
  batch.update(d.ref, update);
  return true;
});

console.log(`${apply ? 'APPLIED' : 'DRY RUN'}:`);
console.log(`  Receipts: ${receiptsChecked} checked, ${receipts} ${apply ? 'had' : 'have'} a phone number to remove`);
console.log(`  Table sessions: ${sessionsChecked} checked, ${sessions} ${apply ? 'had' : 'have'} a plaintext token to convert`);
if (!apply && (receipts || sessions)) console.log('Run again with --apply to make the change.');
process.exit(0);
