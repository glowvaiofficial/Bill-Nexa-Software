// The details every owner must give before the app opens for them. The rules live in outletSetup.ts, and
// this module turns them into the lists the gate, the dashboard and the admin panel show. They can never
// disagree about who is finished setting up.
import { FIELD_LABEL, REQUIRED_FIELDS, missingSetupFields, normalizeMobile, validateOutletSetup } from '@/lib/outletSetup';

export interface OutletDetails {
  restaurant_name?: string | null;
  owner_name?: string | null;
  phone?: string | null;
  address?: string | null;
  business_type?: string | null;
  [key: string]: unknown;
}

export function normalizePhone(value?: string | null): string {
  return normalizeMobile(value);
}

export function isValidIndianMobile(value?: string | null): boolean {
  return !validateOutletSetup({ phone: value, owner_name: 'x', email: 'a@b.co' }).errors.phone;
}

export function isValidAddress(value?: string | null): boolean {
  return !validateOutletSetup({ address: value }).errors.address;
}

// Labels of anything still missing or invalid. An empty list means the outlet is complete.
export function missingOutletDetails(profile: object | null | undefined): string[] {
  return missingSetupFields(profile as Record<string, unknown> | null | undefined).map((f) => FIELD_LABEL[f]);
}

export const TRIAL_DAYS = 7;

export interface ProfileItem {
  label: string;
  done: boolean;
  required: boolean;
  where: 'setup' | 'settings';
}

export interface ProfileCompletion {
  percent: number;
  done: number;
  total: number;
  items: ProfileItem[];
}

// Required details gate the workspace. GSTIN and the receipt footer are optional and count toward the percentage.
export function profileCompletion(profile: object | null | undefined): ProfileCompletion {
  const p = profile as Record<string, unknown> | null | undefined;
  const missing = new Set(missingSetupFields(p));
  const items: ProfileItem[] = REQUIRED_FIELDS.map((f) => ({
    label: FIELD_LABEL[f],
    done: !missing.has(f),
    required: true,
    where: 'setup' as const,
  }));
  items.push({ label: FIELD_LABEL.gstin, done: !!String(p?.gstin ?? '').trim(), required: false, where: 'setup' });
  items.push({ label: 'Receipt footer message', done: !!String(p?.receipt_footer ?? '').trim(), required: false, where: 'settings' });
  const done = items.filter((i) => i.done).length;
  return { percent: Math.round((done / items.length) * 100), done, total: items.length, items };
}
