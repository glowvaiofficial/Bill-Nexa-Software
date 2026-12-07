// One-time migration: moves every staff member's PIN hash and login code off their staff/{id} document (readable by
// every staff session on the outlet) into server-only collections:
//   staff_pins/{id}   { owner_id, pin }
//   staff_links/{id}  { owner_id, login_code }
// and removes the two fields from the staff document. Existing PINs keep working: the hash is copied as it is and is
// upgraded to the salted slow format the next time that person signs in.
//
// Safe to run more than once, and it never overwrites a PIN or link that already exists in the new place.
//
// Run it AFTER the new app code is deployed (the old code reads the fields from the staff document), and BEFORE or
// right after publishing the new firestore.rules. Dry run by default:
//   node scripts/migrate-staff-secrets.mjs            shows what would move, changes nothing
//   node scripts/migrate-staff-secrets.mjs --apply    does it
// Needs FIREBASE_SERVICE_ACCOUNT_JSON (environment, or a .env file in the project root). Values are never printed.
import fs from 'node:fs';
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
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) }, 'migrate-' + Date.now());
const db = getFirestore(app);

const snap = await db.collection('staff').get();
let withSecrets = 0, pins = 0, links = 0, skippedPins = 0, skippedLinks = 0;

for (const d of snap.docs) {
  const s = d.data();
  const hasPin = typeof s.pin_hash === 'string' && s.pin_hash;
  const hasLink = typeof s.login_code === 'string' && s.login_code;
  if (s.pin_hash === undefined && s.login_code === undefined) continue;
  withSecrets++;

  const batch = db.batch();
  if (hasPin) {
    const exists = (await db.collection('staff_pins').doc(d.id).get()).exists;
    if (exists) skippedPins++;
    else { pins++; batch.set(db.collection('staff_pins').doc(d.id), { owner_id: s.owner_id, pin: s.pin_hash, migrated: true }); }
  }
  if (hasLink) {
    const exists = (await db.collection('staff_links').doc(d.id).get()).exists;
    if (exists) skippedLinks++;
    else { links++; batch.set(db.collection('staff_links').doc(d.id), { owner_id: s.owner_id, login_code: s.login_code }); }
  }
  batch.update(d.ref, { pin_hash: FieldValue.delete(), login_code: FieldValue.delete() });
  if (apply) await batch.commit();
}

console.log(`${apply ? 'APPLIED' : 'DRY RUN'}: ${snap.size} staff records, ${withSecrets} still carry a PIN hash or login code.`);
console.log(`  PIN hashes ${apply ? 'moved' : 'to move'}: ${pins} (${skippedPins} already in the new place)`);
console.log(`  Login codes ${apply ? 'moved' : 'to move'}: ${links} (${skippedLinks} already in the new place)`);
if (!apply && withSecrets) console.log('Run again with --apply to make the change.');
process.exit(0);
