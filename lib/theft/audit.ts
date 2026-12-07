// The audit trail. Every sensitive action writes one record to audit_logs, from the server only, so a
// browser cannot write, change or delete an entry. Owners can read their own records.
import type { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { AlertSettings, alertSettingsFrom } from '@/lib/alertSettings';

export type AuditAction =
  | 'order_voided'
  | 'order_deleted'
  | 'discount_applied'
  | 'manager_approval_given'
  | 'manager_approval_denied'
  | 'failed_pin_attempt'
  | 'refund_processed'
  | 'cash_entry_recorded'
  | 'shift_opened'
  | 'shift_closed'
  | 'cash_drop'
  | 'staff_meal_logged'
  | 'stock_discrepancy'
  | 'price_changed'
  | 'menu_item_added'
  | 'menu_item_deleted'
  | 'staff_login';

export interface AuditEntry {
  ownerId: string;
  actor: { id: string; name: string; role: string };
  action: AuditAction;
  details: Record<string, unknown>;
  orderId?: string | null;
  amount?: number | null;
  approver?: { id: string; name: string; role: string } | null;
  flagged?: boolean;
  flagReason?: string;
  req?: NextRequest;
}

export function deviceInfo(req?: NextRequest): string {
  if (!req) return 'server';
  const ua = (req.headers.get('user-agent') || 'unknown browser').slice(0, 160);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown ip';
  return `${ua} | ${ip}`;
}

export async function writeAudit(e: AuditEntry): Promise<void> {
  await adminDb().collection('audit_logs').add({
    owner_id: e.ownerId,
    staff_id: e.actor.id,
    staff_name: e.actor.name,
    staff_role: e.actor.role,
    action_type: e.action,
    action_details: e.details,
    order_id: e.orderId ?? null,
    amount: e.amount ?? null,
    approved_by: e.approver ? { id: e.approver.id, name: e.approver.name, role: e.approver.role } : null,
    timestamp: new Date().toISOString(),
    device_info: deviceInfo(e.req),
    flagged: !!e.flagged,
    flag_reason: e.flagReason ?? '',
  });
}

// An in-app alert for the owner. WhatsApp sending is a later phase; whatsapp_sent stays false until then.
export async function raiseAlert(args: {
  ownerId: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  staff: { id: string; name: string };
  details: string;
  amount?: number | null;
  orderId?: string | null;
}): Promise<void> {
  await adminDb().collection('theft_alerts').add({
    owner_id: args.ownerId,
    alert_type: args.type,
    severity: args.severity,
    staff_id: args.staff.id,
    staff_name: args.staff.name,
    details: args.details,
    amount: args.amount ?? null,
    order_id: args.orderId ?? null,
    timestamp: new Date().toISOString(),
    is_read: false,
    whatsapp_sent: false,
  });
}

// The outlet's alert settings (see lib/alertSettings.ts). Defaults apply when the owner has not changed them.
export async function alertSettingsFor(ownerId: string): Promise<AlertSettings> {
  const snap = await adminDb().collection('users').doc(ownerId).get();
  return alertSettingsFrom(snap.data()?.alert_settings);
}
