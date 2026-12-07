// Outlet setup: every field a POS needs on a bill, and the rules each field must meet.
// The same rules run in the browser (instant messages) and on the server (the check that counts), so a
// bad value cannot be saved from either side.

export const BUSINESS_TYPES = [
  'Restaurant',
  'Cafe',
  'Cloud Kitchen',
  'Bar & Pub',
  'Bakery',
  'Sweet Shop',
  'Juice / Snack Bar',
  'Food Truck / Stall',
  'Caterer',
  'Kirana / Grocery',
  'Other',
] as const;

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
] as const;

export const ORDER_TYPES = [
  { id: 'dine_in', label: 'Dine-in (tables)' },
  { id: 'takeaway', label: 'Takeaway / counter' },
  { id: 'delivery', label: 'Home delivery' },
] as const;

export const PAPER_WIDTHS = ['58mm', '72mm', '80mm'] as const;

export interface SetupInput {
  owner_name: string;
  email: string;
  phone: string;
  restaurant_name: string;
  business_type: string;
  address: string;
  state: string;
  fssai_no: string;
  gstin: string;
  gst_default_rate: number;
  order_types: string[];
  table_count: number;
  upi_id: string;
  paper_width: string;
}

export type SetupField = keyof SetupInput;
export type SetupErrors = Partial<Record<SetupField, string>>;

// Labels used in the "finish these" lists. Required fields only.
export const REQUIRED_FIELDS: SetupField[] = [
  'owner_name', 'email', 'phone', 'restaurant_name', 'business_type', 'address', 'state',
  'fssai_no', 'order_types', 'table_count', 'upi_id', 'paper_width',
];

export const FIELD_LABEL: Record<SetupField, string> = {
  owner_name: 'Your name',
  email: 'Email address',
  phone: '10-digit mobile number',
  restaurant_name: 'Restaurant or shop name',
  business_type: 'Business type',
  address: 'Full address with PIN code',
  state: 'State',
  fssai_no: 'FSSAI licence number',
  gstin: 'GSTIN',
  gst_default_rate: 'GST rate',
  order_types: 'Order types',
  table_count: 'Number of tables',
  upi_id: 'UPI ID',
  paper_width: 'Printer paper width',
};

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function normalizeMobile(v: unknown): string {
  return str(v).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').slice(-10);
}

