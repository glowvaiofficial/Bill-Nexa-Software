import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { limitRequest } from '@/lib/rateLimit';
import { db, doc, getDoc, updateDoc } from '@/lib/serverFirestore';

import { staffSessionBlocked } from '@/lib/staffSession';
import { normalizeTableNumber } from '@/lib/tableSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'table', 60, 60_000);
  if (limited) return limited;
  try {
    // This route is only ever called from the staff-facing admin/tables screens — never from a guest's own session,
    // unlike add-items/request-bill which check a guest's sessionToken. It requires a signed-in Firebase user whose
    // outlet matches the restaurant being released.
    const authHeader = req.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!idToken) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    let decoded: DecodedIdToken;
    try {
      decoded = await verifyOwnerOrStaffToken(idToken);
    } catch {
      return NextResponse.json({ error: 'Your session has expired. Sign in again.' }, { status: 401 });
    }
    // A plain owner's token has no owner_id claim (they ARE the owner, uid === owner_id).
    // Staff sign in with a custom token that carries the outlet's owner_id as a claim instead.
    const callerOwnerId: string = decoded.owner_id || decoded.uid;
    // A paused or demoted person is refused straight away, and the kitchen screen never frees tables.
    const staffGone = await staffSessionBlocked(decoded);
    if (staffGone) return staffGone;
    if (decoded.role === 'kitchen') {
      return NextResponse.json({ error: 'Your role cannot release tables.' }, { status: 403 });
    }

    const body = await req.json();
    const { restaurantId } = body;
    const tableNumber = normalizeTableNumber(body.tableNumber);

    if (tableNumber === null || typeof restaurantId !== 'string' || !restaurantId) {
      return NextResponse.json({ error: 'tableNumber and restaurantId are required' }, { status: 400 });
    }
    if (restaurantId !== callerOwnerId) {
      return NextResponse.json({ error: 'You can only release tables in your own outlet.' }, { status: 403 });
    }

    const docId = `${restaurantId}_${tableNumber}`;
    const docRef = doc(db, 'table_sessions', docId);
    // A table that has no session record is already free.
    if (!(await getDoc(docRef)).exists()) return NextResponse.json({ success: true });

    // Single write instead of two sequential ones — a crash between the old two updateDoc calls
    // could leave a table stuck in "released" instead of "available".
    await updateDoc(docRef, {
      status: 'available',
      session_token: '',
      session_token_hash: '',
      paid_at: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('Release table error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
