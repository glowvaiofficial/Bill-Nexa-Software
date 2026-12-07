import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { writeAudit, raiseAlert } from '@/lib/theft/audit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Units short before it counts as a discrepancy, whichever is larger: 2 units, or 5% of the expected stock.
const MIN_UNITS = 2;
const MIN_SHARE = 0.05;

interface CountLine {
  menu_item_id: string;
  name: string;
  qty: number;
}

// The owner counts the tracked menu items. The server compares the count with the previous count minus what was sold
// since, and raises a stock discrepancy alert for anything missing. The first count is the baseline.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_stock_count', 10, 10 * 60_000);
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
  // Owner sessions only: a staff session cannot count stock or see the result.
  if (decoded.staff_id) return NextResponse.json({ error: 'Only the owner can count stock.' }, { status: 403 });
  const ownerId: string = decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;

  const body = await req.json().catch(() => ({}));
  const lines: CountLine[] = (Array.isArray(body.counts) ? body.counts : [])
    .map((c: any) => ({ menu_item_id: String(c?.menu_item_id || ''), name: String(c?.name || '').slice(0, 80), qty: Math.round(Number(c?.qty)) }))
    .filter((c: CountLine) => c.menu_item_id && Number.isFinite(c.qty) && c.qty >= 0 && c.qty <= 100_000);
  if (lines.length === 0) return NextResponse.json({ error: 'Count at least one item.' }, { status: 400 });

  const db = adminDb();
  const stateRef = db.collection('stock_state').doc(ownerId);
  const previous = await stateRef.get();
  const countedAt = new Date().toISOString();
  const newCounts: Record<string, { name: string; qty: number }> = {};
  for (const l of lines) newCounts[l.menu_item_id] = { name: l.name, qty: l.qty };

  if (!previous.exists) {
    await stateRef.set({ owner_id: ownerId, counted_at: countedAt, counts: newCounts });
    return NextResponse.json({ ok: true, baseline: true, discrepancies: [] });
  }

  const prev = previous.data() as { counted_at: string; counts: Record<string, { name: string; qty: number }> };
  const orders = await db.collection('orders').where('owner_id', '==', ownerId).get();
  const sold: Record<string, number> = {};
  for (const d of orders.docs) {
    const o = d.data() as any;
    if (o.is_deleted || String(o.created_at || '') <= prev.counted_at) continue;
    for (const item of Array.isArray(o.items) ? o.items : []) {
      const id = String(item.menu_item_id || '');
      if (id) sold[id] = (sold[id] || 0) + (Number(item.qty) || 0);
    }
  }

  const discrepancies: { menu_item_id: string; name: string; expected: number; counted: number; missing: number }[] = [];
  for (const [id, before] of Object.entries(prev.counts || {})) {
    if (!(id in newCounts)) continue;
    const expected = before.qty - (sold[id] || 0);
    const counted = newCounts[id].qty;
    const missing = expected - counted;
    if (missing >= MIN_UNITS && missing >= expected * MIN_SHARE) {
      discrepancies.push({ menu_item_id: id, name: newCounts[id].name || before.name, expected, counted, missing });
    }
  }

  await stateRef.set({ owner_id: ownerId, counted_at: countedAt, counts: newCounts });

  if (discrepancies.length > 0) {
    const actor = { id: ownerId, name: 'Owner', role: 'owner' };
    const summary = discrepancies.map((d) => `${d.name}: ${d.missing} unaccounted (expected ${d.expected}, counted ${d.counted})`).join('; ');
    await writeAudit({ ownerId, actor, action: 'stock_discrepancy', amount: null, details: { discrepancies, since: prev.counted_at }, req });
    await raiseAlert({ ownerId, type: 'stock_discrepancy', severity: 'high', staff: actor, details: `Stock does not match sales. ${summary}.` });
  }

  return NextResponse.json({ ok: true, baseline: false, discrepancies });
}
