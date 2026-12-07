// Server check that a staff session still belongs to an active staff member with the role the token says.
//
// A staff sign-in is a Firebase custom token whose claims (outlet, role, staff id) are frozen when it is issued, and
// its ID token stays valid for up to an hour. Without this check a person who was paused, removed or demoted would
// keep working with their old role until it expired. The owner's own session has no staff_id and passes straight through.
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

export async function staffSessionBlocked(decoded: Record<string, unknown>): Promise<NextResponse | null> {
  if (!decoded.staff_id) return null;
  const snap = await adminDb().collection('staff').doc(String(decoded.staff_id)).get();
  const staff = snap.data();
  if (!staff || staff.owner_id !== decoded.owner_id || staff.active !== true) {
    return NextResponse.json({ error: 'This staff account is no longer active. Ask the owner.', staff_inactive: true }, { status: 403 });
  }
  if (String(staff.role) !== String(decoded.role)) {
    return NextResponse.json({ error: 'Your role was changed. Sign in again.', staff_inactive: true }, { status: 403 });
  }
  return null;
}
