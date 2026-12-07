// Rate limits for the billing routes. The defaults live here; the super admin can change them in the
// admin panel, which saves them to system/rate_limits. Read with a short cache so every request does not
// hit Firestore.
import { adminDb } from '@/lib/firebaseAdmin';

export const DEFAULT_RATE_LIMITS = {
  pay: { max: 20, windowMinutes: 10 },
  sync: { max: 200, windowMinutes: 10 },
  payment_return: { max: 30, windowMinutes: 10 },
  admin_billing: { max: 60, windowMinutes: 10 },
} as const;

export type RateLimitKey = keyof typeof DEFAULT_RATE_LIMITS;
export type RateLimits = { [K in RateLimitKey]: { max: number; windowMinutes: number } };

let cache: { at: number; value: RateLimits } | null = null;

export async function billingRateLimits(): Promise<RateLimits> {
  if (cache && Date.now() - cache.at < 60_000) return cache.value;
  const saved = (await adminDb().collection('system').doc('rate_limits').get()).data() || {};
  const value = { ...DEFAULT_RATE_LIMITS } as RateLimits;
  (Object.keys(DEFAULT_RATE_LIMITS) as RateLimitKey[]).forEach((k) => {
    const s = saved[k];
    const max = Number(s?.max);
    const windowMinutes = Number(s?.windowMinutes);
    value[k] = {
      max: Number.isInteger(max) && max >= 1 && max <= 10_000 ? max : DEFAULT_RATE_LIMITS[k].max,
      windowMinutes: Number.isInteger(windowMinutes) && windowMinutes >= 1 && windowMinutes <= 1440 ? windowMinutes : DEFAULT_RATE_LIMITS[k].windowMinutes,
    };
  });
  cache = { at: Date.now(), value };
  return value;
}

export function clearRateLimitCache() {
  cache = null;
}
