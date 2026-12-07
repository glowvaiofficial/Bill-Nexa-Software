"use client";

import React, { useState } from 'react';
import { Utensils, Users } from 'lucide-react';

interface WelcomeScreenProps {
  tableNumber: string;
  restaurantName?: string;
  onStartOrdering: (customerCount: number) => void;
  isLoading?: boolean;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  tableNumber,
  restaurantName = '',
  onStartOrdering,
  isLoading = false,
}) => {
  const [selectedGuests, setSelectedGuests] = useState<number>(1);
  const guestOptions = [1, 2, 3, 4, 5, 6];

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-between p-6 max-w-md mx-auto font-sans select-none">
      
      {/* Top Header & Branding */}
      <div className="text-center pt-8 space-y-3">
        <div className="w-20 h-20 mx-auto rounded-full border-2 border-blue-600 p-1 shadow-md overflow-hidden bg-white flex items-center justify-center">
          
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Welcome to</p>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight font-playfair uppercase pt-0.5">
            {restaurantName}
          </h1>
        </div>
      </div>

      {/* Center Table Badge & Guest Count Selector */}
      <div className="space-y-6 my-auto py-8">
        
        {/* Table Badge */}
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-5 text-center shadow-xs">
          <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">🪑 Your Table</p>
          <p className="text-4xl font-black text-[#2563EB] tracking-tight font-bebas mt-1">
            Table #{tableNumber}
          </p>
        </div>

        {/* Guest Selector */}
        <div className="space-y-3 text-center">
          <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center justify-center space-x-1">
            <Users className="w-4 h-4 text-blue-600 inline" />
            <span>How many guests at table?</span>
          </label>

          <div className="grid grid-cols-6 gap-2">
            {guestOptions.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setSelectedGuests(num)}
                className={`h-11 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center justify-center ${
                  selectedGuests === num
                    ? 'bg-[#2563EB] text-white shadow-md scale-105'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                }`}
              >
                {num === 6 ? '6+' : num}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Bottom CTA Button */}
      <div className="pb-6 space-y-3">
        <button
          disabled={isLoading}
          onClick={() => onStartOrdering(selectedGuests)}
          className="w-full py-4 bg-[#2563EB] text-white rounded-2xl font-bold text-base hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 shadow-lg cursor-pointer disabled:opacity-50"
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
          ) : (
            <>
              <Utensils className="w-5 h-5" />
              <span>View Menu & Order</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-center text-gray-400 font-medium">
          No app download needed • Pure browser ordering
        </p>
      </div>

    </div>
  );
};
