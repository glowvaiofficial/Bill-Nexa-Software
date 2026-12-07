"use client";

import React from 'react';
import { MenuItem } from '@/types';
import { X } from 'lucide-react';

interface VariantSheetProps {
  item: MenuItem | null;
  onClose: () => void;
  onSelectVariant: (item: MenuItem, variant: 'full' | 'half', label: string) => void;
}

export const VariantSheet: React.FC<VariantSheetProps> = ({ item, onClose, onSelectVariant }) => {
  if (!item) return null;

  const halfPrice = item.half_price;
  const fullPrice = item.price;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center select-none font-sans">
      <div className="bg-white w-full max-w-md rounded-t-3xl p-6 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-gray-900">{item.name}</h3>
            <p className="text-xs text-gray-500">Choose portion size for this dish</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options List */}
        <div className="space-y-3 pt-1">
          {halfPrice && (
            <button
              onClick={() => onSelectVariant(item, 'half', '1 Person')}
              className="w-full p-4 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-400 rounded-2xl flex items-center justify-between transition-all cursor-pointer group text-left"
            >
              <div>
                <p className="font-bold text-sm text-gray-900 group-hover:text-blue-700">1 Person Portion (Half)</p>
                <p className="text-xs text-gray-500">Ideal for single guest serving</p>
              </div>
              <div className="text-right font-extrabold text-blue-600 text-base">
                ₹{halfPrice}
              </div>
            </button>
          )}
          <button
            onClick={() => onSelectVariant(item, 'full', '2 Persons')}
            className="w-full p-4 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-400 rounded-2xl flex items-center justify-between transition-all cursor-pointer group text-left"
          >
            <div>
              <p className="font-bold text-sm text-gray-900 group-hover:text-blue-700">2 Persons Portion (Full)</p>
              <p className="text-xs text-gray-500">Full standard portion serving</p>
            </div>
            <div className="text-right font-extrabold text-blue-600 text-base">
              ₹{fullPrice}
            </div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl text-xs hover:bg-gray-200 transition-colors cursor-pointer mt-2"
        >
          Cancel
        </button>

      </div>
    </div>
  );
};
