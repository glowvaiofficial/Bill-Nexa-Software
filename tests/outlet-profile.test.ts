import { describe, it, expect } from 'vitest';
import { missingOutletDetails, profileCompletion, isValidIndianMobile, isValidAddress, normalizePhone } from '@/lib/outletProfile';

// A complete, valid outlet with every required field.
const complete = {
  owner_name: 'Ravi Kumar',
  email: 'ravi.kumar@example.com',
  phone: '9573182463',
  restaurant_name: 'House of Food',
  business_type: 'Restaurant',
  address: 'Star Sea, Near Nukkad, Srikakulam, 532001',
  state: 'Andhra Pradesh',
  fssai_no: '12345678901234',
  order_types: ['dine_in', 'takeaway'],
  table_count: 10,
  upi_id: 'houseoffood@okaxis',
  paper_width: '80mm',
};

describe('required outlet details', () => {
  it('accepts a complete, valid outlet', () => {
    expect(missingOutletDetails(complete)).toEqual([]);
  });

  it('names each missing or invalid field', () => {
    expect(missingOutletDetails({ ...complete, restaurant_name: '' })).toContain('Restaurant or shop name');
    expect(missingOutletDetails({ ...complete, owner_name: 'Owner' })).toContain('Your name');
    expect(missingOutletDetails({ ...complete, phone: '12345' })).toContain('10-digit mobile number');
    expect(missingOutletDetails({ ...complete, address: 'short' })).toContain('Full address with PIN code');
    expect(missingOutletDetails({ ...complete, business_type: '' })).toContain('Business type');
    expect(missingOutletDetails({ ...complete, email: 'not-an-email' })).toContain('Email address');
    expect(missingOutletDetails({ ...complete, state: '' })).toContain('State');
    expect(missingOutletDetails({ ...complete, fssai_no: '123' })).toContain('FSSAI licence number');
    expect(missingOutletDetails({ ...complete, order_types: [] })).toContain('Order types');
    expect(missingOutletDetails({ ...complete, upi_id: '' })).toContain('UPI ID');
    expect(missingOutletDetails({ ...complete, paper_width: '' })).toContain('Printer paper width');
  });

  it('treats a profile with nothing filled in as missing every required field', () => {
    expect(missingOutletDetails({}).length).toBe(12);
    expect(missingOutletDetails(null).length).toBe(12);
  });

  it('accepts phone numbers written with a country code or spaces', () => {
    expect(isValidIndianMobile('+91 95731 82463')).toBe(true);
    expect(normalizePhone('+91 95731 82463')).toBe('9573182463');
  });

  it('rejects numbers that do not start with an Indian mobile prefix', () => {
    expect(isValidIndianMobile('1234567890')).toBe(false);
    expect(isValidIndianMobile('957318246')).toBe(false);
  });

  it('requires an address of at least ten characters with a PIN code', () => {
    expect(isValidAddress('Palasa')).toBe(false);
    expect(isValidAddress('Palasa town, Srikakulam')).toBe(false);
    expect(isValidAddress('Palasa town, Srikakulam, 532221')).toBe(true);
  });
});

describe('profile completion percentage', () => {
  it('is 100% when every required field and the optional ones are filled', () => {
    const c = profileCompletion({ ...complete, gstin: '29ABCDE1234F1Z5', receipt_footer: 'Thanks' });
    expect(c.percent).toBe(100);
    expect(c.done).toBe(c.total);
  });

  it('is below 100% when optional items are empty, but every required item is done', () => {
    const c = profileCompletion(complete);
    expect(c.items.filter((i) => i.required).every((i) => i.done)).toBe(true);
    expect(c.percent).toBeLessThan(100);
  });

  it('drops when a required item is cleared', () => {
    expect(profileCompletion({ ...complete, phone: '' }).percent).toBeLessThan(profileCompletion(complete).percent);
  });
});
