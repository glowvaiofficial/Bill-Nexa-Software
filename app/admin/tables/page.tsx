"use client";

import React, { useEffect, useState } from 'react';
import { db, collection, onSnapshot, query, where, auth } from '@/lib/firebase';
import { useAppState } from '@/lib/store';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Toast } from '@/components/ui/Toast';

export default function AdminTablesGridDashboard() {
  const { tables, currentUser, dataOwnerId } = useAppState();
  const [sessionsMap, setSessionsMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [releasingTableId, setReleasingTableId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  // No fallback: every query/write here must be scoped to the real signed-in owner, never a
  // guessed id. handleReleaseTable guards on this being set before it ever fires a request.
  const restaurantId = dataOwnerId || '';

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'table_sessions'), where('restaurant_id', '==', dataOwnerId)),
      (snapshot) => {
        const map: Record<string, any> = {};
        snapshot.forEach((docSnap) => {
          map[docSnap.id] = docSnap.data();
        });
        setSessionsMap(map);
        setLoading(false);
      },
      (err) => {
        console.warn('Realtime table sessions error:', err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [dataOwnerId]);

  const handleReleaseTable = async (tableNumber: number | string) => {
    if (!restaurantId) return;
    setReleasingTableId(String(tableNumber));
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
      if (!idToken) {
        setToastMessage('Sign in again to release tables.');
        return;
      }
      const res = await fetch('/api/table/release-table', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ tableNumber, restaurantId }),
      });
      // The button used to reset to "Release Table" on any outcome, including a failed request —
      // staff would assume the table was free while the guest's session was still live. Checking
      // the response means a failure now actually says so instead of looking identical to success.
      if (!res.ok) {
        setToastMessage(`Could not release table ${tableNumber}. Please try again.`);
      }
    } catch (e) {
      console.error('Release error:', e);
      setToastMessage(`Could not release table ${tableNumber}. Check your connection and try again.`);
    } finally {
      setReleasingTableId(null);
    }
  };

  return (
    <div className="space-y-6 bg-white min-h-screen font-sans">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold text-gray-900">Table Management Dashboard</h1>
            <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-50 text-red-600 border border-red-200">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
              <span>LIVE SYNC</span>
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Real-time customer QR table sessions, active orders & instant table release controls.
          </p>
        </div>

        {/* Legend Pills */}
        <div className="flex items-center space-x-2 text-xs font-semibold">
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md flex items-center space-x-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Available</span>
          </span>
          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-md flex items-center space-x-1">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            <span>Active</span>
          </span>
          <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-300 rounded-md flex items-center space-x-1">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            <span>Bill Requested</span>
          </span>
        </div>
      </div>

      {/* Grid of Tables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {tables.map((tbl) => {
          const sessionId = `${restaurantId}_${tbl.table_number}`;
          const session = sessionsMap[sessionId];
          const status = session?.status || 'available';
          const isBillRequested = status === 'payment_pending';
          const isActive = status === 'active';
          const isAvailable = status === 'available' || status === 'released';

          const itemsCount = (session?.orders || []).reduce((sum: number, r: any) => sum + (r.items?.length || 0), 0);
          const runningTotal = session?.grand_total || session?.subtotal || 0;

          return (
            <div
              key={tbl.id}
              className={`rounded-2xl p-5 border flex flex-col justify-between space-y-4 transition-all ${
                isBillRequested
                  ? 'bg-amber-50/70 border-amber-400 shadow-md animate-tablePulse'
                  : isActive
                  ? 'bg-blue-50/60 border-blue-300 shadow-xs'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              {/* Top Row: Table Name & Status Badge */}
              <div className="flex items-center justify-between border-b border-gray-200/80 pb-3">
                <span className="font-extrabold text-base text-gray-900">
                  Table #{tbl.table_number}
                </span>

                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center space-x-1 border ${
                    isBillRequested
                      ? 'bg-amber-100 text-amber-900 border-amber-300 uppercase tracking-wider'
                      : isActive
                      ? 'bg-blue-100 text-blue-900 border-blue-300'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isBillRequested ? 'bg-amber-500 animate-ping' : isActive ? 'bg-blue-600' : 'bg-emerald-500'
                    }`}
                  />
                  <span>{isBillRequested ? 'Bill Requested' : isActive ? 'Active' : 'Available'}</span>
                </span>
              </div>

              {/* Middle Section: Orders & Amount */}
              <div className="space-y-1.5 py-1">
                {isAvailable ? (
                  <div className="text-center py-4 text-xs text-gray-400 font-medium">
                    No active customer session
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500 font-semibold">Ordered Items:</span>
                      <span className="font-bold text-gray-900">{itemsCount} items</span>
                    </div>

                    <div className="flex justify-between items-baseline pt-1">
                      <span className="text-xs text-gray-500 font-semibold">Running Total:</span>
                      <span className="text-xl font-black text-blue-600 font-bebas">
                        ₹{runningTotal}
                      </span>
                    </div>

                    {session?.customer_count > 0 && (
                      <p className="text-[11px] text-gray-500 font-medium pt-0.5">
                        👥 Guests at table: {session.customer_count}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-gray-200/80 space-y-2">
                {!isAvailable && (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/admin/tables/${tbl.table_number}`}
                      className="py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors text-center flex items-center justify-center space-x-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </Link>

                    <button
                      disabled={releasingTableId === String(tbl.table_number)}
                      onClick={() => handleReleaseTable(tbl.table_number)}
                      className="py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors text-center cursor-pointer shadow-2xs"
                    >
                      {releasingTableId === String(tbl.table_number) ? 'Releasing...' : 'Release Table'}
                    </button>
                  </div>
                )}

                {isAvailable && (
                  <Link
                    href="/table-qr"
                    className="w-full py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors text-center block"
                  >
                    View / Print QR Card
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
