export type StaffRole = 'owner' | 'manager' | 'cashier' | 'waiter' | 'kitchen';

export interface StaffMember {
  id: string;
  owner_id: string;
  name: string;
  role: StaffRole;
  phone?: string;
  active: boolean;
  created_at: string;
}

export const ROLE_LABEL: Record<StaffRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  cashier: 'Cashier',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
};

// Pages each role may open. Owner and manager can open everything except the pages below.
const ALL = ['*'];
export const ROLE_PAGES: Record<StaffRole, string[]> = {
  owner: ALL,
  manager: ALL,
  cashier: ['/dashboard', '/floor', '/returns', '/place-order', '/ongoing-orders', '/order-history', '/cash-drawer', '/due-customers', '/receipt'],
  waiter: ['/floor', '/place-order', '/ongoing-orders', '/table-qr', '/admin/tables'],
  kitchen: ['/kitchen'],
};

export const MANAGEMENT_ONLY = ['/staff-access', '/settings', '/admin2006', '/billing'];

// Pages only the owner can open, whatever their role.
export const OWNER_ONLY = ['/theft-control', '/staff-access'];

export function canOpen(role: StaffRole, pathname: string): boolean {
  if (OWNER_ONLY.some((p) => pathname === p || pathname.startsWith(p + '/')) && role !== 'owner') return false;
  if (MANAGEMENT_ONLY.some((p) => pathname.startsWith(p)) && role !== 'owner' && role !== 'manager') return false;
  const allowed = ROLE_PAGES[role];
  if (allowed.includes('*')) return true;
  return allowed.some((p) => pathname === p || pathname.startsWith(p + '/'));
}
