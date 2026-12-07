import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { limitRequest } from '@/lib/rateLimit';
import { validateOutletSetup, FIELD_LABEL } from '@/lib/outletSetup';
import { ensureTrialStarted } from '@/lib/billing';

export const runtime = 'nodejs';

// Owner setup: validates every field of the outlet, saves it, and starts the free trial the first time
// setup is complete. Validation runs here as well as in the browser, so a bad value cannot be saved by
// calling the API directly. The trial dates are written only by the server.
export async function POST(req: NextRequest) {
  const limited = await limitRequest(req, 'outlet_setup', 20, 10 * 60_000);
  if (limited) return limited;

  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });

  let uid: string;
  let email = '';
  try {
    const decoded = await verifyOwnerOrStaffToken(token);
    // Staff sign in with a claim carrying their outlet's id. Only the owner account sets up the outlet.
    if (decoded.owner_id && decoded.owner_id !== decoded.uid) {
      return NextResponse.json({ error: 'Only the owner account can set up the outlet.' }, { status: 403 });
    }
    uid = decoded.uid;
    email = decoded.email || '';
  } catch {
    return NextResponse.json({ error: 'Sign in again to continue.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Check the details and try again.' }, { status: 400 });
  }

  const { errors, value } = validateOutletSetup({ ...body, email: body.email || email });
  if (!value) {
    const fields = Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v]));
    const first = Object.keys(errors)[0] as keyof typeof FIELD_LABEL | undefined;
    return NextResponse.json(
      { error: first ? `${FIELD_LABEL[first]}: ${errors[first]}` : 'Check the details and try again.', fields },
      { status: 400 },
    );
  }

  try {
    const db = adminDb();
    const userRef = db.collection('users').doc(uid);
    const batch = db.batch();
    batch.set(
      userRef,
      {
        owner_name: value.owner_name,
        email: value.email,
        phone: value.phone,
        restaurant_name: value.restaurant_name,
        business_type: value.business_type,
        address: value.address,
        state: value.state,
        fssai_no: value.fssai_no,
        gstin: value.gstin,
        gst_default_rate: value.gst_default_rate,
        order_types: value.order_types,
        table_count: value.table_count,
        upi_id: value.upi_id,
        default_paper_width: value.paper_width,
      },
      { merge: true },
    );
    batch.set(
      db.collection('public_outlets').doc(uid),
      {
        name: value.restaurant_name,
        phone: value.phone,
        address: value.address,
        state: value.state,
        fssai_no: value.fssai_no,
        gstin: value.gstin,
        upi_id: value.upi_id,
      },
      { merge: true },
    );
    await batch.commit();
    // The trial runs from registration, not from setup, so setup only fills in the details.
    await ensureTrialStarted(uid);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Outlet setup failed:', err);
    return NextResponse.json({ error: 'Could not save your details. Check your connection and try again.' }, { status: 500 });
  }
}
