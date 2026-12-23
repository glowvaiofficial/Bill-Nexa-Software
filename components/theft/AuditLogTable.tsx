'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, onSnapshot, query, where } from '@/lib/firebase';
import { csvLine } from '@/lib/salesReport';

// The owner's audit trail: every sensitive action, newest first. Records are written by the server and cannot be edited.

interface AuditRow {
  id: string;
  staff_id?: string;
  staff_name: string;
  staff_role: string;
  action_type: string;
  action_details: Record<string, unknown>;
  order_id: string | null;
  amount: number | null;
  approved_by: { name: string; role: string } | null;
  timestamp: string;
  device_info: string;
  flagged: boolean;
  flag_reason: string;
}

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  order_voided: 'Bill voided',
  order_deleted: 'Bill deleted',
  discount_applied: 'Discount applied',
  manager_approval_given: 'Approval given',
  manager_approval_denied: 'Approval refused',
  failed_pin_attempt: 'Failed PIN attempts',
  refund_processed: 'Refund processed',
  cash_entry_recorded: 'Cash entry recorded',
  shift_opened: 'Shift opened',
  shift_closed: 'Shift closed',
  cash_drop: 'Mid-shift cash drop',
  staff_meal_logged: 'Staff meal logged',
  stock_discrepancy: 'Stock does not match sales',
  price_changed: 'Price changed',
  menu_item_added: 'Menu item added',
  menu_item_deleted: 'Menu item deleted',
  staff_login: 'Staff sign-in',
};

// Colour by kind, as the spec lays out: red voids and deletes, amber discounts and refunds, green orders, blue logins, grey menu changes.
const KIND: Record<string, { dot: string }> = {
  order_voided: { dot: 'bg-red-500' },
  order_deleted: { dot: 'bg-red-500' },
  failed_pin_attempt: { dot: 'bg-red-500' },
  manager_approval_denied: { dot: 'bg-red-500' },
  discount_applied: { dot: 'bg-amber-500' },
  refund_processed: { dot: 'bg-amber-500' },
  cash_entry_recorded: { dot: 'bg-amber-500' },
  manager_approval_given: { dot: 'bg-emerald-500' },
};

const money = (n: number | null) => (n === null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`);
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function AuditLogTable({ initialStaff }: { initialStaff?: string }) {
  const { dataOwnerId } = useAppState();
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [error, setError] = useState('');
  const [staff, setStaff] = useState(initialStaff || 'all');
  const [action, setAction] = useState('all');
  const [range, setRange] = useState<'today' | '7' | 'all'>('today');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!dataOwnerId) return;
    return onSnapshot(
      query(collection(db, 'audit_logs'), where('owner_id', '==', dataOwnerId)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditRow, 'id'>) }));
        list.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
        setRows(list.slice(0, 1000));
      },
      () => setError('The audit log could not be loaded. Check that you are signed in as the owner.'),
    );
  }, [dataOwnerId]);

  const today = dayKey(new Date().toISOString());
  const staffNames = useMemo(() => Array.from(new Set(rows.map((r) => r.staff_name).filter(Boolean))).sort(), [rows]);

  const visible = rows.filter((r) => {
    if (staff !== 'all' && r.staff_name !== staff) return false;
    if (action !== 'all' && r.action_type !== action) return false;
    if (flaggedOnly && !r.flagged) return false;
    if (range === 'today' && dayKey(r.timestamp) !== today) return false;
    if (range === '7' && Date.now() - new Date(r.timestamp).getTime() > 7 * 86_400_000) return false;
    if (orderSearch.trim() && !String(r.order_id || '').toLowerCase().includes(orderSearch.trim().toLowerCase())) return false;
    return true;
  });

  const exportCsv = () => {
    const header = ['When', 'Action', 'Staff', 'Role', 'Order', 'Amount', 'Approved by', 'Flagged', 'Flag reason', 'Device'];
    // Every cell is quoted, and text a spreadsheet would run as a formula is neutralised (staff names and device text are typed by people).
    const lines = visible.map((r) => csvLine([
      when(r.timestamp), AUDIT_ACTION_LABEL[r.action_type] || r.action_type, r.staff_name, r.staff_role, r.order_id ?? '',
      r.amount ?? '', r.approved_by ? `${r.approved_by.name} (${r.approved_by.role})` : '', r.flagged ? 'yes' : 'no', r.flag_reason, r.device_info,
    ]));
    const blob = new Blob([[csvLine(header), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const select = 'rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900';

  return (
    <div className="space-y-4">
      {error && <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">{error}</div>}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="al-staff" className="mb-1 block text-xs font-bold text-gray-800">Staff</label>
          <select id="al-staff" value={staff} onChange={(e) => setStaff(e.target.value)} className={select}>
            <option value="all">All staff</option>
            {staffNames.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="al-action" className="mb-1 block text-xs font-bold text-gray-800">Action</label>
          <select id="al-action" value={action} onChange={(e) => setAction(e.target.value)} className={select}>
            <option value="all">All actions</option>
            {Object.entries(AUDIT_ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="al-range" className="mb-1 block text-xs font-bold text-gray-800">Date</label>
          <select id="al-range" value={range} onChange={(e) => setRange(e.target.value as 'today' | '7' | 'all')} className={select}>
            <option value="today">Today</option>
            <option value="7">Last 7 days</option>
            <option value="all">All time</option>
          </select>
        </div>
        <div>
          <label htmlFor="al-order" className="mb-1 block text-xs font-bold text-gray-800">Order #</label>
          <input id="al-order" value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Search by order" className={select} />
        </div>
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} /> Flagged only
        </label>
        <button type="button" onClick={exportCsv} className="ml-auto rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer">
          Export to CSV
        </button>
      </div>

      <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
        {visible.length === 0 && <li className="p-6 text-center text-sm font-semibold text-gray-700">Nothing matches these filters.</li>}
        {visible.map((r) => {
          const kind = KIND[r.action_type] || { dot: 'bg-gray-400' };
          return (
            <li key={r.id} className={`px-4 py-3 ${r.flagged ? 'border-l-[3px] border-l-amber-500 bg-amber-50' : ''}`}>
              <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full items-start gap-3 text-left cursor-pointer">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${kind.dot}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900">{AUDIT_ACTION_LABEL[r.action_type] || r.action_type}</p>
                  <p className="text-xs font-semibold text-gray-700">
                    by {r.staff_name || 'Unknown'} ({r.staff_role || 'staff'})
                    {r.approved_by ? ` · approved by ${r.approved_by.name}` : ''}
                    {r.order_id ? ` · order ${String(r.order_id).slice(0, 14)}` : ''}
                    {r.amount !== null ? ` · ${money(r.amount)}` : ''}
                  </p>
                  {r.flagged && <p className="mt-0.5 text-xs font-bold text-amber-800">⚠ {r.flag_reason || 'Flagged'}</p>}
                </div>
                <span className="shrink-0 text-xs font-semibold text-gray-600">{when(r.timestamp)}</span>
              </button>
              {open === r.id && (
                <div className="mt-3 space-y-2 rounded-lg bg-gray-50 p-3 text-xs text-gray-800">
                  <p><span className="font-bold">Device:</span> {r.device_info || '—'}</p>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded bg-white p-2 font-mono text-[11px]">{JSON.stringify(r.action_details, null, 2)}</pre>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs font-semibold text-gray-600">Showing {visible.length} of the latest {rows.length} records. Records are permanent and cannot be edited.</p>
    </div>
  );
}
