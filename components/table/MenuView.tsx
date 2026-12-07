"use client";

import React, { useState } from 'react';
import { MenuItem, MenuCategory } from '@/types';
import { Search, ShoppingBag, Receipt } from 'lucide-react';

export interface TableCartLine {
  item: MenuItem;
  qty: number;
  variant: 'full' | 'half';
  variantLabel?: string;
  notes?: string;
}

interface MenuViewProps {
  tableNumber: string;
  restaurantName?: string;
  categories: MenuCategory[];
  items: MenuItem[];
  cart: TableCartLine[];
  onAddToCart: (item: MenuItem, variant?: 'full' | 'half', variantLabel?: string) => void;
  onUpdateQty: (itemId: string, variant: 'full' | 'half', delta: number) => void;
  onOpenVariantSheet: (item: MenuItem) => void;
  onViewCart: () => void;
  onTrackBill: () => void;
  runningTotal?: number;
}

export const MenuView: React.FC<MenuViewProps> = ({
  tableNumber,
  restaurantName = '',
  categories,
  items,
  cart,
  onAddToCart,
  onUpdateQty,
  onOpenVariantSheet,
  onViewCart,
  onTrackBill,
  runningTotal = 0,
}) => {
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = items.filter((item) => {
    const matchesCat = selectedCatId === 'all' || item.category_id === selectedCatId;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const cartItemsCount = cart.reduce((sum, c) => sum + c.qty, 0);
  const cartSubtotal = cart.reduce((sum, c) => {
    const price = c.variant === 'half' && c.item.half_price != null ? c.item.half_price : c.item.price;
    return sum + price * c.qty;
  }, 0);

  const getItemQtyInCart = (itemId: string): number => {
    return cart.filter((c) => c.item.id === itemId).reduce((sum, c) => sum + c.qty, 0);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans max-w-md mx-auto select-none pb-24">
      
      {/* Fixed Top Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-20 flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-2">
          
          <div>
            <h2 className="font-extrabold text-xs text-gray-900 line-clamp-1 uppercase">
              {restaurantName}
            </h2>
            <p className="text-[10px] text-gray-500 font-semibold">Contactless Menu</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {runningTotal > 0 && (
            <button
              onClick={onTrackBill}
              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold flex items-center space-x-1 cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Bill: ₹{runningTotal}</span>
            </button>
          )}

          <span className="bg-blue-50 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full border border-blue-200">
            Table #{tableNumber}
          </span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 bg-white border-b border-gray-100 sticky top-[57px] z-10 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search dishes (e.g. Biryani, Noodles)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border border-gray-200 rounded-2xl text-xs text-gray-900 focus:outline-none focus:border-blue-600 font-medium"
          />
        </div>

        {/* Category Horizontal Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar pt-1 pb-0.5">
          <button
            onClick={() => setSelectedCatId('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCatId === 'all'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
            }`}
          >
            All Items ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCatId(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCatId === cat.id
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu List */}
      <div className="p-4 space-y-3 flex-1">
        {filteredItems.map((item) => {
          const qtyInCart = getItemQtyInCart(item.id);
          const isVeg = !item.name.toLowerCase().includes('chicken') && !item.name.toLowerCase().includes('egg');

          return (
            <div
              key={item.id}
              className="bg-white border border-gray-200 rounded-2xl p-3.5 shadow-2xs flex items-center justify-between space-x-3 hover:border-blue-200 transition-all"
            >
              {/* Left Info */}
              <div className="flex-1 space-y-1">
                <div className="flex items-center space-x-1.5">
                  <span className={`w-3.5 h-3.5 border flex items-center justify-center rounded-xs shrink-0 ${isVeg ? 'border-emerald-600' : 'border-red-600'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                  </span>
                  <h3 className="font-bold text-sm text-gray-900 leading-snug">{item.name}</h3>
                </div>

                <div className="text-xs font-extrabold text-blue-600">
                  {item.half_price ? (
                    <span>1 Person: ₹{item.half_price} | 2 Persons: ₹{item.price}</span>
                  ) : (
                    <span>₹{item.price}</span>
                  )}
                </div>
              </div>

              {/* Add / Qty Controls */}
              <div className="shrink-0">
                {!item.is_available ? (
                  <span className="text-[10px] bg-gray-100 text-gray-400 font-bold px-3 py-1.5 rounded-full border border-gray-200">
                    Unavailable
                  </span>
                ) : qtyInCart === 0 ? (
                  <button
                    onClick={() => {
                      if (item.half_price) {
                        onOpenVariantSheet(item);
                      } else {
                        onAddToCart(item, 'full', 'Standard');
                      }
                    }}
                    className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    + Add
                  </button>
                ) : (
                  <div className="flex items-center border border-blue-600 rounded-full bg-blue-50 px-2 py-1">
                    <button
                      onClick={() => {
                        const cartLine = cart.find((c) => c.item.id === item.id);
                        if (cartLine) {
                          onUpdateQty(item.id, cartLine.variant, -1);
                        }
                      }}
                      className="w-6 h-6 rounded-full bg-white text-blue-700 font-bold flex items-center justify-center shadow-2xs hover:bg-gray-100 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-extrabold text-xs text-blue-700 px-2.5">{qtyInCart}</span>
                    <button
                      onClick={() => {
                        if (item.half_price) {
                          onOpenVariantSheet(item);
                        } else {
                          onAddToCart(item, 'full', 'Standard');
                        }
                      }}
                      className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shadow-2xs hover:bg-blue-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300 text-gray-400 text-xs font-semibold">
            No dishes found matching &quot;{searchQuery}&quot;.
          </div>
        )}
      </div>

      {/* Sticky Bottom Cart Bar */}
      {cartItemsCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-30 p-3 bg-white/90 backdrop-blur-md border-t border-gray-200">
          <button
            onClick={onViewCart}
            className="w-full py-3.5 px-5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-2xl font-bold text-sm flex items-center justify-between shadow-xl transition-all cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <ShoppingBag className="w-5 h-5" />
              <span>{cartItemsCount} items | ₹{cartSubtotal}</span>
            </div>
            <span className="text-xs font-extrabold bg-white/20 px-3 py-1 rounded-full uppercase tracking-wider">
              View Cart →
            </span>
          </button>
        </div>
      )}

    </div>
  );
};
