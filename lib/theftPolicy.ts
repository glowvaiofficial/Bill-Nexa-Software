// Whether a staff member's bill void needs a manager's PIN. The same rule runs in the browser (to show the
// PIN box) and on the server (to enforce it), so the two cannot disagree.
//
// Small outlets (a cloud kitchen, a kirana, a stall run by one person) void without a PIN. Bigger places
// (restaurants, bars, outlets with many tables) keep the manager check. The owner can override this in settings.

export const VOID_APPROVAL_MODES = ['auto', 'always', 'never'] as const;
export type VoidApprovalMode = (typeof VOID_APPROVAL_MODES)[number];

export const VOID_APPROVAL_LABEL: Record<VoidApprovalMode, string> = {
  auto: 'Automatic (by outlet size)',
  always: 'Always ask a manager',
  never: 'Never ask (staff void freely)',
};

// Business types that run a dining room, so they are treated as bigger outlets by default.
const DINING_BUSINESS_TYPES = ['Restaurant', 'Bar & Pub'];
const BIG_OUTLET_TABLES = 10;

export interface VoidPolicyInput {
  void_approval?: string | null;
  business_type?: string | null;
  table_count?: number | null;
}

export function voidNeedsApproval(profile: VoidPolicyInput | null | undefined): boolean {
  const mode = (VOID_APPROVAL_MODES as readonly string[]).includes(profile?.void_approval || '')
    ? (profile?.void_approval as VoidApprovalMode)
    : 'auto';
  if (mode === 'always') return true;
  if (mode === 'never') return false;
  const tables = Number(profile?.table_count) || 0;
  return DINING_BUSINESS_TYPES.includes(profile?.business_type || '') || tables >= BIG_OUTLET_TABLES;
}

// A staff discount needs a manager's PIN when the owner has set a limit and the discount is above it.
// No limit set means staff discount freely. The server and firestore.rules enforce the same rule.
export function discountNeedsApproval(limit: number | null | undefined, amount: number): boolean {
  if (typeof limit !== 'number') return false;
  return amount > 0 && amount > limit;
}

// The reasons a cashier must choose for a discount above the limit (the spec's list).
export const DISCOUNT_REASONS = [
  'Regular customer',
  'Complaint or issue with the order',
  'Special occasion',
  'Staff or family discount',
  'Owner approved verbally',
  'Other',
] as const;
