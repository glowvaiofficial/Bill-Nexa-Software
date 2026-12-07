import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { appStatusForSubscription, verifyWebhookSignature } from '@/lib/billing';
import { recordInvoiceRow } from '@/lib/billingSync';
import { syncPaymentLink } from '@/lib/billingPrepaid';

export const runtime = 'nodejs';

// Razorpay posts every subscription change here. Configure this URL in the Razorpay dashboard:
//   Settings → Webhooks → Add New Webhook → https://<your-vercel-domain>/api/billing/razorpay-webhook
// with the secret stored in RAZORPAY_WEBHOOK_SECRET and the events listed in docs/BILLING_SETUP.md.
//
// Each call is checked against the signature over the raw body, and each event id is recorded so a
// retry never applies the same change twice. Anything that fails returns 500 so Razorpay retries.
//
// Written for the owner's billing history (billing_ledger):
//   - every subscription event (activated, charged, paused, cancelled, ...)
//   - every paid invoice (invoice.paid), which is also what marks the outlet as paid

const ACTIVE_EVENTS = new Set(['subscription.activated', 'subscription.charged', 'subscription.resumed']);

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const eventId = req.headers.get('x-razorpay-event-id') || '';

  let valid = false;
  try {
    valid = !!signature && verifyWebhookSignature(rawBody, signature);
  } catch (err) {
    console.error('Razorpay webhook is not configured:', err);
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }
  if (!valid) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const db = adminDb();
  if (eventId) {
    try {
      // create() fails if this event was already processed, which makes retries harmless.
      await db.collection('razorpay_events').doc(eventId).create({ type: event.event, received_at: new Date().toISOString() });
    } catch (err: unknown) {
      const failure = err as { code?: number; message?: string } | null;
      if (failure?.code === 6 || /already exists/i.test(String(failure?.message))) {
        return NextResponse.json({ ok: true, duplicate: true });
      }
      throw err;
    }
  }

  const eventType = String(event.event || '');
  try {
    if (eventType.startsWith('subscription.')) {
      const entity = event.payload?.subscription?.entity;
      const ownerUid = await applySubscriptionEvent(eventType, entity);
      if (ownerUid) {
        await writeLedger(db, eventId, {
          type: eventType,
          owner_uid: ownerUid,
          subscription_id: entity.id,
          status: entity.status || null,
          plan: entity.notes?.plan || null,
          amount_paid: null,
          currency: 'INR',
          invoice_id: null,
          invoice_number: null,
          invoice_url: null,
          payment_id: null,
          event_at: unixToIso(entity.current_start),
        });
      }
    } else if (eventType.startsWith('payment_link.')) {
      // Prepaid payments (1, 3, 6 or 12 months): paid, partly paid, expired or cancelled. The same sync
      // decides the outcome as the return page and the scheduled check, so a retry cannot change it.
      const referenceId = event.payload?.payment_link?.entity?.reference_id;
      if (referenceId) await syncPaymentLink(String(referenceId));
    } else if (eventType === 'payment.failed') {
      // A failed attempt keeps the link open. Its reason is recorded by the next sync of that link.
      const referenceId = event.payload?.payment_link?.entity?.reference_id;
      if (referenceId) await syncPaymentLink(String(referenceId));
    } else if (eventType === 'invoice.paid') {
      const invoice = event.payload?.invoice?.entity;
      const ownerUid = await resolveOwnerUid(db, invoice?.subscription_id, invoice?.notes?.owner_uid);
      if (ownerUid && invoice?.id) await recordInvoiceRow(ownerUid, invoice);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Razorpay webhook processing failed:', eventType, err);
    // Forget the event so Razorpay's retry is applied, instead of being skipped as a duplicate.
    if (eventId) await db.collection('razorpay_events').doc(eventId).delete().catch(() => {});
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}

async function resolveOwnerUid(db: FirebaseFirestore.Firestore, subscriptionId: string | undefined, notesOwner?: string): Promise<string | undefined> {
  if (notesOwner) return notesOwner;
  if (!subscriptionId) return undefined;
  const match = await db.collection('users').where('razorpay_subscription_id', '==', subscriptionId).limit(1).get();
  return match.empty ? undefined : match.docs[0].id;
}

// Returns the owner's uid when the event belongs to one of our accounts, otherwise undefined.
async function applySubscriptionEvent(eventType: string, entity: any): Promise<string | undefined> {
  if (!entity?.id) return undefined;
  const db = adminDb();
  const ownerUid = await resolveOwnerUid(db, entity.id, entity.notes?.owner_uid);
  if (!ownerUid) return undefined; // Not one of ours.

  const status = String(entity.status || '');
  const update: Record<string, unknown> = {
    razorpay_subscription_id: entity.id,
    razorpay_status: status,
    razorpay_last_event: eventType,
    razorpay_updated_at: new Date().toISOString(),
  };
  if (entity.notes?.plan) update.razorpay_plan = entity.notes.plan;

  const appStatus = appStatusForSubscription(status, entity.current_end ? Number(entity.current_end) : null);
  if (appStatus) update.subscription_status = appStatus;
  if (appStatus === 'active' && entity.current_end) {
    update.subscription_expires_at = new Date(Number(entity.current_end) * 1000).toISOString();
    update.subscription_current_end = update.subscription_expires_at;
    update.subscription_current_start = unixToIso(entity.current_start);
  }
  if (entity.start_at) update.subscription_start_at = unixToIso(entity.start_at);

  await db.collection('users').doc(ownerUid).set(update, { merge: true });
  return ownerUid;
}

// One row per event. The row id is the Razorpay event id, so a row is never written twice.
async function writeLedger(db: FirebaseFirestore.Firestore, eventId: string, row: Record<string, unknown>) {
  const id = eventId || db.collection('billing_ledger').doc().id;
  await db.collection('billing_ledger').doc(id).set({ ...row, created_at: new Date().toISOString() });
}

function unixToIso(value: unknown): string | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null;
}
