import { NextRequest, NextResponse } from 'next/server';
import { verifyCashfreeWebhook } from '@/lib/cashfree';
import { syncPaymentLink, sweepOpenPayments } from '@/lib/billingPrepaid';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Cashfree posts payment events here. Set this URL in the Cashfree dashboard (Developers, Webhooks):
//   https://<your-domain>/api/billing/cashfree-webhook
// Every call is checked against the signature over the raw body. The body is never trusted for the outcome:
// the payment link is read back from Cashfree and our record moves to match, so a replayed or forged event
// cannot extend anyone's plan. Anything that fails returns 500 so Cashfree retries.
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-webhook-signature') || '';
  const timestamp = req.headers.get('x-webhook-timestamp') || '';

  let valid = false;
  try {
    valid = !!signature && !!timestamp && verifyCashfreeWebhook(rawBody, signature, timestamp);
  } catch (err) {
    console.error('Cashfree webhook is not configured:', err);
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }
  if (!valid) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });

  let event: any = {};
  try {
    event = JSON.parse(rawBody);
  } catch {
    // Cashfree's dashboard test ping may not be JSON; a valid signature is enough to acknowledge it.
    return NextResponse.json({ ok: true });
  }

  const data = event?.data || {};
  const linkId: string = String(data.link_id || data.order?.order_tags?.link_id || '');
  try {
    if (linkId) await syncPaymentLink(linkId);
    else await sweepOpenPayments();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Cashfree webhook failed:', err);
    return NextResponse.json({ error: 'Could not process the event' }, { status: 500 });
  }
}
