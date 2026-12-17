import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return NextResponse.json({ error: 'Missing Authorization token.' }, { status: 401 });
    }
    const decoded = await adminAuth().verifyIdToken(match[1]);
    const token = await adminAuth().createCustomToken(decoded.uid, {
      owner_id: decoded.uid,
      role: 'owner',
      email: decoded.email || '',
      email_verified: true,
    });
    return NextResponse.json({ token });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to create mobile session.';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
