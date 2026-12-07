"use client";

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useAppState } from '@/lib/store';
import { liveAlerts, type AlertKind } from '@/lib/liveAlerts';
import { Bell, AlertTriangle, ShoppingCart, Wallet, Package, Clock, CheckCircle2 } from 'lucide-react';

const ICON: Record<AlertKind, React.ReactNode> = {
  expired: <AlertTriangle className="h-4 w-4" />,
  expiring: <Clock className="h-4 w-4" />,
  product: <Package className="h-4 w-4" />,
  ingredient: <AlertTriangle className="h-4 w-4" />,
  order: <ShoppingCart className="h-4 w-4" />,
  cash: <Wallet className="h-4 w-4" />,
};

export default function NotificationsPage() {
  const { products, rawMaterials, batches, orders, shiftLogs, userProfile } = useAppState();

  const alerts = useMemo(() => liveAlerts({
    products, rawMaterials, batches, orders, shiftLogs,
    expiryWarnDays: userProfile?.expiry_warn_days,
    pendingAlertMinutes: userProfile?.pending_alert_minutes,
  }), [products, rawMaterials, batches, orders, shiftLogs, userProfile]);

  const tone = {
    urgent: 'border-red-300 bg-red-50 text-red-900',
    attention: 'border-amber-300 bg-amber-50 text-amber-900',
    info: 'border-blue-200 bg-blue-50 text-blue-900',
  } as const;

  return (
    <div className="space-y-6 font-sans text-[#111827]">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Notifications</h1>
        <p className="text-xs text-gray-500">Live alerts from your stock, orders and cash. Nothing here is stored; each alert clears when its cause is fixed.</p>
      </div>

      {alerts.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
          <CheckCircle2 className="h-5 w-5" />
          <p className="text-sm font-semibold">Nothing needs your attention right now.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {alerts.map((a) => (
            <li key={a.id}>
              <Link href={a.href} className={`flex items-start gap-3 rounded-2xl border p-4 hover:shadow-sm ${tone[a.level]}`}>
                <span className="mt-0.5">{ICON[a.kind]}</span>
                <span className="flex-1">
                  <span className="block text-sm font-bold">{a.title}</span>
                  <span className="block text-xs opacity-80">{a.detail}</span>
                </span>
                <Bell className="mt-0.5 h-4 w-4 opacity-40" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
