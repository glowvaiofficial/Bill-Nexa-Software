// Roles & permissions: one matrix per outlet, shown on the Staff & Security page. The owner can change any cell except
// the owner's own column. The defaults match what each role can already do, so an outlet's staff keep their access
// until the owner changes it. The server (routes) and firestore.rules read the same matrix.

export type PermissionRole = 'owner' | 'manager' | 'cashier' | 'waiter' | 'kitchen';

export const PERMISSION_ROLES: PermissionRole[] = ['owner', 'manager', 'cashier', 'waiter', 'kitchen'];

export const PERMISSION_ACTIONS = [
  'place_orders',
  'apply_discounts',
  'void_orders',
  'delete_orders',
  'process_refunds',
  'open_cash_drawer',
  'view_reports',
  'change_prices',
  'add_menu_items',
  'delete_menu_items',
  'view_audit_log',
  'manage_staff',
  'reset_system',
] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const PERMISSION_LABEL: Record<PermissionAction, string> = {
  place_orders: 'Place orders',
  apply_discounts: 'Apply discounts (above the outlet limit needs a manager PIN)',
  void_orders: 'Void orders (a manager PIN is asked where the outlet rule requires it)',
  delete_orders: 'Delete orders',
  process_refunds: 'Process refunds',
  open_cash_drawer: 'Open and count the cash drawer',
  view_reports: 'View reports',
  change_prices: 'Change prices',
  add_menu_items: 'Add menu items',
  delete_menu_items: 'Delete menu items',
  view_audit_log: 'View the audit log',
  manage_staff: 'Manage staff and PINs',
  reset_system: 'Reset the system',
};

export const PERMISSION_DEFAULTS: Record<PermissionRole, Record<PermissionAction, boolean>> = {
  owner: Object.fromEntries(PERMISSION_ACTIONS.map((a) => [a, true])) as Record<PermissionAction, boolean>,
  manager: {
    place_orders: true, apply_discounts: true, void_orders: true, delete_orders: false, process_refunds: true,
    open_cash_drawer: true, view_reports: true, change_prices: false, add_menu_items: true, delete_menu_items: false,
    view_audit_log: false, manage_staff: false, reset_system: false,
  },
  cashier: {
    place_orders: true, apply_discounts: true, void_orders: true, delete_orders: false, process_refunds: true,
    open_cash_drawer: true, view_reports: false, change_prices: false, add_menu_items: false, delete_menu_items: false,
    view_audit_log: false, manage_staff: false, reset_system: false,
  },
  waiter: {
    place_orders: true, apply_discounts: false, void_orders: false, delete_orders: false, process_refunds: false,
    open_cash_drawer: false, view_reports: false, change_prices: false, add_menu_items: false, delete_menu_items: false,
    view_audit_log: false, manage_staff: false, reset_system: false,
  },
  kitchen: {
    place_orders: false, apply_discounts: false, void_orders: false, delete_orders: false, process_refunds: false,
    open_cash_drawer: false, view_reports: false, change_prices: false, add_menu_items: false, delete_menu_items: false,
    view_audit_log: false, manage_staff: false, reset_system: false,
  },
};

export type PermissionMatrix = Partial<Record<PermissionRole, Partial<Record<PermissionAction, boolean>>>>;

// Owner-only actions and the owner column can never be turned off, whatever is stored.
const OWNER_ONLY: PermissionAction[] = ['delete_orders', 'change_prices', 'delete_menu_items', 'view_audit_log', 'manage_staff', 'reset_system'];

export function roleCan(matrix: PermissionMatrix | null | undefined, role: string, action: PermissionAction): boolean {
  if (role === 'owner') return true;
  if (!(PERMISSION_ROLES as readonly string[]).includes(role)) return false;
  if (OWNER_ONLY.includes(action)) return false;
  const stored = matrix?.[role as PermissionRole]?.[action];
  if (typeof stored === 'boolean') return stored;
  return PERMISSION_DEFAULTS[role as PermissionRole][action];
}

// Only the cells the owner may change: every role except the owner, and never the owner-only actions.
export function isEditableCell(role: PermissionRole, action: PermissionAction): boolean {
  return role !== 'owner' && !OWNER_ONLY.includes(action);
}
