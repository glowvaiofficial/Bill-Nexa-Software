import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // NOTE: Firebase Auth state lives client-side only (no server-verifiable session cookie),
  // so this middleware cannot itself check "is this request authenticated" without adding a
  // Firebase Admin SDK service account. Real enforcement is Firestore security rules
  // (firestore.rules) — every read/write is rejected server-side unless request.auth.uid
  // matches the document's owner_id. This middleware is kept only to centralize the public
  // route list and as a hook point if a verified session cookie is added later.
  //
  // /admin2006 is intentionally NOT exempted here — its own page gates on a real signed-in
  // Firebase user with is_super_admin == true (checked against Firestore), not a client PIN.
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
