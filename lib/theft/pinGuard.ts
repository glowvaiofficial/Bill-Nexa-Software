// Approver PIN checks, enforced on the server. A manager's (or owner's) PIN approves a sensitive action.
// Three wrong PINs lock that staff member's approvals for five minutes.
import { createHash } from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { isSecureHash, verifyPin } from '@/lib/pinHash';
import { STAFF_PINS, upgradeLegacyPin } from '@/lib/staffSecrets';

export const PIN_MAX_FAILURES = 3;
export const PIN_LOCK_MINUTES = 5;

export interface PinState {
  failures: number;
  locked_until: number | null;
}

// Pure state machine: given the stored state and the result of an attempt, returns the next state.
export function nextPinState(state: PinState, ok: boolean, now: number): { state: PinState; locked: boolean; justLocked: boolean } {
  if (state.locked_until && state.locked_until > now) return { state, locked: true, justLocked: false };
  if (ok) return { state: { failures: 0, locked_until: null }, locked: false, justLocked: false };
  const failures = state.failures + 1;
  if (failures >= PIN_MAX_FAILURES) {
    return { state: { failures: 0, locked_until: now + PIN_LOCK_MINUTES * 60_000 }, locked: true, justLocked: true };
  }
  return { state: { failures, locked_until: null }, locked: false, justLocked: false };
}

// The old unsalted PIN hash. Kept so existing PINs keep verifying until they are upgraded (see lib/pinHash.ts).
export function pinHash(ownerUid: string, pin: string): string {
  return createHash('sha256').update(`${ownerUid}:${pin}`).digest('hex');
}

export class PinError extends Error {
  constructor(
    public status: number,
    message: string,
    public justLocked = false,
  ) {
    super(message);
  }
}

export interface Approver {
  id: string;
  name: string;
  role: string;
}

// Checks a PIN with the lockout. Approvals need a manager or the owner; pass roles = null to accept any active staff member.
// lockPrefix keeps separate lockouts for separate uses of the same PIN (the sign-in screens use their own), so someone
// guessing at a sign-in screen cannot lock a manager out of approving a void.
export async function verifyApproverPin(
  ownerUid: string,
  staffId: string,
  pin: string,
  roles: readonly string[] | null = ['manager', 'owner'],
  lockPrefix = '',
): Promise<Approver> {
  if (!/^\d{4}$/.test(pin)) throw new PinError(400, 'Enter the 4-digit PIN.');
  const db = adminDb();
  const staffRef = db.collection('staff').doc(staffId);
  const pinRef = db.collection(STAFF_PINS).doc(staffId);
  const lockRef = db.collection('pin_lockouts').doc(`${lockPrefix}${staffId}`);

  // The transaction only records the outcome. Errors are thrown after it commits, because a thrown error
  // inside a Firestore transaction discards its writes, and the failure count must be kept.
  const outcome = await db.runTransaction(async (tx) => {
    const [staffSnap, pinSnap, lockSnap] = await Promise.all([tx.get(staffRef), tx.get(pinRef), tx.get(lockRef)]);
    const staff = staffSnap.data();
    if (!staff || staff.owner_id !== ownerUid || !staff.active) {
      return { error: new PinError(404, 'That approver is not active on this outlet.') };
    }
    if (roles && !roles.includes(String(staff.role))) {
      return { error: new PinError(403, 'Only a manager or the owner can approve this.') };
    }

    // The PIN lives in staff_pins; a person not migrated yet still has it on their staff document.
    const pinData = pinSnap.data();
    const stored = pinData && pinData.owner_id === ownerUid ? pinData.pin : staff.pin_hash;
    const state = (lockSnap.data() as PinState | undefined) ?? { failures: 0, locked_until: null };
    // A locked person is refused without checking the PIN at all (no free guesses while locked).
    const alreadyLocked = !!state.locked_until && state.locked_until > Date.now();
    const ok = alreadyLocked ? false : await verifyPin(stored, ownerUid, pin);
    const result = nextPinState(state, ok, Date.now());
    tx.set(lockRef, { ...result.state, updated_at: new Date().toISOString() });

    if (result.locked) {
      const minutes = Math.ceil(((result.state.locked_until ?? Date.now()) - Date.now()) / 60_000);
      return { error: new PinError(423, `Too many wrong PINs. Approvals are locked for ${minutes} minutes.`, result.justLocked) };
    }
    if (!ok) return { error: new PinError(401, 'Wrong PIN.') };
    return {
      approver: { id: staffSnap.id, name: String(staff.name || ''), role: String(staff.role) },
      legacy: !isSecureHash(stored),
    };
  });
  if (outcome.error) throw outcome.error;
  // A correct PIN on an old-format hash is upgraded now. A failure here never blocks the sign-in.
  if (outcome.legacy) await upgradeLegacyPin(ownerUid, staffId, pin).catch((err) => console.warn('PIN upgrade notice:', err));
  return outcome.approver as Approver;
}
