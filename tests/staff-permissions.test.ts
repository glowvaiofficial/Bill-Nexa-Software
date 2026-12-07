import { describe, it, expect } from 'vitest';
import { roleCan, isEditableCell, PERMISSION_DEFAULTS } from '@/lib/staffPermissions';

describe('roles & permissions matrix', () => {
  it('defaults keep what each role can already do', () => {
    expect(roleCan(null, 'cashier', 'place_orders')).toBe(true);
    expect(roleCan(null, 'cashier', 'apply_discounts')).toBe(true);
    expect(roleCan(null, 'cashier', 'open_cash_drawer')).toBe(true);
    expect(roleCan(null, 'cashier', 'view_reports')).toBe(false);
    expect(roleCan(null, 'waiter', 'void_orders')).toBe(false);
    expect(roleCan(null, 'waiter', 'apply_discounts')).toBe(false);
    expect(roleCan(null, 'kitchen', 'place_orders')).toBe(false);
  });

  it('the owner can do everything, whatever is stored', () => {
    const stored = { owner: { void_orders: false, manage_staff: false } } as any;
    expect(roleCan(stored, 'owner', 'void_orders')).toBe(true);
    expect(roleCan(stored, 'owner', 'manage_staff')).toBe(true);
  });

  it('owner-only actions stay locked for every other role', () => {
    const stored = { manager: { manage_staff: true, view_audit_log: true, delete_orders: true } } as any;
    expect(roleCan(stored, 'manager', 'manage_staff')).toBe(false);
    expect(roleCan(stored, 'manager', 'view_audit_log')).toBe(false);
    expect(roleCan(stored, 'manager', 'delete_orders')).toBe(false);
  });

  it('a stored value overrides the default', () => {
    const stored = { cashier: { apply_discounts: false }, waiter: { void_orders: true } } as any;
    expect(roleCan(stored, 'cashier', 'apply_discounts')).toBe(false);
    expect(roleCan(stored, 'waiter', 'void_orders')).toBe(true);
  });

  it('unknown roles get nothing', () => {
    expect(roleCan(null, 'stranger', 'place_orders')).toBe(false);
  });

  it('owner column and owner-only actions are not editable', () => {
    expect(isEditableCell('owner', 'place_orders')).toBe(false);
    expect(isEditableCell('manager', 'manage_staff')).toBe(false);
    expect(isEditableCell('cashier', 'apply_discounts')).toBe(true);
  });

  it('defaults exist for every role and action', () => {
    for (const role of Object.keys(PERMISSION_DEFAULTS)) {
      expect(Object.keys(PERMISSION_DEFAULTS[role as keyof typeof PERMISSION_DEFAULTS]).length).toBe(13);
    }
  });
});
