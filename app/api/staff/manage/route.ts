import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { outletBlocked } from '@/lib/accountStatus';
import { hashPinSecure, newLoginCode } from '@/lib/pinHash';
import { STAFF_LINKS, STAFF_PINS, migrateOwnerStaff, revokeStaffSessions } from '@/lib/staffSecrets';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Staff management, owner only. A browser can no longer write the staff collection at all (see firestore.rules), so
// nobody can give themselves a role or choose another person's PIN. Everything goes through here, where only the
// owner's own session is accepted, and pausing, removing or changing a person's role signs them out.
const ROLES = ['owner', 'manager', 'cashier', 'waiter', 'kitchen'];

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

function cleanPhone(raw: unknown): string | null {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  const last10 = digits.slice(-10);
  return /^[6-9]\d{9}$/.test(last10) ? last10 : null;
}

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'staff_manage', 60, 10 * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let decoded: DecodedIdToken;
  try {
    decoded = await verifyOwnerOrStaffToken(token);
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }
  // Only the owner's own Google session. A staff session (even a manager) carries an owner_id / staff_id claim.
  if (decoded.owner_id || decoded.staff_id) {
    return NextResponse.json({ error: 'Only the owner can manage staff.' }, { status: 403 });
  }
  const ownerId: string = decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;

  const body = await req.json().catch(() => ({}));
  const action = typeof body?.action === 'string' ? body.action : '';
  const db = adminDb();

  // Loads one of this owner's staff members, or a 404 for an id that is missing or belongs to another outlet.
  async function ownedStaff(id: unknown) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{3,80}$/.test(id)) return null;
    const snap = await db.collection('staff').doc(id).get();
    if (!snap.exists || snap.data()?.owner_id !== ownerId) return null;
    return snap;
  }
  const notFound = () => NextResponse.json({ error: 'That staff member was not found.' }, { status: 404 });

  try {
    if (action === 'create') {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const role = String(body.role || '');
      const pin = String(body.pin || '');
      const phone = cleanPhone(body.phone);
      if (!name || name.length > 80) return badRequest('Enter a name.');
      if (!ROLES.includes(role)) return badRequest('Choose a role.');
      if (!/^\d{4}$/.test(pin)) return badRequest('PIN must be exactly 4 digits.');
      if (phone === null) return badRequest('Enter a valid 10-digit mobile number, or leave it empty.');
      const id = `staff-${Date.now()}-${randomBytes(3).toString('hex')}`;
      const batch = db.batch();
      batch.set(db.collection('staff').doc(id), { owner_id: ownerId, name, role, phone, active: true, created_at: new Date().toISOString() });
      batch.set(db.collection(STAFF_PINS).doc(id), { owner_id: ownerId, pin: await hashPinSecure(pin) });
      batch.set(db.collection(STAFF_LINKS).doc(id), { owner_id: ownerId, login_code: newLoginCode() });
      await batch.commit();
      return NextResponse.json({ ok: true, id });
    }

    if (action === 'update') {
      const snap = await ownedStaff(body.id);
      if (!snap) return notFound();
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const role = String(body.role || '');
      const phone = cleanPhone(body.phone);
      if (!name || name.length > 80) return badRequest('Enter a name.');
      if (!ROLES.includes(role)) return badRequest('Choose a role.');
      if (phone === null) return badRequest('Enter a valid 10-digit mobile number, or leave it empty.');
      const roleChanged = String(snap.data()?.role) !== role;
      await snap.ref.update({ name, role, phone });
      // A role change takes effect at once: the old role is frozen inside any token already issued.
      if (roleChanged) await revokeStaffSessions(snap.id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'set-pin') {
      const snap = await ownedStaff(body.id);
      if (!snap) return notFound();
      const pin = String(body.pin || '');
      if (!/^\d{4}$/.test(pin)) return badRequest('PIN must be exactly 4 digits.');
      const batch = db.batch();
      batch.set(db.collection(STAFF_PINS).doc(snap.id), { owner_id: ownerId, pin: await hashPinSecure(pin) });
      // A new PIN also clears any lockout for this person, and drops an old hash still on the staff document.
      batch.delete(db.collection('pin_lockouts').doc(snap.id));
      batch.delete(db.collection('pin_lockouts').doc(`login_${snap.id}`));
      batch.delete(db.collection('pin_lockouts').doc(`switch_${snap.id}`));
      batch.update(snap.ref, { pin_hash: FieldValue.delete() });
      await batch.commit();
      return NextResponse.json({ ok: true });
    }

    if (action === 'new-link') {
      const snap = await ownedStaff(body.id);
      if (!snap) return notFound();
      const batch = db.batch();
      batch.set(db.collection(STAFF_LINKS).doc(snap.id), { owner_id: ownerId, login_code: newLoginCode() });
      batch.update(snap.ref, { login_code: FieldValue.delete() });
      await batch.commit();
      return NextResponse.json({ ok: true });
    }

    if (action === 'set-active') {
      const snap = await ownedStaff(body.id);
      if (!snap) return notFound();
      const active = body.active === true;
      await snap.ref.update({ active });
      if (!active) await revokeStaffSessions(snap.id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'remove') {
      const snap = await ownedStaff(body.id);
      if (!snap) return notFound();
      const batch = db.batch();
      batch.delete(snap.ref);
      batch.delete(db.collection(STAFF_PINS).doc(snap.id));
      batch.delete(db.collection(STAFF_LINKS).doc(snap.id));
      batch.delete(db.collection('pin_lockouts').doc(snap.id));
      batch.delete(db.collection('pin_lockouts').doc(`login_${snap.id}`));
      batch.delete(db.collection('pin_lockouts').doc(`switch_${snap.id}`));
      await batch.commit();
      await revokeStaffSessions(snap.id);
      return NextResponse.json({ ok: true });
    }

    // Moves any PIN hash or login code still on this outlet's staff documents into the server-only collections.
    if (action === 'migrate') {
      const moved = await migrateOwnerStaff(ownerId);
      return NextResponse.json({ ok: true, moved });
    }

    return badRequest('Unknown action.');
  } catch (err: unknown) {
    console.error('Staff manage error:', err);
    return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 });
  }
}
