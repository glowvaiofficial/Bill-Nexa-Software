import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { writeAudit, raiseAlert, alertSettingsFor } from '@/lib/theft/audit';
import { outletBlocked } from '@/lib/accountStatus';
import { staffSessionBlocked } from '@/lib/staffSession';
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = 'nodejs';

// Records a discount a staff member has saved on a bill or table, in Theft Control. The server reads the saved
// document first and records only what it actually holds, so the log cannot claim a discount that was not saved.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'theft_discount_log', 60, 10 * 60_000);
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
  if (!decoded.staff_id) return NextResponse.json({ ok: true, logged: false });

  const ownerId: string = decoded.owner_id || decoded.uid;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const actor = { id: String(decoded.staff_id), name: String(decoded.name || 'Staff'), role: String(decoded.role || 'cashier') };

  const body = await req.json().catch(() => ({}));
  const target = typeof body.target === 'string' ? body.target : '';
  const amount = Number(body.amount);
  if (!/^(orders|table_sessions)\/[A-Za-z0-9_-]{1,160}$/.test(target) || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Nothing to log.' }, { status: 400 });
  }

  const [collection, id] = target.split('/');
  const snap = await adminDb().collection(collection).doc(id).get();
  const saved = snap.exists ? (snap.data() as any) : null;
  const ownerField = collection === 'orders' ? saved?.owner_id : saved?.restaurant_id;
  if (!saved || ownerField !== ownerId || Number(saved.discount) !== amount) {
    return NextResponse.json({ ok: true, logged: false });
  }

  await writeAudit({
    ownerId, actor, action: 'discount_applied', amount,
    details: { target, approval_id: saved.discount_approval_id ?? null },
    flagged: false, req,
  });

  const settings = await alertSettingsFor(ownerId);
  const orderId = collection === 'orders' ? id : null;
  const subtotal = Number(saved.subtotal) || (Number(saved.total) || 0) + amount;
  const percent = subtotal > 0 ? (amount / subtotal) * 100 : 0;
  if (settings.discount_alert && percent >= settings.discount_alert_percent) {
    await raiseAlert({
      ownerId, type: 'discount_alert', staff: actor, amount, orderId,
      severity: percent >= 25 ? 'high' : 'medium',
      details: `${actor.name} applied a ${percent.toFixed(0)}% discount (₹${amount}).`,
    });
  }

  if (settings.daily_discount_alert) {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const db = adminDb();
    const todays = await db.collection('audit_logs').where('owner_id', '==', ownerId).where('action_type', '==', 'discount_applied').get();
    const total = todays.docs
      .filter((d) => new Date(String(d.data().timestamp)).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) === today)
      .reduce((sum, d) => sum + (Number(d.data().amount) || 0), 0);
    if (total >= settings.daily_discount_threshold) {
      const already = await db.collection('theft_alerts').where('owner_id', '==', ownerId).where('alert_type', '==', 'daily_discount_limit').get();
      const alertedToday = already.docs.some((d) => new Date(String(d.data().timestamp)).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) === today);
      if (!alertedToday) {
        await raiseAlert({
          ownerId, type: 'daily_discount_limit', staff: actor, amount: total, orderId: null, severity: 'high',
          details: `Today's discounts have reached ₹${total}, above your ₹${settings.daily_discount_threshold} limit.`,
        });
      }
    }
  }

  return NextResponse.json({ ok: true, logged: true });
}
