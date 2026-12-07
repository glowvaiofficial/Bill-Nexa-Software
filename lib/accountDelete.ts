// Permanent removal of an outlet account: its records in every collection, its staff logins and its owner login.
// Used by the admin panel's Kick. It refuses an outlet that has payment history or a live subscription, because
// those must be kept for accounting or cancelled first. Each deletion is summarised in admin_audit (no personal data).
import { FieldPath } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

// Every collection that holds records with an owner_id field.
const OWNER_COLLECTIONS = [
  'menu_items', 'menu_categories', 'floor_tables', 'shifts', 'shift_logs', 'orders', 'kitchen_tickets', 'products',
  'loyalty', 'coupons', 'cash_drawer', 'customers', 'voids', 'batches', 'staff', 'raw_materials', 'expenses',
  'employees', 'audit_logs', 'theft_alerts', 'shift_sessions', 'shift_approvals', 'discount_approvals',
  'staff_meals', 'due_payments', 'staff_links', 'staff_pins', 'stock_logs', 'purchases', 'suppliers', 'returns', 'campaigns', 'receipts', 'activity_days',
];

const BATCH = 400;

async function deleteQuery(query: FirebaseFirestore.Query): Promise<number> {
  let total = 0;
  for (;;) {
    const snap = await query.limit(BATCH).get();
    if (snap.empty) break;
    const batch = adminDb().batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    total += snap.size;
    if (snap.size < BATCH) break;
  }
  return total;
}

export class DeleteRefused extends Error {}

export async function deleteOutletCompletely(uid: string): Promise<Record<string, number>> {
  const db = adminDb();
  const userRef = db.collection('users').doc(uid);
  const user = await userRef.get();
  if (!user.exists) throw new DeleteRefused('That outlet was not found.');
  const data = user.data() || {};
  if (data.is_super_admin === true) throw new DeleteRefused('A super admin account cannot be deleted here.');

  // Refuse while money is involved: payment history must be kept, and a live subscription must be cancelled first.
  // These collections store the outlet under owner_uid (not owner_id), so that is the field to look for. Searching
  // owner_id found nothing, which meant an outlet with payment history was never refused.
  const payments = await db.collection('billing_payments').where('owner_uid', '==', uid).limit(1).get();
  const ledger = await db.collection('billing_ledger').where('owner_uid', '==', uid).limit(1).get();
  if (!payments.empty || !ledger.empty) {
    throw new DeleteRefused('This outlet has payment history. Its payment records must be kept, so it cannot be deleted.');
  }
  const subscriptionStatus = String(data.razorpay_status || '');
  if (data.razorpay_subscription_id && !['cancelled', 'completed', ''].includes(subscriptionStatus)) {
    throw new DeleteRefused('This outlet has a live Razorpay subscription. Cancel it first, or the charges would continue.');
  }

  const counts: Record<string, number> = {};
  const staffSnap = await db.collection('staff').where('owner_id', '==', uid).get();
  const staffIds = staffSnap.docs.map((d) => d.id);

  for (const c of OWNER_COLLECTIONS) {
    counts[c] = await deleteQuery(db.collection(c).where('owner_id', '==', uid));
  }
  counts.table_sessions = await deleteQuery(db.collection('table_sessions').where('restaurant_id', '==', uid));

  // Records keyed by id, not by an owner field: they start with the outlet's uid.
  for (const c of ['opening_balances', 'counters']) {
    const range = db.collection(c)
      .where(FieldPath.documentId(), '>=', uid + '_')
      .where(FieldPath.documentId(), '<', uid + '_');
    counts[c] = await deleteQuery(range);
  }
  await db.collection('stock_state').doc(uid).delete().catch(() => undefined);
  await db.collection('public_outlets').doc(uid).delete().catch(() => undefined);

  // Staff sign-in and PIN lockout records.
  for (const id of staffIds) {
    for (const key of [id, `login_${id}`, `switch_${id}`]) await db.collection('pin_lockouts').doc(key).delete().catch(() => undefined);
  }
  const auth = adminAuth();
  for (const id of staffIds) await auth.deleteUser('staff_' + id).catch(() => undefined);

  // The owner's profile and login.
  await userRef.delete();
  await auth.deleteUser(uid).catch(() => undefined);

  counts.staff_logins = staffIds.length;
  return counts;
}
