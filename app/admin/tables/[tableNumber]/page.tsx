"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db, doc, onSnapshot, updateDoc, auth } from '@/lib/firebase';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { Toast } from '@/components/ui/Toast';
import { DiscountApprovalModal } from '@/components/theft/DiscountApprovalModal';
import { discountNeedsApproval } from '@/lib/theftPolicy';
import { logStaffDiscount } from '@/lib/theftClient';

export default function AdminSingleTableDetailView() {
  const params = useParams();
  const router = useRouter();
  const { currentUser, dataOwnerId, activeStaff, userProfile } = useAppState();
  // A staff discount above the outlet limit waits here until a manager approves it with their PIN.
  const [discountAsk, setDiscountAsk] = useState<{ amount: number; limit: number; target: string } | null>(null);
  const rawTableNumber = (params.tableNumber as string) || '1';
  const tableNumber = rawTableNumber.replace(/^table-?/i, '');
  // No fallback — every query/write here must be scoped to the real signed-in owner.
  const restaurantId = dataOwnerId || '';
  const [toastMessage, setToastMessage] = useState('');

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [discountValue, setDiscountValue] = useState<number>(0);
  const [isUpdatingDiscount, setIsUpdatingDiscount] = useState(false);

  const sessionId = `${restaurantId}_${tableNumber}`;

  useEffect(() => {
    if (!restaurantId) { setLoading(false); return; }
    const unsub = onSnapshot(
      doc(db, 'table_sessions', sessionId),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setSession(data);
          setDiscountValue(data.discount || 0);
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Single table detail fetch error:', err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [sessionId, restaurantId]);

  const applyDiscount = async (approvalId?: string) => {
    if (!session) return;
    setIsUpdatingDiscount(true);
    try {
      const subtotal = session.subtotal || 0;
      const discount = Math.max(0, discountValue);
      const grandTotal = Math.max(0, subtotal - discount);

      const isStaff = !!activeStaff && activeStaff.role !== 'owner';
      await updateDoc(doc(db, 'table_sessions', sessionId), {
        discount,
        grand_total: grandTotal,
        discount_set_by: isStaff ? 'staff' : 'owner',
        ...(approvalId ? { discount_approval_id: approvalId } : {}),
      });
      if (isStaff && discount > 0) await logStaffDiscount(`table_sessions/${sessionId}`, discount);
    } catch (e) {
      console.error(e);
    } finally {
      setIsUpdatingDiscount(false);
    }
  };

  const handleApplyDiscount = () => {
    if (!session) return;
    const discount = Math.max(0, discountValue);
    const staffSession = !!activeStaff && activeStaff.role !== 'owner';
    if (staffSession && discountNeedsApproval(userProfile?.discount_limit, discount)) {
      setDiscountAsk({ amount: discount, limit: userProfile?.discount_limit as number, target: `table_sessions/${sessionId}` });
      return;
    }
    applyDiscount();
  };

  const handleReleaseTable = async () => {
    if (!restaurantId) return;
    if (!confirm(`Are you sure you want to release Table #${tableNumber}? This will end the active session.`)) return;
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
      if (!res.ok) {
        setToastMessage('Could not release this table. Please try again.');
        return;
      }
      router.push('/admin/tables');
    } catch (e) {
      console.error(e);
      setToastMessage('Could not release this table. Check your connection and try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto font-sans">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3" />
        <p className="text-xs text-gray-500 font-bold">Loading table details...</p>
      </div>
    );
  }

  const orders = session?.orders || [];
  const subtotal = session?.subtotal || 0;
  const discount = session?.discount || 0;
  const grandTotal = session?.grand_total || Math.max(0, subtotal - discount);

  return (
    <div className="space-y-6 bg-white min-h-screen font-sans max-w-3xl mx-auto p-4">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <button
          onClick={() => router.push('/admin/tables')}
          className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors flex items-center space-x-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Grid</span>
        </button>

        <div className="text-right">
          <h1 className="text-lg font-black text-gray-900">Table #{tableNumber} Details</h1>
          <p className="text-xs text-gray-500 capitalize">Status: <strong>{session?.status || 'Available'}</strong></p>
        </div>
      </div>

      {/* Session Metadata Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs">
        <div>
          <span className="text-gray-500 font-semibold block">Session Started:</span>
          <span className="font-bold text-gray-900">
            {session?.started_at ? new Date(session.started_at).toLocaleString('en-IN') : 'N/A'}
          </span>
        </div>

        <div>
          <span className="text-gray-500 font-semibold block">Guests Count:</span>
          <span className="font-bold text-gray-900">{session?.customer_count || 1} guests</span>
        </div>

        <div>
          <span className="text-gray-500 font-semibold block">Running Total:</span>
          <span className="font-black text-blue-600 text-base">₹{grandTotal}</span>
        </div>
      </div>

      {/* Orders Breakdown */}
      <div className="space-y-4">
        <h2 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-2">
          Order Rounds History ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-6">No order rounds placed yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((rnd: any, idx: number) => (
              <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 text-xs shadow-2xs">
                <div className="flex justify-between items-center font-bold text-gray-900 border-b border-gray-100 pb-2">
                  <span>Round #{rnd.round || idx + 1}</span>
                  <span className="text-blue-600">Subtotal: ₹{rnd.round_total}</span>
                </div>

                <div className="space-y-1 text-gray-700">
                  {(rnd.items || []).map((item: any, iIdx: number) => (
                    <div key={iIdx} className="flex justify-between py-0.5">
                      <span>• {item.item_name} x{item.qty}</span>
                      <span className="font-bold">₹{item.subtotal || item.price * item.qty}</span>
                    </div>
                  ))}
                </div>

                {rnd.notes && (
                  <p className="text-[11px] bg-red-50 text-red-700 p-2 rounded-xl border border-red-200 font-medium mt-1">
                    Special Note: &quot;{rnd.notes}&quot;
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modifier Actions Card */}
      <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-4 text-xs">
        <h3 className="font-bold text-sm text-gray-900">Admin Actions</h3>

        {/* Discount Input */}
        <div className="flex items-center space-x-2">
          <input
            type="number"
            min="0"
            placeholder="Discount Amount (₹)"
            value={discountValue || ''}
            onChange={(e) => setDiscountValue(Number(e.target.value))}
            className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-blue-600 text-gray-900"
          />
          <button
            disabled={isUpdatingDiscount}
            onClick={handleApplyDiscount}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Apply Discount
          </button>
        </div>

        {/* Release Button */}
        <button
          onClick={handleReleaseTable}
          className="w-full py-3 bg-emerald-600 text-white rounded-xl font-extrabold text-xs hover:bg-emerald-700 transition-colors flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Mark Paid & Release Table #{tableNumber}</span>
        </button>
      </div>

      {discountAsk && (
        <DiscountApprovalModal
          amount={discountAsk.amount}
          limit={discountAsk.limit}
          target={discountAsk.target}
          onApproved={(id) => {
            setDiscountAsk(null);
            applyDiscount(id);
          }}
          onCancel={() => setDiscountAsk(null)}
        />
      )}

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
