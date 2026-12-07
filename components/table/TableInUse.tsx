"use client";

import React from 'react';
import { Phone, Lock } from 'lucide-react';
import { RESTAURANT } from '@/lib/constants';

interface TableInUseProps {
  tableNumber: string;
  restaurantName?: string;
}

export const TableInUse: React.FC<TableInUseProps> = ({ tableNumber, restaurantName = '' }) => {
  return (
    <div className="min-h-screen bg-[#FFF7ED] text-gray-900 flex flex-col justify-between p-6 max-w-md mx-auto font-sans select-none">
      
      <div className="my-auto text-center space-y-5">
        <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto text-amber-600 shadow-sm border border-amber-200">
          <Lock className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold text-gray-900">
            Table #{tableNumber} is Currently Occupied
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed max-w-xs mx-auto">
            This table already has an active dining session in progress. Please wait for the current guests to finish or ask our staff for assistance.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-xs space-y-3 mt-6">
          <p className="text-xs font-bold text-gray-800">Need help or want to change table?</p>
          <a
            href={`tel:${RESTAURANT.phone.replace(/\D/g, '')}`}
            className="w-full py-3 bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 hover:bg-amber-700 transition-colors shadow-xs"
          >
            <Phone className="w-4 h-4" />
            <span>Call Restaurant Staff</span>
          </a>
        </div>
      </div>

      <div className="text-center pt-4 border-t border-amber-200 text-[11px] text-gray-500 font-medium">
        {restaurantName} • Contactless Dining
      </div>

    </div>
  );
};
