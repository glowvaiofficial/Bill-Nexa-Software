import { NextRequest, NextResponse } from 'next/server';
import { tableTokenMatches } from '@/lib/tableToken';
import { limitRequest } from '@/lib/rateLimit';
import { db, doc, getDoc, updateDoc } from '@/lib/serverFirestore';
import { OCCUPIED, normalizeTableNumber, publicSession, sessionIsStale } from '@/lib/tableSession';

export async function POST(req: NextRequest) {
  // Guests' screens ask every few seconds, so this has its own, much roomier limit than the ordering actions (a busy dining room
  // can share one public address).
  const limited = await limitRequest(req, 'table_poll', 1500, 60_000);
  if (limited) return limited;
  try {
    const body = await req.json();
    const { restaurantId, sessionToken } = body;
    const tableNumber = normalizeTableNumber(body.tableNumber);

    if (tableNumber === null || typeof restaurantId !== 'string' || !restaurantId) {
      return NextResponse.json({ error: 'tableNumber and restaurantId are required' }, { status: 400 });
    }

    const docId = `${restaurantId}_${tableNumber}`;
    const docRef = doc(db, 'table_sessions', docId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      return NextResponse.json({ status: 'available' });
    }

    const data = snap.data();

    // Auto-release sessions nobody has touched for three hours
    if (OCCUPIED.includes(String(data.status)) && sessionIsStale(data)) {
      await updateDoc(docRef, {
        status: 'available',
        session_token: '',
        session_token_hash: '',
      });
      return NextResponse.json({ status: 'available' });
    }

    if (data.status === 'available' || data.status === 'released') {
      return NextResponse.json({ status: 'available' });
    }

    if (data.status === 'active' || data.status === 'payment_pending') {
      if (sessionToken && tableTokenMatches(data, sessionToken)) {
        return NextResponse.json({
          status: 'your_session',
          // The guest never receives the session's token fields.
          session: publicSession(data),
        });
      }

      return NextResponse.json({
        status: 'locked',
        message: 'This table is currently occupied by another guest.',
      });
    }

    return NextResponse.json({ status: 'available' });
  } catch (err: unknown) {
    console.error('Check lock error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
