import { describe, it, expect } from 'vitest';
import { alertSettingsFrom, DEFAULT_ALERT_SETTINGS, whatsappLink } from '@/lib/alertSettings';

describe('alert settings', () => {
  it('with nothing stored, the spec defaults apply', () => {
    expect(alertSettingsFrom(undefined)).toEqual(DEFAULT_ALERT_SETTINGS);
    expect(alertSettingsFrom('garbage')).toEqual(DEFAULT_ALERT_SETTINGS);
  });

  it('a stored switch is kept', () => {
    expect(alertSettingsFrom({ order_voided: false }).order_voided).toBe(false);
  });

  it('an out-of-range number falls back to the default instead of switching the alert off', () => {
    expect(alertSettingsFrom({ multiple_voids_threshold: 0 }).multiple_voids_threshold).toBe(DEFAULT_ALERT_SETTINGS.multiple_voids_threshold);
    expect(alertSettingsFrom({ discount_alert_percent: 500 }).discount_alert_percent).toBe(DEFAULT_ALERT_SETTINGS.discount_alert_percent);
  });

  it('the secondary phone is kept to 10 digits', () => {
    expect(alertSettingsFrom({ secondary_phone: '+91 98765-43210' }).secondary_phone).toBe('9876543210');
  });
});

describe('WhatsApp alert link', () => {
  it('opens a prefilled message to the Indian number', () => {
    const url = whatsappLink('98765 43210', 'Hello there');
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(url).toContain('Hello%20there');
  });

  it('without a number, the owner picks the contact', () => {
    expect(whatsappLink('', 'Hi').startsWith('https://wa.me/?text=')).toBe(true);
  });
});
