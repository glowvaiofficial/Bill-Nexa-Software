import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { writeAudit } from '@/lib/theft/audit';
import { accountStatusOf, STATUS_MESSAGE } from '@/lib/accountStatus';
import { PinError, verifyApproverPin } from '@/lib/theft/pinGuard';
import { findStaffByLoginCode } from '@/lib/staffSecrets';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const ipLimited = await limitRequest(req, 'staff_ip', 30, 15 * 60_000);
  if (ipLimited) return ipLimited;
  try {
    const { code, pin } = await req.json();
    if (typeof code !== 'string' || !/^[a-z0-9]{16,40}$/.test(code) || typeof pin !== 'string' || !/^\d{4}$/.test(pin)) {
      return NextResponse.json({ error: 'Check your link and PIN.' }, { status: 400 });
    }

    const codeLimited = await limitRequest(req, 'staff_code', 10, 15 * 60_000, code);
    if (codeLimited) return codeLimited;

    const found = await findStaffByLoginCode(code);
    if (!found) return NextResponse.json({ error: 'This login link is not valid.' }, { status: 404 });

    const staff = found.data;
    if (!staff.active) return NextResponse.json({ error: 'This account is paused. Ask your manager.' }, { status: 403 });
    // The outlet itself may be paused, banned or locked by the super admin.
    const ownerDoc = await adminDb().collection('users').doc(staff.owner_id).get();
    const ownerStatus = accountStatusOf(ownerDoc.data());
    if (ownerStatus !== 'active') return NextResponse.json({ error: STATUS_MESSAGE[ownerStatus as Exclude<typeof ownerStatus, 'active'>] }, { status: 403 });

    // The PIN is checked with a lockout for this person (three wrong PINs lock sign-in for five minutes), on top of the
    // per-IP and per-link limits above. The sign-in has its own lockout, apart from the one for manager approvals.
    try {
      await verifyApproverPin(String(staff.owner_id), found.id, pin, null, 'login_');
    } catch (err) {
      if (err instanceof PinError) {
        if (err.justLocked) {
          try {
            await writeAudit({
              ownerId: String(staff.owner_id),
              actor: { id: found.id, name: String(staff.name || ''), role: String(staff.role || '') },
              action: 'failed_pin_attempt',
              details: { message: 'Three wrong PINs at staff sign-in' },
              flagged: true,
              flagReason: 'Staff sign-in locked after three wrong PINs',
              req,
            });
          } catch (auditErr) {
            console.warn('Lockout record notice:', auditErr);
          }
        }
        return NextResponse.json({ error: err.message }, { status: err.status === 404 ? 403 : err.status });
      }
      throw err;
    }

    const token = await adminAuth().createCustomToken(`staff_${found.id}`, {
      owner_id: staff.owner_id,
      role: staff.role,
      staff_id: found.id,
      name: staff.name,
    });
    // The sign-in is recorded with the device. A failure to record it never blocks the sign-in.
    try {
      await writeAudit({
        ownerId: staff.owner_id,
        actor: { id: found.id, name: String(staff.name || ''), role: String(staff.role || '') },
        action: 'staff_login',
        details: { sign_in: 'staff code' },
        req,
      });
    } catch (err) {
      console.warn('Sign-in record notice:', err);
    }
    return NextResponse.json({ token, name: staff.name, role: staff.role });
  } catch (caught: unknown) {
    const e = caught as { message?: string; httpStatus?: number; code?: number } | null;
    console.error('Staff login error:', e);
    const msg = String(e?.message || '');
    if (msg.includes('FIREBASE_SERVICE_ACCOUNT_JSON')) {
      return NextResponse.json({ error: 'Staff login is not configured yet. The owner must add the service account key.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Login failed. Try again.' }, { status: 500 });
  }
}
