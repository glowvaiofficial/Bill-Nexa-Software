import { NextRequest, NextResponse } from 'next/server';
import { runPaymentSweep } from '@/lib/paymentSweep';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Scheduled sync (see vercel.json). Checks every open payment with Cashfree, so a payment is recorded
// even when the customer never came back and the webhook was missed. Vercel sends CRON_SECRET as the
// bearer token; anything else is refused.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET || '';
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 401 });
  }
  try {
    return NextResponse.json(await runPaymentSweep('scheduled'));
  } catch (err) {
    console.error('Scheduled payment sync failed:', err);
    return NextResponse.json({ error: 'Sync failed.' }, { status: 502 });
  }
}
