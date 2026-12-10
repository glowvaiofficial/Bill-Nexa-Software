import { verifyGoogleToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { applyAdminBillingAction, AdminBillingAction } from '@/lib/billing';
import { limitRequest } from '@/lib/rateLimit';
import { billingRateLimits } from '@/lib/rateLimits';
import { syncSubscription } from '@/lib/billingSync';
import { syncPrepaidPayments } from '@/lib/billingPrepaid';

export const runtime = 'nodejs';

// Super-admin billing overrides: extend the trial, extend a paid period, grant a paid plan, or lock.
// Only a super admin can call this. Every call needs a reason and is written to admin_audit.
export async function POST(req: NextRequest) {
  const L = (await billingRateLimits()).admin_billing;
  const limited = await limitRequest(req, 'admin_billing', L.max, L.windowMinutes * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });

  let actor: { uid: string; email: string };
  try {
    const decoded = await verifyGoogleToken(token);
    const me = await adminDb().collection('users').doc(decoded.uid).get();
    if (me.data()?.is_super_admin !== true) return NextResponse.json({ error: 'Super admin only.' }, { status: 403 });
    actor = { uid: decoded.uid, email: decoded.email || '' };
  } catch {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const targetUid = typeof body.uid === 'string' ? body.uid.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
  if (!targetUid) return NextResponse.json({ error: 'Choose an outlet.' }, { status: 400 });
  if (reason.length < 3) return NextResponse.json({ error: 'Write a short reason (at least 3 characters).' }, { status: 400 });

  if (body.op?.action === 'sync') {
    // Pull the outlet's subscription and paid invoices from Cashfree, and audit it.
    try {
      const applied = await syncPrepaidPayments(targetUid);
      const subscription = await syncSubscription(targetUid);
      const result = { ...subscription, paid_invoices: applied + subscription.paid_invoices };
      const db = adminDb();
      const snap = await db.collection('users').doc(targetUid).get();
      const d = snap.data() || {};
      await db.collection('admin_audit').doc().set({
        at: new Date().toISOString(),
        actor_uid: actor.uid,
        actor_email: actor.email,
        action: 'billing.sync',
        target_uid: targetUid,
        target_name: d.restaurant_name || null,
        args: { result },
        reason,
      });
      return NextResponse.json({ ok: true, result });
    } catch (err: unknown) {
      return NextResponse.json({ error: (err instanceof Error && err.message) || 'Could not reach Cashfree.' }, { status: 502 });
    }
  }

  const op = parseOp(body.op);
  if (!op) return NextResponse.json({ error: 'Unknown action or value.' }, { status: 400 });

  try {
    const after = await applyAdminBillingAction(targetUid, op, actor, reason);
    return NextResponse.json({ ok: true, after });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err instanceof Error && err.message) || 'Could not apply the change.' }, { status: 400 });
  }
}

function parseOp(raw: any): AdminBillingAction | null {
  if (!raw || typeof raw !== 'object') return null;
  const days = Number(raw.days);
  switch (raw.action) {
    case 'extend_trial':
    case 'extend_paid':
      return Number.isInteger(days) && days >= 1 && days <= 365 ? { action: raw.action, days } : null;
    case 'grant_paid':
      return raw.period === 'monthly' || raw.period === 'yearly' ? { action: 'grant_paid', period: raw.period } : null;
    case 'lock':
      return { action: 'lock' };
    default:
      return null;
  }
}
