// Runs one pass over every open payment and records when it ran and what it found. The scheduled job and
// the admin panel both use this, so the admin can always see when payments were last checked.
import { adminDb } from '@/lib/firebaseAdmin';
import { sweepOpenPayments } from '@/lib/billingPrepaid';

export async function runPaymentSweep(source: 'scheduled' | 'admin' | 'owner') {
  const startedAt = new Date().toISOString();
  const ref = adminDb().collection('system').doc('payments_sweep');
  try {
    const result = await sweepOpenPayments();
    await ref.set({ source, started_at: startedAt, finished_at: new Date().toISOString(), ok: true, ...result });
    return { ok: true as const, ...result };
  } catch (err: any) {
    await ref.set({ source, started_at: startedAt, finished_at: new Date().toISOString(), ok: false, error: String(err?.message || err) });
    throw err;
  }
}
