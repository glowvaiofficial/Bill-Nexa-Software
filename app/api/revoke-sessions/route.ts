import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';

export const runtime = 'nodejs';

// Signs the owner out of every device by revoking their refresh tokens. Staff logins are
// custom tokens that carry an owner_id claim; they are not affected by this and are
// switched off from the staff page instead.
export async function POST(req: NextRequest) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  const limited = await limitRequest(req, 'revoke_sessions', 5, 60 * 60_000);
  if (limited) return limited;

  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ error: 'Only the owner account can sign out every device.' }, { status: 403 });
    }
    await adminAuth().revokeRefreshTokens(decoded.uid);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('Revoke sessions error:', err);
    const msg = String((err as { message?: string } | null)?.message || '');
    if (msg.includes('FIREBASE_SERVICE_ACCOUNT_JSON')) {
      return NextResponse.json({ error: 'This is not set up yet. The owner must add the service account key.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Your session has expired. Sign in again and retry.' }, { status: 401 });
  }
}
