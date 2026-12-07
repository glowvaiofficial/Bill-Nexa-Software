"use client";

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Utensils, Receipt } from 'lucide-react';

interface OrderConfirmedProps {
  tableNumber: string;
  roundNumber: number;
  newTotal: number;
  onOrderMore: () => void;
  onTrackBill: () => void;
}

export const OrderConfirmed: React.FC<OrderConfirmedProps> = ({
  tableNumber,
  roundNumber,
  newTotal,
  onOrderMore,
  onTrackBill,
}) => {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onOrderMore();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onOrderMore]);

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-between p-6 max-w-md mx-auto font-sans select-none text-center">
      
      <div className="my-auto space-y-6">
        
        {/* Animated Check Icon */}
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md border border-emerald-200 animate-bounce">
          <CheckCircle2 className="w-12 h-12" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Order Placed!</h1>
          <p className="text-xs text-gray-500 font-medium max-w-xs mx-auto">
            Your Round #{roundNumber} order has been sent directly to the kitchen chef.
          </p>
        </div>

        {/* Prep Timer Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-2 max-w-xs mx-auto">
          <div className="flex items-center justify-center space-x-1.5 text-blue-700 font-bold text-xs">
            <Clock className="w-4 h-4" />
            <span>Estimated prep time: 15–20 mins</span>
          </div>
          <p className="text-[11px] text-blue-600 font-semibold">
            Table #{tableNumber} • Running Total: ₹{newTotal}
          </p>
        </div>

        <p className="text-[11px] text-gray-400 font-semibold">
          Returning to menu in {countdown}s...
        </p>

      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5 pb-6">
        <button
          onClick={onOrderMore}
          className="w-full py-3.5 bg-[#2563EB] text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 shadow-md cursor-pointer"
        >
          <Utensils className="w-4 h-4" />
          <span>🍽️ Order More Items</span>
        </button>

        <button
          onClick={onTrackBill}
          className="w-full py-3 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Receipt className="w-4 h-4" />
          <span>📊 Track Live Bill</span>
        </button>
      </div>

    </div>
  );
};
