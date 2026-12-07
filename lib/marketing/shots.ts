// Screenshots of the real app, taken by scripts/site-shots.mjs on a demo outlet ("Glow Kitchen") with sample data.
// Re-run `npm run shots` after a screen changes; sizes.json is rewritten with the new picture sizes.
import sizes from '@/public/site/shots/sizes.json';

export type ShotKind = 'desktop' | 'phone';

export const SHOTS = {
  dashboard: { path: '/dashboard', kind: 'desktop', alt: 'Owner dashboard with today’s sales, orders, kitchen orders, low-stock warning, cash drawer and expenses' },
  pos: { path: '/place-order', kind: 'desktop', alt: 'Billing screen with dishes by category, half and full prices, and the current order with its total' },
  floor: { path: '/floor', kind: 'desktop', alt: 'Floor plan with tables by section, showing which are free, ordering or waiting for the bill' },
  kitchen: { path: '/kitchen', kind: 'desktop', alt: 'Kitchen display with new and cooking tickets, minutes since each order and a late ticket in red' },
  ongoing: { path: '/ongoing-orders', kind: 'desktop', alt: 'Ongoing orders: every order that is placed, cooking or served but not yet closed' },
  'table-qr': { path: '/table-qr', kind: 'desktop', alt: 'Table QR codes ready to print, one for each table' },
  menu: { path: '/menu-dashboard', kind: 'desktop', alt: 'Menu dashboard with categories, dishes, half and full prices and availability' },
  stock: { path: '/items-stock', kind: 'desktop', alt: 'Item stock with quantities for the dishes that are tracked' },
  'raw-materials': { path: '/raw-materials', kind: 'desktop', alt: 'Raw materials with units, quantities and minimum levels, low ones highlighted' },
  products: { path: '/products', kind: 'desktop', alt: 'Retail products with barcodes, prices, GST rates and stock' },
  purchases: { path: '/purchases', kind: 'desktop', alt: 'Purchases and suppliers, with each purchase bill, its total and what is still to be paid' },
  expiry: { path: '/expiry', kind: 'desktop', alt: 'Expiry tracking with batches that have expired or will expire soon' },
  returns: { path: '/returns', kind: 'desktop', alt: 'Returns and refunds against a bill' },
  'cash-drawer': { path: '/cash-drawer', kind: 'desktop', alt: 'Cash drawer with the opening float, cash in, cash out and the expected cash' },
  expenses: { path: '/expenses', kind: 'desktop', alt: 'Expenses by category' },
  khata: { path: '/due-customers', kind: 'desktop', alt: 'Khata: customers with money due, credit limits and payments' },
  employees: { path: '/employees', kind: 'desktop', alt: 'Employee register with roles, phone numbers and salaries' },
  staff: { path: '/staff-access', kind: 'desktop', alt: 'Staff and PINs, with each person’s role' },
  audit: { path: '/staff-access?tab=audit', kind: 'desktop', alt: 'Audit log of voids, discounts, approvals, cash drops and price changes' },
  theft: { path: '/theft-control', kind: 'desktop', alt: 'Theft Control with voids, discounts, alerts and exceptions for the day' },
  reports: { path: '/sales-reports', kind: 'desktop', alt: 'Sales reports with the sales chart, payment split and top-selling items' },
  history: { path: '/order-history', kind: 'desktop', alt: 'Order history with filters and every bill' },
  'z-report': { path: '/z-report', kind: 'desktop', alt: 'End-of-day Z-report with sales, payments, expected cash, exceptions and top items' },
  coupons: { path: '/marketing', kind: 'desktop', alt: 'Offers and coupons with codes, minimum order, uses and an on/off switch' },
  aggregators: { path: '/aggregators', kind: 'desktop', alt: 'Zomato and Swiggy orders entered at the counter, with commission and net amount per platform' },
  loyalty: { path: '/loyalty', kind: 'desktop', alt: 'Loyalty members with points, visits and total spend' },
  campaigns: { path: '/campaigns', kind: 'desktop', alt: 'WhatsApp campaigns with the message and who it has been sent to' },
  notifications: { path: '/notifications', kind: 'desktop', alt: 'Notifications for expiring stock, low stock and low ingredients' },
  settings: { path: '/settings', kind: 'desktop', alt: 'Settings for the bill, GST, printer paper width, fonts and copies' },
  billing: { path: '/billing', kind: 'desktop', alt: 'Billing plan page with 1, 3, 6 and 12-month options' },
  receipt: { path: '/receipt', kind: 'phone', alt: 'Digital bill on a phone with the outlet’s details, items, GST and total' },
  'online-order': { path: '/order', kind: 'phone', alt: 'Online ordering page on a phone with the outlet’s menu' },
  'guest-table': { path: '/table', kind: 'phone', alt: 'Table QR menu on a guest’s phone' },
  'staff-login': { path: '/staff', kind: 'phone', alt: 'Staff sign-in on a phone with a PIN keypad' },
  'pos-phone': { path: '/place-order', kind: 'phone', alt: 'The billing screen on a phone' },
} as const satisfies Record<string, { path: string; kind: ShotKind; alt: string }>;

export type ShotName = keyof typeof SHOTS;

const SIZE = sizes as Record<string, { w: number; h: number } | undefined>;

export function shot(name: ShotName) {
  const s = SHOTS[name];
  const size = SIZE[name];
  return {
    name,
    src: `/site/shots/${name}.webp`,
    width: size?.w ?? (s.kind === 'phone' ? 780 : 1440),
    height: size?.h ?? (s.kind === 'phone' ? 1688 : 900),
    ...s,
  };
}

export function hasShot(name: string): name is ShotName {
  return name in SHOTS && !!SIZE[name];
}
