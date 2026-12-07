// Brings an outlet's payment and subscription state up to date from Razorpay. Used by the webhook
// (every invoice.paid) and by the owner's "check payment status" button, so both paths agree.
//
// Money is only ever counted from billing_ledger rows with type invoice.paid. Each invoice has one row
// (id inv_<invoice id>), so an invoice seen by both the webhook and a status check is counted once.
import { adminDb } from '@/lib/firebaseAdmin';
import { appStatusForSubscription, fetchSubscription, razorpay } from '@/lib/billing';

export async function fetchPaidInvoices(subscriptionId: string): Promise<any[]> {
  const list = await razorpay<{ items: any[] }>('GET', `/invoices?subscription_id=${encodeURIComponent(subscriptionId)}&count=100`);
  return (list.items || []).filter((inv) => inv.status === 'paid');
}

// Writes one ledger row per paid invoice, then sets the owner's totals from the ledger.
export async function recordInvoiceRow(ownerUid: string, invoice: any) {
  const db = adminDb();
  await db.collection('billing_ledger').doc(`inv_${invoice.id}`).set(
    {
      type: 'invoice.paid',
      owner_uid: ownerUid,
      subscription_id: invoice.subscription_id || null,
      status: invoice.status || 'paid',
      plan: null,
      amount_paid: Number(invoice.amount_paid) || 0,
      currency: invoice.currency || 'INR',
      invoice_id: invoice.id,
      invoice_number: invoice.invoice_number || null,
      invoice_url: invoice.short_url || null,
      payment_id: invoice.payment_id || null,
      event_at: unixToIso(invoice.paid_at) || new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    { merge: true },
  );
  await refreshPaymentTotals(ownerUid);
}

// Sets last_paid_at and paid_total_paise on the outlet from its invoice.paid ledger rows.
export async function refreshPaymentTotals(ownerUid: string) {
  const db = adminDb();
  const rows = await db.collection('billing_ledger').where('owner_uid', '==', ownerUid).where('type', '==', 'invoice.paid').get();
  let total = 0;
  let last: string | null = null;
  rows.docs.forEach((d) => {
    const r = d.data();
    total += Number(r.amount_paid) || 0;
    const when = r.event_at as string | undefined;
    if (when && (!last || when > last)) last = when;
  });
  await db.collection('users').doc(ownerUid).set(
    { last_paid_at: last, paid_total_paise: total, payments_checked_at: new Date().toISOString() },
    { merge: true },
  );
}

// Reads the outlet's Razorpay subscription and its paid invoices, and updates the outlet to match.
export async function syncSubscription(ownerUid: string): Promise<{ status: string | null; paid_invoices: number }> {
  const db = adminDb();
  const ref = db.collection('users').doc(ownerUid);
  const user = (await ref.get()).data() || {};
  const subId = user.razorpay_subscription_id as string | undefined;
  if (!subId) return { status: null, paid_invoices: 0 };

  const sub = await fetchSubscription(subId);
  const status = String(sub?.status || '');
  const update: Record<string, unknown> = {
    razorpay_status: status,
    razorpay_updated_at: new Date().toISOString(),
  };
  const appStatus = appStatusForSubscription(status, sub.current_end ? Number(sub.current_end) : null);
  if (appStatus) update.subscription_status = appStatus;
  if (appStatus === 'active' && sub.current_end) {
    update.subscription_expires_at = new Date(Number(sub.current_end) * 1000).toISOString();
    update.subscription_current_end = update.subscription_expires_at;
    update.subscription_current_start = unixToIso(sub.current_start);
  }
  if (sub.start_at) update.subscription_start_at = unixToIso(sub.start_at);
  await ref.set(update, { merge: true });

  const invoices = await fetchPaidInvoices(subId);
  for (const inv of invoices) await recordInvoiceRow(ownerUid, inv);
  if (invoices.length === 0) await refreshPaymentTotals(ownerUid);
  return { status, paid_invoices: invoices.length };
}

function unixToIso(value: unknown): string | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null;
}
