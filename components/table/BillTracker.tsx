"use client";

import React, { useEffect, useState } from 'react';
import { db, doc, getDoc } from '@/lib/firebase';
import { useTableSession } from '@/lib/useTableSession';
import { QRCodeSVG } from 'qrcode.react';
import { Receipt, ArrowLeft } from 'lucide-react';

interface BillTrackerProps {
  tableNumber: string;
  restaurantId?: string;
  sessionToken?: string;
  onBackToMenu: () => void;
  onRequestBill: () => void;
}

export const BillTracker: React.FC<BillTrackerProps> = ({
  tableNumber,
  restaurantId = '',
  sessionToken = '',
  onBackToMenu,
  onRequestBill,
}) => {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // The outlet's own UPI ID (set in its settings). Nothing is shown until it is set.
  const [upiId, setUpiId] = useState('');
  const [outletName, setOutletName] = useState('');
  useEffect(() => {
    getDoc(doc(db, 'public_outlets', restaurantId))
      .then((snap) => {
        const d = snap.exists() ? (snap.data() as any) : {};
        setUpiId(String(d.upi_id || ''));
        setOutletName(String(d.name || ''));
      })
      .catch(() => setUpiId(''));
  }, [restaurantId]);

  // The bill, kept up to date by asking the server (it answers only for the guest whose token matches this table).
  useTableSession({
    restaurantId,
    tableNumber,
    sessionToken,
    onSession: (data) => { setSession(data); setLoading(false); },
    onEnded: () => { setSession(null); setLoading(false); },
  });
  // Without a token there is nothing to read.
  useEffect(() => { if (!sessionToken && restaurantId) setLoading(false); }, [sessionToken, restaurantId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto font-sans">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3" />
        <p className="text-xs text-gray-500 font-bold">Connecting to live bill tracker...</p>
      </div>
    );
  }

  const status = session?.status || 'available';
  const orders = session?.orders || [];
  const subtotal = session?.subtotal || 0;
  const discount = session?.discount || 0;
  const grandTotal = session?.grand_total || Math.max(0, subtotal - discount);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans max-w-md mx-auto select-none pb-12">
      
      {/* Top Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-20 flex items-center justify-between shadow-xs">
        <button
          onClick={onBackToMenu}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors cursor-pointer flex items-center space-x-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-xs font-bold">Menu</span>
        </button>

        <h1 className="font-extrabold text-base text-gray-900 flex items-center space-x-1.5">
          <Receipt className="w-4 h-4 text-blue-600" />
          <span>Live Bill Tracker</span>
        </h1>

        <span className="bg-blue-50 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full border border-blue-200">
          Table #{tableNumber}
        </span>
      </div>

      {/* Body */}
      <div className="p-4 space-y-4 flex-1">
        
        {/* Status Indicator Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-2xs space-y-2 text-center">
          <div className="flex items-center justify-center space-x-2">
            {status === 'payment_pending' ? (
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </span>
            ) : status === 'active' ? (
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            ) : (
              <span className="h-3 w-3 rounded-full bg-gray-400" />
            )}

            <span className="font-extrabold text-sm text-gray-900 capitalize">
              {status === 'payment_pending'
                ? 'Bill Requested — Staff Coming'
                : status === 'active'
                ? 'Session Active & Ordering'
                : 'Table Available'}
            </span>
          </div>

          <p className="text-[11px] text-gray-500 font-medium">
            {status === 'payment_pending'
              ? 'Our waiter has been notified. You can also pay instantly via UPI QR below.'
              : 'Add more items or request final bill anytime.'}
          </p>
        </div>

        {/* Total Card */}
        <div className="bg-[#0F0F0F] text-white rounded-2xl p-6 shadow-md text-center space-y-2">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-widest">Running Grand Total</p>
          <p className="text-4xl font-black text-blue-400 font-bebas tracking-tight">
            ₹{grandTotal.toFixed(2)}
          </p>
          {discount > 0 && (
            <p className="text-xs text-emerald-400 font-bold">Includes Special Discount -₹{discount}</p>
          )}
        </div>

        {/* Orders History Timeline */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3 shadow-2xs">
          <h3 className="font-bold text-xs text-gray-700 uppercase tracking-wider border-b border-gray-100 pb-2">
            Order Rounds Timeline ({orders.length})
          </h3>

          {orders.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">No order rounds placed yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((rnd: any, idx: number) => (
                <div key={idx} className="border-l-2 border-blue-600 pl-3 py-1 space-y-1">
                  <div className="flex justify-between items-center text-xs font-bold text-gray-900">
                    <span>Round #{rnd.round || idx + 1}</span>
                    <span className="text-blue-600">₹{rnd.round_total}</span>
                  </div>

                  <div className="text-[11px] text-gray-500 space-y-0.5">
                    {(rnd.items || []).map((item: any, iIdx: number) => (
                      <div key={iIdx} className="flex justify-between">
                        <span>• {item.item_name} x{item.qty}</span>
                        <span>₹{item.subtotal || item.price * item.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment QR Section */}
        {status === 'payment_pending' && (
          <div className="bg-white border-2 border-amber-400 rounded-2xl p-5 shadow-lg text-center space-y-4">
            <div>
              <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider border border-amber-300">
                Staff Notified ✅
              </span>
              <h3 className="text-lg font-black text-gray-900 mt-2">Pay Your Table Bill</h3>
              <p className="text-xs text-gray-500">Scan QR below with GPay, PhonePe, Paytm or BHIM</p>
            </div>

            {upiId && (<>
            <div className="flex justify-center">
              <div className="p-3 bg-white border-2 border-black rounded-2xl shadow-xs inline-block">
                <QRCodeSVG
                  value={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(outletName)}&am=${grandTotal.toFixed(2)}&cu=INR`}
                  size={180}
                  level="M"
                  fgColor="#000000"
                  bgColor="#FFFFFF"
                  includeMargin={false}
                />
              </div>
            </div>

            <div className="text-xs space-y-1">
              <p className="font-black text-gray-900">UPI ID: <span className="text-blue-600">{upiId}</span></p>
              <p className="text-[10px] text-gray-500 font-medium">Accepts all UPI payment apps</p>
            </div>
            </>)}

          </div>
        )}

      </div>

      {/* Action Bar */}
      <div className="p-4 bg-white border-t border-gray-200 space-y-2 sticky bottom-0">
        <button
          onClick={onBackToMenu}
          className="w-full py-3.5 bg-[#2563EB] text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-md cursor-pointer"
        >
          + Order More Items
        </button>

        {status !== 'payment_pending' && (
          <button
            onClick={onRequestBill}
            className="w-full py-3 bg-white border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors cursor-pointer"
          >
            🧾 Request Bill & Pay
          </button>
        )}
      </div>

    </div>
  );
};