// Validates one whole outlet setup. Returns every error, and the cleaned values when there are none.
export function validateOutletSetup(raw: Record<string, unknown>): { errors: SetupErrors; value: SetupInput | null } {
  const errors: SetupErrors = {};
  const set = (k: SetupField, msg: string) => {
    if (!errors[k]) errors[k] = msg;
  };

  // Your name: letters only, 2 to 60 characters. "Owner" is a placeholder, not a name.
  const owner_name = str(raw.owner_name).trim().replace(/\s+/g, ' ');
  if (!owner_name) set('owner_name', 'Enter your name.');
  else if (owner_name.length < 2 || owner_name.length > 60) set('owner_name', 'Your name must be 2 to 60 characters.');
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(owner_name)) set('owner_name', 'Use letters only (spaces, dots, apostrophes and hyphens are allowed).');
  else if (owner_name.toLowerCase() === 'owner') set('owner_name', 'Enter your real name, not "Owner".');

  // Email: a normal address with a domain.
  const email = str(raw.email).trim().toLowerCase();
  if (!email) set('email', 'Enter your email address.');
  else if (email.length > 120) set('email', 'Email address is too long.');
  else if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email)) set('email', 'Enter a valid email address, for example name@example.com.');

  // Mobile: 10 digits, starts with 6 to 9, not all one digit.
  const phone = normalizeMobile(raw.phone);
  if (!str(raw.phone).trim()) set('phone', 'Enter your 10-digit mobile number.');
  else if (!/^[6-9]\d{9}$/.test(phone)) set('phone', 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).');
  else if (/^(\d)\1{9}$/.test(phone)) set('phone', 'This mobile number is not valid.');

  // Restaurant name: 2 to 80 characters with at least one letter.
  const restaurant_name = str(raw.restaurant_name).trim().replace(/\s+/g, ' ');
  if (!restaurant_name) set('restaurant_name', 'Enter your restaurant or shop name.');
  else if (restaurant_name.length < 2 || restaurant_name.length > 80) set('restaurant_name', 'The name must be 2 to 80 characters.');
  else if (!/[A-Za-z]/.test(restaurant_name)) set('restaurant_name', 'The name must include letters.');
  else if (!/^[A-Za-z0-9 &'.,()/-]+$/.test(restaurant_name)) set('restaurant_name', 'Use letters, numbers, spaces and & \' . , ( ) / - only.');

  const business_type = str(raw.business_type).trim();
  if (!business_type) set('business_type', 'Choose your business type.');
  else if (!(BUSINESS_TYPES as readonly string[]).includes(business_type)) set('business_type', 'Choose a business type from the list.');

  // Address: at least 10 characters and a 6-digit PIN code, which must be printed on the bill.
  const address = str(raw.address).trim().replace(/\s+/g, ' ');
  if (!address) set('address', 'Enter the full address.');
  else if (address.length < 10) set('address', 'The address must be at least 10 characters.');
  else if (address.length > 300) set('address', 'The address must be 300 characters or fewer.');
  else if (!/\b\d{6}\b/.test(address)) set('address', 'Include the 6-digit PIN code in the address.');

  const state = str(raw.state).trim();
  if (!state) set('state', 'Choose your state.');
  else if (!(INDIAN_STATES as readonly string[]).includes(state)) set('state', 'Choose a state from the list.');

  // FSSAI licence: 14 digits, legally required on food bills.
  const fssai_no = str(raw.fssai_no).replace(/\s+/g, '');
  if (!fssai_no) set('fssai_no', 'Enter your 14-digit FSSAI licence number. It is required on food bills.');
  else if (!/^\d{14}$/.test(fssai_no)) set('fssai_no', 'The FSSAI licence number has exactly 14 digits.');

  // GSTIN is optional, but when given it must be a valid 15-character GSTIN.
  const gstin = str(raw.gstin).trim().toUpperCase();
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) set('gstin', 'A GSTIN has 15 characters, for example 29ABCDE1234F1Z5.');

  const rateRaw = raw.gst_default_rate === undefined || raw.gst_default_rate === '' ? 0 : Number(raw.gst_default_rate);
  let gst_default_rate = rateRaw;
  if (!Number.isFinite(rateRaw) || rateRaw < 0 || rateRaw > 50) {
    set('gst_default_rate', 'GST rate must be between 0 and 50.');
    gst_default_rate = 0;
  }

  // Order types: at least one, from the list, no repeats.
  const rawTypes = Array.isArray(raw.order_types) ? raw.order_types.map(str) : [];
  const order_types = Array.from(new Set(rawTypes.filter((t) => ORDER_TYPES.some((o) => o.id === t))));
  if (order_types.length === 0) set('order_types', 'Choose at least one order type.');

  // Tables: a whole number from 0 to 999. Dine-in needs at least one table.
  const tableRaw = raw.table_count === undefined || raw.table_count === '' ? NaN : Number(raw.table_count);
  const table_count = Number.isInteger(tableRaw) ? tableRaw : NaN;
  if (!Number.isFinite(table_count)) set('table_count', 'Enter the number of tables (0 if you have none).');
  else if (table_count < 0 || table_count > 999) set('table_count', 'The number of tables must be between 0 and 999.');
  else if (order_types.includes('dine_in') && table_count < 1) set('table_count', 'Dine-in needs at least one table.');

  // UPI ID: name@bank, the form payment apps accept.
  const upi_id = str(raw.upi_id).trim();
  if (!upi_id) set('upi_id', 'Enter your UPI ID, for example shop@okaxis. It is printed as a QR code on bills.');
  else if (!/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(upi_id)) set('upi_id', 'A UPI ID looks like name@bank, with no spaces.');

  // Printer paper: 58, 72 or 80 mm.
  const paper_width = str(raw.paper_width).trim();
  if (!paper_width) set('paper_width', 'Choose your printer paper width.');
  else if (!(PAPER_WIDTHS as readonly string[]).includes(paper_width)) set('paper_width', 'Choose 58mm, 72mm or 80mm.');

  if (Object.keys(errors).length > 0) return { errors, value: null };
  return {
    errors,
    value: {
      owner_name, email, phone, restaurant_name, business_type, address, state, fssai_no, gstin,
      gst_default_rate, order_types, table_count, upi_id, paper_width,
    },
  };
}

// The fields that are still missing or invalid on a saved profile. Used by the workspace gate.
export function missingSetupFields(profile: Record<string, unknown> | null | undefined): SetupField[] {
  if (!profile) return [...REQUIRED_FIELDS];
  // A saved outlet keeps the printer paper width as default_paper_width. The rules name it paper_width, so read the saved name.
  const { errors } = validateOutletSetup({ ...profile, paper_width: profile.paper_width ?? profile.default_paper_width });
  return REQUIRED_FIELDS.filter((f) => !!errors[f]);
}
