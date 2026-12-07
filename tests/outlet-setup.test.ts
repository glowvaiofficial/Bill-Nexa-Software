import { describe, it, expect } from 'vitest';
import { validateOutletSetup, INDIAN_STATES, BUSINESS_TYPES } from '@/lib/outletSetup';

const valid = {
  owner_name: 'Ravi Kumar',
  email: 'Ravi.Kumar@Example.com',
  phone: '+91 95731 82463',
  restaurant_name: 'House of Food',
  business_type: 'Restaurant',
  address: 'Star Sea, Near Nukkad, Srikakulam, 532001',
  state: 'Andhra Pradesh',
  fssai_no: '1234 5678 901234',
  gstin: '',
  gst_default_rate: 5,
  order_types: ['dine_in', 'takeaway', 'delivery'],
  table_count: 12,
  upi_id: 'house@okaxis',
  paper_width: '80mm',
};

const errorFor = (patch: Record<string, unknown>, field: string) => validateOutletSetup({ ...valid, ...patch }).errors[field as keyof ReturnType<typeof validateOutletSetup>['errors']];

describe('a complete valid outlet', () => {
  it('passes and returns cleaned values', () => {
    const r = validateOutletSetup(valid);
    expect(r.errors).toEqual({});
    expect(r.value).not.toBeNull();
    expect(r.value!.email).toBe('ravi.kumar@example.com');
    expect(r.value!.phone).toBe('9573182463');
    expect(r.value!.fssai_no).toBe('12345678901234');
  });
});

describe('owner name', () => {
  it('requires a name of 2 to 60 letters', () => {
    expect(errorFor({ owner_name: '' }, 'owner_name')).toBeTruthy();
    expect(errorFor({ owner_name: 'A' }, 'owner_name')).toMatch(/2 to 60/);
    expect(errorFor({ owner_name: 'x'.repeat(61) }, 'owner_name')).toMatch(/2 to 60/);
  });
  it('rejects digits and symbols, and the placeholder "Owner"', () => {
    expect(errorFor({ owner_name: 'Ravi2' }, 'owner_name')).toMatch(/letters only/);
    expect(errorFor({ owner_name: 'Owner' }, 'owner_name')).toMatch(/not "Owner"/);
  });
  it('allows dots, apostrophes and hyphens', () => {
    expect(errorFor({ owner_name: "Mary-Ann D'Souza Jr." }, 'owner_name')).toBeUndefined();
  });
});

describe('email', () => {
  it('is required and must be a valid address', () => {
    expect(errorFor({ email: '' }, 'email')).toBeTruthy();
    expect(errorFor({ email: 'ravi@' }, 'email')).toMatch(/valid email/);
    expect(errorFor({ email: 'ravi@example' }, 'email')).toMatch(/valid email/);
    expect(errorFor({ email: 'ravi example@x.com' }, 'email')).toMatch(/valid email/);
  });
  it('is stored in lower case', () => {
    expect(validateOutletSetup(valid).value!.email).toBe('ravi.kumar@example.com');
  });
});

describe('mobile number', () => {
  it('must be 10 digits starting with 6 to 9', () => {
    expect(errorFor({ phone: '' }, 'phone')).toBeTruthy();
    expect(errorFor({ phone: '12345' }, 'phone')).toMatch(/10-digit/);
    expect(errorFor({ phone: '5573182463' }, 'phone')).toMatch(/starts with 6, 7, 8 or 9/);
  });
  it('rejects a number made of one repeated digit', () => {
    expect(errorFor({ phone: '9999999999' }, 'phone')).toMatch(/not valid/);
  });
  it('accepts +91 and spaces', () => {
    expect(errorFor({ phone: '+91 98765 43210' }, 'phone')).toBeUndefined();
  });
});

describe('restaurant or shop name', () => {
  it('needs 2 to 80 characters with letters', () => {
    expect(errorFor({ restaurant_name: '' }, 'restaurant_name')).toBeTruthy();
    expect(errorFor({ restaurant_name: 'A' }, 'restaurant_name')).toMatch(/2 to 80/);
    expect(errorFor({ restaurant_name: '1234' }, 'restaurant_name')).toMatch(/include letters/);
  });
  it('allows the usual characters only', () => {
    expect(errorFor({ restaurant_name: 'Ravi & Sons (Tiffins) - 2' }, 'restaurant_name')).toBeUndefined();
    expect(errorFor({ restaurant_name: 'Bad<script>' }, 'restaurant_name')).toMatch(/only/);
  });
});

describe('business type', () => {
  it('must come from the list', () => {
    expect(errorFor({ business_type: '' }, 'business_type')).toBeTruthy();
    expect(errorFor({ business_type: 'Spaceship' }, 'business_type')).toMatch(/from the list/);
    for (const t of BUSINESS_TYPES) expect(errorFor({ business_type: t }, 'business_type')).toBeUndefined();
  });
  it('includes kirana and grocery', () => {
    expect(BUSINESS_TYPES).toContain('Kirana / Grocery');
  });
});

describe('address', () => {
  it('needs 10 to 300 characters and a 6-digit PIN code', () => {
    expect(errorFor({ address: '' }, 'address')).toBeTruthy();
    expect(errorFor({ address: 'Short 1' }, 'address')).toMatch(/at least 10/);
    expect(errorFor({ address: 'Street without any pin code here' }, 'address')).toMatch(/PIN code/);
    expect(errorFor({ address: 'x'.repeat(301) }, 'address')).toMatch(/300/);
  });
});

