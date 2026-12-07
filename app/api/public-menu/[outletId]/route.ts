import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { outletOpenForOrders } from '@/lib/outletAccess';

export const runtime = 'nodejs';

// The public menu for the online ordering page and the table QR page. Guests have no account, so
// this is the one way they read a restaurant's menu. Firestore rules no longer let anonymous
// clients list menu_items or menu_categories, so scraping every outlet's menu means going through
// this route, where each IP is rate limited per outlet.

function plain(value: unknown): unknown {
  if (value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, plain(v)]));
  }
  return value;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ outletId: string }> }) {
  const { outletId: raw } = await params;
  const outletId = (raw || '').trim();
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(outletId)) {
    return NextResponse.json({ error: 'Unknown restaurant link.' }, { status: 400 });
  }

  const limited = await limitRequest(req, 'public_menu', 60, 10 * 60_000, outletId);
  if (limited) return limited;

  try {
    const db = adminDb();
    const [outletSnap, catSnap, itemSnap] = await Promise.all([
      db.collection('public_outlets').doc(outletId).get(),
      db.collection('menu_categories').where('owner_id', '==', outletId).get(),
      db.collection('menu_items').where('owner_id', '==', outletId).get(),
    ]);

    const categories = catSnap.docs
      .map((d) => plain({ id: d.id, ...d.data() }) as { sort_order?: number })
      .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    const items = itemSnap.docs.map((d) => plain({ id: d.id, ...d.data() }));

    return NextResponse.json(
      { outlet: outletSnap.exists ? plain(outletSnap.data()) : {}, categories, items, orders_open: await outletOpenForOrders(outletId) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('Public menu load failed:', err);
    return NextResponse.json({ error: 'Could not load the menu. Please try again.' }, { status: 500 });
  }
}
