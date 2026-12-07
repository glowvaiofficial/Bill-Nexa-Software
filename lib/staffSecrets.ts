// Server-side storage for staff secrets. Server only.
//
// A staff member's PIN hash and login code used to sit on their staff/{id} document, which every staff session on
// the outlet could read (so a cashier could read a manager's hash and crack the 4-digit PIN offline). They now live in:
//   staff_pins/{id}   { owner_id, pin }          no browser can read or write this at all
//   staff_links/{id}  { owner_id, login_code }   the owner's own session can read it (to show the link); nobody writes it
// The staff/{id} document keeps only what the roster needs: name, role, phone, active.
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';
import { hashPinSecure } from '@/lib/pinHash';

export const STAFF_PINS = 'staff_pins';
export const STAFF_LINKS = 'staff_links';

export interface FoundStaff {
  id: string;
  data: FirebaseFirestore.DocumentData;
}

// Finds the staff member who owns a login code. Checks the new place first, then the old one (staff not yet migrated).
export async function findStaffByLoginCode(code: string): Promise<FoundStaff | null> {
  const db = adminDb();
  const link = await db.collection(STAFF_LINKS).where('login_code', '==', code).limit(1).get();
  if (!link.empty) {
    const staffSnap = await db.collection('staff').doc(link.docs[0].id).get();
    if (!staffSnap.exists) return null;
    const data = staffSnap.data()!;
    // A link must belong to the same outlet as the person it points at.
    if (data.owner_id !== link.docs[0].data().owner_id) return null;
    return { id: staffSnap.id, data };
  }
  const legacy = await db.collection('staff').where('login_code', '==', code).limit(1).get();
  if (legacy.empty) return null;
  return { id: legacy.docs[0].id, data: legacy.docs[0].data() };
}

// Signs a staff member out everywhere: their refresh tokens stop working, so they cannot get a new ID token.
// Their current ID token can still be presented for up to an hour, which is why every money route also checks
// the staff record (lib/staffSession.ts). A person who never signed in has no Auth user yet; that is fine.
export async function revokeStaffSessions(staffId: string): Promise<void> {
  try {
    await adminAuth().revokeRefreshTokens(`staff_${staffId}`);
  } catch (err: any) {
    if (err?.code !== 'auth/user-not-found') console.warn('Staff session revoke notice:', err?.message || err);
  }
}

// Replaces an old sha256 PIN with the slow, salted format after the right PIN was just entered.
export async function upgradeLegacyPin(ownerUid: string, staffId: string, pin: string): Promise<void> {
  const db = adminDb();
  await db.collection(STAFF_PINS).doc(staffId).set({ owner_id: ownerUid, pin: await hashPinSecure(pin), upgraded_at: new Date().toISOString() });
  await db.collection('staff').doc(staffId).update({ pin_hash: FieldValue.delete() }).catch(() => undefined);
}

// Moves any PIN hash and login code still sitting on this outlet's staff documents into the server-only collections,
// then removes them from the staff documents. Safe to run again: it only touches documents that still have them.
export async function migrateOwnerStaff(ownerId: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection('staff').where('owner_id', '==', ownerId).get();
  let moved = 0;
  for (const d of snap.docs) {
    const s = d.data();
    if (s.pin_hash === undefined && s.login_code === undefined) continue;
    const batch = db.batch();
    if (typeof s.pin_hash === 'string' && s.pin_hash) {
      const existing = await db.collection(STAFF_PINS).doc(d.id).get();
      // Never overwrite a PIN that was already set the new way.
      if (!existing.exists) batch.set(db.collection(STAFF_PINS).doc(d.id), { owner_id: ownerId, pin: s.pin_hash, migrated: true });
    }
    if (typeof s.login_code === 'string' && s.login_code) {
      const existing = await db.collection(STAFF_LINKS).doc(d.id).get();
      if (!existing.exists) batch.set(db.collection(STAFF_LINKS).doc(d.id), { owner_id: ownerId, login_code: s.login_code });
    }
    batch.update(d.ref, { pin_hash: FieldValue.delete(), login_code: FieldValue.delete() });
    await batch.commit();
    moved++;
  }
  return moved;
}

