import { verifyGoogleToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { AccountStatus, accountStatusOf } from '@/lib/accountStatusCore';
import { deleteOutletCompletely, DeleteRefused } from '@/lib/accountDelete';

export const runtime = 'nodejs';

type Action = 'kick' | 'pause' | 'ban' | 'lock' | 'restore';
const ACTIONS: Action[] = ['kick', 'pause', 'ban', 'lock', 'restore'];

// Super-admin account controls for an outlet. Every change needs a reason and is written to admin_audit with the
// before and after state. The outlet's own sessions are ended on every change, so the new state takes effect at once
// for the server; the database rules pick it up on the next token refresh (at most an hour).
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'admin_account_control', 60, 10 * 60_000);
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
  const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
  const action = body.action as Action;
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
  if (!uid) return NextResponse.json({ error: 'Choose an outlet.' }, { status: 400 });
  if (!ACTIONS.includes(action)) return NextResponse.json({ error: 'Choose an action.' }, { status: 400 });
  if (reason.length < 3) return NextResponse.json({ error: 'Write a short reason (at least 3 characters).' }, { status: 400 });
  if (uid === actor.uid) return NextResponse.json({ error: 'You cannot change your own account here.' }, { status: 400 });

  const db = adminDb();
  const auth = adminAuth();
  const userRef = db.collection('users').doc(uid);

  // Kick removes the outlet permanently: its records, its staff logins and its owner login. The outlet's name must be
  // typed to confirm, and the removal is summarised in the audit log.
  if (action === 'kick') {
    const target = await userRef.get();
    if (!target.exists) return NextResponse.json({ error: 'That outlet was not found.' }, { status: 404 });
    const name = String(target.data()?.restaurant_name || '').trim();
    const typed = typeof body.confirm_name === 'string' ? body.confirm_name.trim() : '';
    if (!name || typed.toLowerCase() !== name.toLowerCase()) {
      return NextResponse.json({ error: `To remove this outlet, type its name exactly: ${name || '(no name set)'}` }, { status: 400 });
    }
    try {
      const counts = await deleteOutletCompletely(uid);
      await db.collection('admin_audit').doc().set({
        at: new Date().toISOString(),
        actor_uid: actor.uid,
        actor_email: actor.email,
        target_uid: uid,
        action: 'account.deleted',
        reason,
        before: { restaurant_name: name },
        after: { deleted: true },
        removed_counts: counts,
      });
      return NextResponse.json({ ok: true, deleted: true, removed_counts: counts });
    } catch (err) {
      if (err instanceof DeleteRefused) return NextResponse.json({ error: err.message }, { status: 409 });
      throw err;
    }
  }
  const before = await userRef.get();
  if (!before.exists) return NextResponse.json({ error: 'That outlet was not found.' }, { status: 404 });
  if (before.data()?.is_super_admin === true) return NextResponse.json({ error: 'A super admin account cannot be changed here.' }, { status: 400 });

  const previous = accountStatusOf(before.data());
  const next: AccountStatus = action === 'restore' ? 'active' : (action === 'pause' ? 'paused' : action === 'ban' ? 'banned' : 'locked');

  // Sign-in: banned and locked outlets cannot sign in at all. Restoring turns it back on.
  const disabled = next === 'banned' || next === 'locked';
  // An outlet that has never signed in has no login record yet. Create it first, so the status is kept for its first
  // sign-in. A failure here must stop the change, not be ignored.
  try {
    await auth.getUser(uid);
  } catch {
    await auth.createUser({ uid, disabled });
  }
  await auth.updateUser(uid, { disabled });
  await auth.setCustomUserClaims(uid, next === 'active' ? {} : { account_status: next });

  // End every session of the outlet's owner and its staff now. They sign in again (if allowed) and get the new state.
  await auth.revokeRefreshTokens(uid).catch(() => undefined);
  const staff = await db.collection('staff').where('owner_id', '==', uid).get();
  for (const s of staff.docs) {
    await auth.revokeRefreshTokens('staff_' + s.id).catch(() => undefined);
  }

  await userRef.set({
    account_status: next,
    account_status_reason: reason,
    account_status_at: new Date().toISOString(),
    account_status_by: actor.email || actor.uid,
  }, { merge: true });

  await db.collection('admin_audit').doc().set({
    at: new Date().toISOString(),
    actor_uid: actor.uid,
    actor_email: actor.email,
    target_uid: uid,
    action: `account.${action}`,
    reason,
    before: { account_status: previous },
    after: { account_status: next },
    staff_sessions_ended: staff.size,
  });

  return NextResponse.json({ ok: true, account_status: next, sessions_ended: true, staff_sessions_ended: staff.size });
}
