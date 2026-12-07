// Server-side check: can customers place new orders with this outlet right now?
// An outlet whose trial has ended and has no active plan cannot take new orders. Nothing else changes:
// open table bills can still be requested, staff can still use the POS, and no data is removed.
import { adminDb } from '@/lib/firebaseAdmin';
import { accessFor } from '@/lib/billingAccess';
import { accountStatusOf } from '@/lib/accountStatus';

export async function outletOpenForOrders(ownerUid: string): Promise<boolean> {
  if (!ownerUid) return false;
  const snap = await adminDb().collection('users').doc(ownerUid).get();
  const user = snap.data();
  // No owner record: nothing to check against, so the existing outlet checks decide.
  if (!user) return true;
  if (user.is_super_admin === true) return true;
  // A paused, banned or locked outlet takes no new customer orders.
  if (accountStatusOf(user) !== 'active') return false;
  return accessFor(user, new Date()).state !== 'locked';
}

export const CLOSED_FOR_ORDERS_MESSAGE = 'This restaurant is not taking orders right now. Please ask the staff for help.';