describe('state', () => {
  it('is required and must be an Indian state or union territory', () => {
    expect(errorFor({ state: '' }, 'state')).toBeTruthy();
    expect(errorFor({ state: 'Atlantis' }, 'state')).toMatch(/from the list/);
    expect(INDIAN_STATES.length).toBe(36);
    expect(errorFor({ state: 'Delhi' }, 'state')).toBeUndefined();
  });
});

describe('FSSAI licence number', () => {
  it('is required and must be exactly 14 digits', () => {
    expect(errorFor({ fssai_no: '' }, 'fssai_no')).toMatch(/required/);
    expect(errorFor({ fssai_no: '1234567890123' }, 'fssai_no')).toMatch(/exactly 14/);
    expect(errorFor({ fssai_no: '123456789012345' }, 'fssai_no')).toMatch(/exactly 14/);
    expect(errorFor({ fssai_no: '1234567890abcd' }, 'fssai_no')).toMatch(/exactly 14/);
  });
  it('accepts spaces between digits', () => {
    expect(errorFor({ fssai_no: '1234 5678 9012 34' }, 'fssai_no')).toBeUndefined();
  });
});

describe('GSTIN (optional)', () => {
  it('may be left blank', () => {
    expect(errorFor({ gstin: '' }, 'gstin')).toBeUndefined();
  });
  it('must be a valid 15-character GSTIN when given', () => {
    expect(errorFor({ gstin: '29ABCDE1234F1Z5' }, 'gstin')).toBeUndefined();
    expect(errorFor({ gstin: '29ABCDE1234F1Z' }, 'gstin')).toMatch(/15 characters/);
    expect(errorFor({ gstin: '00ABCDE1234F1Z5' }, 'gstin')).toBeUndefined();
    expect(errorFor({ gstin: 'XXABCDE1234F1Z5' }, 'gstin')).toMatch(/15 characters/);
  });
});

describe('GST rate', () => {
  it('must be between 0 and 50', () => {
    expect(errorFor({ gst_default_rate: -1 }, 'gst_default_rate')).toMatch(/between 0 and 50/);
    expect(errorFor({ gst_default_rate: 51 }, 'gst_default_rate')).toMatch(/between 0 and 50/);
    expect(errorFor({ gst_default_rate: 5 }, 'gst_default_rate')).toBeUndefined();
  });
});

describe('order types', () => {
  it('needs at least one, from the list', () => {
    expect(errorFor({ order_types: [] }, 'order_types')).toMatch(/at least one/);
    expect(errorFor({ order_types: ['teleport'] }, 'order_types')).toMatch(/at least one/);
  });
  it('removes repeats', () => {
    expect(validateOutletSetup({ ...valid, order_types: ['takeaway', 'takeaway'] }).value!.order_types).toEqual(['takeaway']);
  });
});

describe('number of tables', () => {
  it('is a whole number from 0 to 999', () => {
    expect(errorFor({ table_count: '' }, 'table_count')).toBeTruthy();
    expect(errorFor({ table_count: 1.5 }, 'table_count')).toBeTruthy();
    expect(errorFor({ table_count: -1 }, 'table_count')).toMatch(/between 0 and 999/);
    expect(errorFor({ table_count: 1000 }, 'table_count')).toMatch(/between 0 and 999/);
  });
  it('dine-in needs at least one table', () => {
    expect(errorFor({ order_types: ['dine_in'], table_count: 0 }, 'table_count')).toMatch(/at least one table/);
    expect(errorFor({ order_types: ['takeaway'], table_count: 0 }, 'table_count')).toBeUndefined();
  });
});

describe('UPI ID', () => {
  it('is required and must look like name@bank', () => {
    expect(errorFor({ upi_id: '' }, 'upi_id')).toBeTruthy();
    expect(errorFor({ upi_id: 'housebank' }, 'upi_id')).toMatch(/name@bank/);
    expect(errorFor({ upi_id: 'house @okaxis' }, 'upi_id')).toMatch(/name@bank/);
    expect(errorFor({ upi_id: 'house@123' }, 'upi_id')).toMatch(/name@bank/);
  });
  it('accepts usual handles', () => {
    expect(errorFor({ upi_id: 'shop.name-1@ybl' }, 'upi_id')).toBeUndefined();
  });
});

describe('printer paper width', () => {
  it('must be 58mm, 72mm or 80mm', () => {
    expect(errorFor({ paper_width: '' }, 'paper_width')).toBeTruthy();
    expect(errorFor({ paper_width: '90mm' }, 'paper_width')).toMatch(/58mm, 72mm or 80mm/);
    expect(errorFor({ paper_width: '58mm' }, 'paper_width')).toBeUndefined();
    expect(errorFor({ paper_width: '72mm' }, 'paper_width')).toBeUndefined();
  });
});

describe('every problem is reported together', () => {
  it('lists each invalid field rather than stopping at the first', () => {
    const r = validateOutletSetup({ ...valid, owner_name: '', phone: '1', fssai_no: '12' });
    expect(Object.keys(r.errors)).toEqual(expect.arrayContaining(['owner_name', 'phone', 'fssai_no']));
    expect(r.value).toBeNull();
  });
});
