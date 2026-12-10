"use client";

import { outletName } from '@/lib/receiptOutlet';

import React from 'react';
import { Menu, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useAppState } from '@/lib/store';
import { BrandMark } from '@/components/site/Site';

interface HeaderProps {
  onMenuClick: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { userProfile } = useAppState();

  return (
    <header className="bg-nx-ink text-white border-b-[1.5px] border-nx-ink sticky top-0 z-30 px-4 py-3 flex items-center justify-between lg:hidden">
      <div className="flex items-center space-x-3">
        <button 
          onClick={onMenuClick}
          className="p-2 rounded-lg border border-white/25 hover:bg-white/10 text-white"
          aria-label="Open Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center space-x-2">
          <BrandMark size={28} />
          <span className="font-bold text-white text-sm truncate font-head">
            {outletName(userProfile) || 'Set your restaurant name'}
          </span>
        </div>
      </div>


      <div className="flex items-center space-x-2">
        <Link
          href="/place-order"
          className="px-3 py-1.5 bg-nx-gold text-nx-ink rounded-lg text-xs font-extrabold flex items-center space-x-1.5 hover:brightness-95 transition"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>New Order</span>
        </Link>
      </div>
    </header>
  );
};
