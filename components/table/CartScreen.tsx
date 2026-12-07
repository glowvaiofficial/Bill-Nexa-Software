"use client";

import React, { useState } from 'react';
import { MenuItem } from '@/types';
import { ArrowLeft, Plus, Minus, Utensils, Receipt, ShoppingBag } from 'lucide-react';

export interface TableCartLine {
  item: MenuItem;
  qty: number;
  variant: 'full' | 'half';
  variantLabel?: string;
  notes?: string;
}

interface CartScreenProps {
  tableNumber: string;
  cart: TableCartLine[];
  previousRounds?: any[];
  onUpdateQty: (itemId: string, variant: 'full' | 'half', delta: number) => void;
  onRemoveItem: (itemId: string, variant: 'full' | 'half') => void;
  onBackToMenu: () => void;
  onPlaceOrder: (notes: string) => void;
  onRequestBill: () => void;
  isPlacingOrder?: boolean;
}

export const CartScreen: React.FC<CartScreenProps> = ({
  tableNumber,
  cart,
  previousRounds = [],
  onUpdateQty,
  onRemoveItem,
  onBackToMenu,
  onPlaceOrder,
  onRequestBill,
  isPlacingOrder = false,
}) => {
  const [kitchenNotes, setKitchenNotes] = useState('');

  const cartSubtotal = cart.reduce((sum, line) => {
    const price = line.variant === 'half' && line.item.half_price ? line.item.half_price : line.item.price;
    return sum + price * line.qty;
  }, 0);

  const previousRoundsTotal = previousRounds.reduce((sum, r) => sum + (r.round_total || 0), 0);
  const grandTotal = cartSubtotal + previousRoundsTotal;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans max-w-md mx-auto select-none">
      
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-20 flex items-center justify-between shadow-xs">
        <button
          onClick={onBackToMenu}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors cursor-pointer flex items-center space-x-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-xs font-bold">Back</span>
        </button>

        <h1 className="font-extrabold text-base text-gray-900 flex items-center space-x-1.5">
          <ShoppingBag className="w-4 h-4 text-blue-600" />
          <span>Your Cart</span>
        </h1>

        <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full border border-blue-200">
          Table #{tableNumber}
        </span>
      </div>

      {/* Body */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        
        {/* SECTION 1: Current Round Cart Items */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3 shadow-2xs">
          <h2 className="font-bold text-sm text-gray-900 border-b border-gray-100 pb-2 flex items-center justify-between">
            <span>New Items To Order</span>
            <span className="text-xs font-semibold text-blue-600">{cart.length} items</span>
          </h2>

          {cart.length === 0 ? (
            <div className="text-center py-6 space-y-2">
              <p className="text-xs text-gray-500 font-medium">No new items in your cart.</p>
              <button
                onClick={onBackToMenu}
                className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
              >
                + Browse Menu & Add Items
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((line, idx) => {
                const unitPrice = line.variant === 'half' && line.item.half_price ? line.item.half_price : line.item.price;
                const lineTotal = unitPrice * line.qty;

                return (
                  <div
                    key={`${line.item.id}-${line.variant}-${idx}`}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 text-xs"
                  >
                    <div className="pr-2 flex-1">
                      <p className="font-bold text-gray-900">{line.item.name}</p>
                      <p className="text-[10px] text-gray-500 font-medium">
                        ({line.variantLabel || (line.variant === 'half' ? '1 Person' : '2 Persons')}) • ₹{unitPrice}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="flex items-center border border-gray-200 rounded-xl bg-gray-50 px-1 py-0.5">
                        <button
                          onClick={() => onUpdateQty(line.item.id, line.variant, -1)}
                          className="p-1 rounded-md text-gray-600 hover:bg-gray-200 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold w-5 text-center text-xs">{line.qty}</span>
                        <button
                          onClick={() => onUpdateQty(line.item.id, line.variant, 1)}
                          className="p-1 rounded-md text-gray-600 hover:bg-gray-200 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-bold text-gray-900 min-w-[50px] text-right">
                        ₹{lineTotal}
                      </span>
                    </div>
                  </div>
                );
              })}

              <button
                onClick={onBackToMenu}
                className="text-xs text-blue-600 font-bold hover:underline block pt-1 cursor-pointer"
              >
                + Add More Items
              </button>
            </div>
          )}
        </div>

        {/* SECTION 2: Previous Order Rounds */}
        {previousRounds.length > 0 && (
          <div className="bg-gray-100 border border-gray-200 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Previous Placed Rounds ({previousRounds.length})
            </h3>

            <div className="space-y-2">
              {previousRounds.map((rnd, rIdx) => (
                <div key={rIdx} className="bg-white rounded-xl p-3 text-xs border border-gray-200 space-y-1">
                  <div className="flex justify-between font-bold text-gray-800">
                    <span>Round #{rnd.round || rIdx + 1}</span>
                    <span className="text-blue-600">₹{rnd.round_total}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 space-y-0.5 pt-1 border-t border-gray-100">
                    {(rnd.items || []).map((it: any, iIdx: number) => (
                      <div key={iIdx} className="flex justify-between">
                        <span>• {it.item_name} x{it.qty}</span>
                        <span>₹{it.subtotal || it.price * it.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 3: Special Request Notes */}
        {cart.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2">
            <label className="text-xs font-bold text-gray-800 block">
              Special Kitchen Request (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Less spicy, extra raita, bring extra spoons..."
              value={kitchenNotes}
              onChange={(e) => setKitchenNotes(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-blue-600 text-gray-900"
            />
          </div>
        )}

        {/* SECTION 4: Bill Summary */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 text-xs">
          {cart.length > 0 && (
            <div className="flex justify-between text-gray-600 font-medium">
              <span>Current Cart Subtotal</span>
              <span className="font-bold text-gray-900">₹{cartSubtotal}</span>
            </div>
          )}

          {previousRounds.length > 0 && (
            <div className="flex justify-between text-gray-600 font-medium">
              <span>Already Ordered Rounds Total</span>
              <span className="font-bold text-gray-900">₹{previousRoundsTotal}</span>
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t border-gray-200 text-base font-black text-gray-900">
            <span>RUNNING GRAND TOTAL</span>
            <span className="text-blue-600 text-lg">₹{grandTotal}</span>
          </div>
        </div>

      </div>

      {/* Bottom Sticky Action Buttons */}
      <div className="bg-white border-t border-gray-200 p-4 space-y-2.5 sticky bottom-0 shadow-lg">
        {cart.length > 0 && (
          <button
            disabled={isPlacingOrder}
            onClick={() => onPlaceOrder(kitchenNotes)}
            className="w-full py-3.5 bg-[#2563EB] text-white rounded-xl text-sm font-extrabold hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 shadow-md cursor-pointer disabled:opacity-50"
          >
            {isPlacingOrder ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <>
                <Utensils className="w-4 h-4" />
                <span>Place This Order (Send To Kitchen)</span>
              </>
            )}
          </button>
        )}

        <button
          onClick={onRequestBill}
          className="w-full py-3 bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Receipt className="w-4 h-4" />
          <span>Request Final Bill & Pay</span>
        </button>
      </div>

    </div>
  );
};
