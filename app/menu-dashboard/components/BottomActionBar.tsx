"use client";

import React from 'react';
import { Upload, PlusCircle, Plus } from 'lucide-react';

interface BottomActionBarProps {
  onOpenUpload: () => void;
  onOpenCategory: () => void;
  onOpenAddItem: () => void;
}

// Floats above the phone tab bar, and sits bottom-right on desktop so the dock keeps the centre.
const BTN = 'flex-1 lg:flex-none lg:px-5 h-11 rounded-xl border-2 border-[#0B1026] flex items-center justify-center gap-2 text-sm font-bold cursor-pointer transition-transform active:translate-y-[3px] active:shadow-none';

export const BottomActionBar: React.FC<BottomActionBarProps> = ({ onOpenUpload, onOpenCategory, onOpenAddItem }) => {
  return (
    <div className="fixed z-40 bottom-[78px] inset-x-3 lg:inset-x-auto lg:bottom-5 lg:right-6 flex gap-2 p-2 rounded-2xl bg-[#0B1026] border-2 border-[#2A3470] shadow-[0_5px_0_#05081A,0_14px_30px_rgba(11,16,38,0.35)] font-sans">
      <button type="button" onClick={onOpenUpload} className={`${BTN} bg-[#8B5CF6] text-white shadow-[0_4px_0_#5B33B8]`}>
        <Upload className="w-4 h-4" /> Upload
      </button>
      <button type="button" onClick={onOpenCategory} className={`${BTN} bg-[#0EA5E9] text-white shadow-[0_4px_0_#0A6C9C]`}>
        <PlusCircle className="w-4 h-4" /> Category
      </button>
      <button type="button" onClick={onOpenAddItem} className={`${BTN} bg-[#FFB81C] text-[#0B1026] shadow-[0_4px_0_#B77F00]`}>
        <Plus className="w-4 h-4" strokeWidth={3} /> Add Item
      </button>
    </div>
  );
};
