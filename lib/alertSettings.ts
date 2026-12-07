// Which theft alerts the owner gets, and the thresholds that trigger them. Stored on the outlet (users/{ownerId}.alert_settings).
// Read by the server when an alert would be raised, and by the Alert Settings tab. The defaults are the spec's values.

export interface AlertSettings {
  order_voided: boolean;
  order_deleted: boolean;
  multiple_voids: boolean;
  multiple_voids_threshold: number;
  discount_alert: boolean;
  discount_alert_percent: number;
  daily_discount_alert: boolean;
  daily_discount_threshold: number;
  cash_short_any: boolean;
  cash_short_critical: boolean;
  cash_short_critical_amount: number;
  cash_over: boolean;
  cash_over_amount: number;
  failed_pin: boolean;
  secondary_phone: string;
}

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  order_voided: true,
  order_deleted: true,
  multiple_voids: true,
  multiple_voids_threshold: 3,
  discount_alert: true,
  discount_alert_percent: 10,
  daily_discount_alert: true,
  daily_discount_threshold: 500,
  cash_short_any: true,
  cash_short_critical: true,
  cash_short_critical_amount: 100,
  cash_over: true,
  cash_over_amount: 200,
  failed_pin: true,
  secondary_phone: '',
};

// Merges what is stored with the defaults, and drops anything out of range, so a bad stored value can't switch an alert off silently.
export function alertSettingsFrom(stored: unknown): AlertSettings {
  const s = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const bool = (k: keyof AlertSettings) => (typeof s[k] === 'boolean' ? (s[k] as boolean) : DEFAULT_ALERT_SETTINGS[k] as boolean);
  const num = (k: keyof AlertSettings, min: number, max: number) => {
    const v = Number(s[k]);
    return Number.isFinite(v) && v >= min && v <= max ? v : (DEFAULT_ALERT_SETTINGS[k] as number);
  };
  const phone = typeof s.secondary_phone === 'string' ? s.secondary_phone.replace(/\D/g, '').slice(-10) : '';
  return {
    order_voided: bool('order_voided'),
    order_deleted: bool('order_deleted'),
    multiple_voids: bool('multiple_voids'),
    multiple_voids_threshold: num('multiple_voids_threshold', 2, 50),
    discount_alert: bool('discount_alert'),
    discount_alert_percent: num('discount_alert_percent', 1, 100),
    daily_discount_alert: bool('daily_discount_alert'),
    daily_discount_threshold: num('daily_discount_threshold', 0, 1_000_000),
    cash_short_any: bool('cash_short_any'),
    cash_short_critical: bool('cash_short_critical'),
    cash_short_critical_amount: num('cash_short_critical_amount', 0, 1_000_000),
    cash_over: bool('cash_over'),
    cash_over_amount: num('cash_over_amount', 0, 1_000_000),
    failed_pin: bool('failed_pin'),
    secondary_phone: phone,
  };
}

// The WhatsApp message for an alert. Opened with a wa.me link; the owner taps send (no automatic sending).
export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/91${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}
