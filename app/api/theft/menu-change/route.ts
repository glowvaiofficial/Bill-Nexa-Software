import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { writeAudit, raiseAlert } from '@/lib/theft/audit';
import { roleCan } from '@/lib/staffPermissions';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Records a menu change: a price change (owner only), a new item, or a deleted item. The change itself is saved by the
// app; this writes the audit record and, for prices, alerts the owner. Before and after values are kept.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_menu_change', 60, 10 * 60_000);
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
  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const actor = decoded.staff_id
    ? { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') }
    : { id: decoded.uid as string, name: 'Owner', role: 'owner' };

  const body = await req.json().catch(() => ({}));
  const kind = body.kind;
  const itemName = typeof body.item_name === 'string' ? body.item_name.trim().slice(0, 120) : '';
  if (!itemName) return NextResponse.json({ error: 'Name the item.' }, { status: 400 });
  if (!['price_changed', 'menu_item_added', 'menu_item_deleted'].includes(kind)) {
    return NextResponse.json({ error: 'Unknown menu change.' }, { status: 400 });
  }

  if (actor.role !== 'owner') {
    const permissions = (await adminDb().collection('users').doc(ownerId).get()).data()?.role_permissions;
    // Prices are owner-only. Adding or deleting items follows the matrix.
    if (kind === 'price_changed') return NextResponse.json({ error: 'Only the owner can change prices.' }, { status: 403 });
    const action = kind === 'menu_item_added' ? 'add_menu_items' : 'delete_menu_items';
    if (!roleCan(permissions, actor.role, action as any)) return NextResponse.json({ error: 'Your role cannot change the menu.' }, { status: 403 });
  }

  const before = body.before ?? null;
  const after = body.after ?? null;
  const amount = kind === 'price_changed' && typeof after?.price === 'number' ? after.price : null;

  await writeAudit({
    ownerId, actor, action: kind, amount, details: { item: itemName, before, after }, req,
  });
  if (kind === 'price_changed') {
    await raiseAlert({
      ownerId, type: 'price_changed', severity: 'medium', staff: actor, amount,
      details: `${itemName}: price changed from ₹${before?.price ?? '—'} to ₹${after?.price ?? '—'} by ${actor.name}.`,
    });
  }

  return NextResponse.json({ ok: true });
}
