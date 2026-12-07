import { NextRequest, NextResponse } from 'next/server';
import { hashTableToken } from '@/lib/tableToken';
import { outletOpenForOrders, CLOSED_FOR_ORDERS_MESSAGE } from '@/lib/outletAccess';
import { limitRequest } from '@/lib/rateLimit';
import { db, doc, getDoc, runTransaction } from '@/lib/serverFirestore';
import { adminDb } from '@/lib/firebaseAdmin';
import { OCCUPIED, normalizeTableNumber, publicSession, sessionIsStale } from '@/lib/tableSession';
import { randomUUID } from 'crypto';

export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'table', 60, 60_000);
  if (limited) return limited;
  try {
    const { tableNumber, restaurantId, customerCount = 1 } = await req.json();

    const table = normalizeTableNumber(tableNumber);
    if (table === null || typeof restaurantId !== 'string' || !restaurantId || restaurantId.length > 128) {
      return NextResponse.json({ error: 'This QR code is not valid. Please ask the staff for help.' }, { status: 400 });
    }
    if (!(await outletOpenForOrders(restaurantId))) {
      return NextResponse.json({ error: CLOSED_FOR_ORDERS_MESSAGE }, { status: 403 });
    }

    // The outlet must really exist. Without this a made-up restaurantId got a session written under a tenant that
    // is not there.
    const outletSnap = await getDoc(doc(db, 'public_outlets', restaurantId));
    if (!outletSnap.exists()) {
      return NextResponse.json({ error: 'This QR code is not linked to a restaurant. Please ask the staff for help.' }, { status: 404 });
    }
    if (outletSnap.data().table_ordering_enabled === false) {
      return NextResponse.json({ error: 'Table ordering is paused. Please ask the staff for help.' }, { status: 403 });
    }

    // If the outlet has laid out a floor plan, the table must be on it. Otherwise anyone could open (and so block)
    // any table number, including ones that do not exist. An outlet with no floor plan yet accepts any table 1 to 999.
    const floor = await adminDb().collection('floor_tables').where('owner_id', '==', restaurantId).limit(500).get();
    if (!floor.empty && !floor.docs.some((d) => Number(d.data().table_number) === table)) {
      return NextResponse.json({ error: "This table is not on the restaurant's floor plan. Please ask the staff for help." }, { status: 404 });
    }

    const docId = `${restaurantId}_${table}`;
    const docRef = doc(db, 'table_sessions', docId);
    const sessionToken = randomUUID();
    const now = new Date().toISOString();
    const sessionData = {
      id: docId,
      table_number: table,
      restaurant_id: restaurantId,
      status: 'active',
      session_token: '',
      session_token_hash: hashTableToken(sessionToken),
      customer_count: Math.min(50, Math.max(1, Math.floor(Number(customerCount)) || 1)),
      started_at: now,
      last_activity: now,
      orders: [],
      subtotal: 0,
      discount: 0,
      grand_total: 0,
      payment_method: null,
      paid_at: null,
      special_notes: '',
    };

    // The check and the write are one transaction. Before, two guests scanning at the same moment both passed the
    // check and the second write replaced the first guest's token, locking the first guest out of their own table.
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (snap.exists()) {
        const data = snap.data();
        if (OCCUPIED.includes(String(data.status)) && !sessionIsStale(data)) {
          throw Object.assign(new Error('Table just became occupied'), { httpStatus: 409 });
        }
      }
      tx.set(docRef, sessionData);
    });

    return NextResponse.json({
      success: true,
      sessionToken,
      docId,
      session: publicSession(sessionData),
    });
  } catch (caught: unknown) {
    const err = caught as { message?: string; httpStatus?: number; code?: number } | null;
    console.error('Create session error:', err);
    if (err?.httpStatus) return NextResponse.json({ error: err.message }, { status: err.httpStatus });
    return NextResponse.json({ error: 'Something went wrong. Please ask the staff for help.' }, { status: 500 });
  }
}
