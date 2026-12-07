"use client";

import { outletName } from '@/lib/receiptOutlet';

import React, { useState } from 'react';
import { Order } from '@/types';
import { Printer, X, Utensils } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { getDirectPrinterState, sendBytesDirect } from '@/lib/directPrinter';
import { generateKOTESCPOS } from '@/lib/escpos';
import { printThermal, thermalDocument } from '@/lib/thermalPrint';
import type { PrintStyle } from '@/types';
import { Toast } from '@/components/ui/Toast';

interface KOTModalProps {
  order: Partial<Order> | null;
  items: { name: string; variantLabel?: string; qty: number }[];
  isOpen: boolean;
  onClose: () => void;
}

export const KOTModal: React.FC<KOTModalProps> = ({ order, items, isOpen, onClose }) => {
  const { printerWidth, receiptFont, receiptFontSize, userProfile } = useAppState();
  const [printFallbackMsg, setPrintFallbackMsg] = useState('');

  if (!isOpen || items.length === 0) return null;

  const handlePrint = async () => {
    const directState = getDirectPrinterState();
    if (directState.connected && order) {
      try {
        const fullOrder = {
          id: order.id || `ord-${Date.now()}`,
          order_number: order.order_number || 'KOT',
          type: order.type || 'dine-in',
          items: items.map((i, idx) => ({
            id: `kot-item-${idx}`,
            menu_item_id: `m-${idx}`,
            item_name: `${i.name} ${i.variantLabel ? `(${i.variantLabel})` : ''}`,
            qty: i.qty,
            price: 0,
            variant: 'full' as const,
          })),
          subtotal: 0,
          discount: 0,
          tax: 0,
          total: 0,
          payment_method: 'cash' as const,
          status: 'pending' as const,
          created_at: order.created_at || new Date().toISOString(),
          special_request: order.special_request,
        };
        const kotBytes = generateKOTESCPOS(fullOrder as any, printerWidth, outletName(userProfile), printStyle);
        await sendBytesDirect(kotBytes);
        return;
      } catch (err: any) {
        console.warn("Direct KOT print notice, falling back to browser print:", err);
        setPrintFallbackMsg(
          `Hardware printer "${directState.name}" didn't respond — opening browser print dialog instead. ${err?.message || ''}`.trim()
        );
      }
    }
    const kotOrder = {
      id: order?.id || 'kot',
      order_number: order?.order_number || 'KOT',
      type: order?.type || 'dine-in',
      table_number: order?.table_number ?? null,
      items: items.map((i, idx) => ({
        id: `kot-item-${idx}`,
        menu_item_id: `m-${idx}`,
        item_name: `${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''}`,
        qty: i.qty,
        price: 0,
        variant: 'full' as const,
      })),
      subtotal: 0,
      discount: 0,
      tax: 0,
      total: 0,
      payment_method: 'cash' as const,
      status: 'pending' as const,
      created_at: order?.created_at || new Date().toISOString(),
      special_request: order?.special_request,
    } as any;
    printThermal(thermalDocument(kotOrder, 'kot-only', printerWidth, { name: outletName(userProfile) }, 1, printStyle));
  };

  const rawOrderNum = order?.order_number || '#PENDING';
  const orderNumber = rawOrderNum.replace('HFC-', '');
  const tokenNumber = `Token ${orderNumber}`;
  const orderType = (order?.type || 'dine-in').toUpperCase();

  const printStyle: PrintStyle = { font: receiptFont, size: receiptFontSize };
  const fontClass = receiptFont === 'compact-sans' 
    ? 'font-compact-sans' 
    : receiptFont === 'mono' 
    ? 'font-receipt-mono' 
    : 'font-clean-sans';

  const sizeClass = receiptFontSize === 'large' 
    ? 'receipt-size-large' 
    : receiptFontSize === 'compact' 
    ? 'receipt-size-compact' 
    : 'receipt-size-normal';

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-sm w-full p-6 shadow-2xl relative text-xs font-sans">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 font-sans cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Printable KOT Area */}
        <div id="printable-kot" className={`space-y-4 text-black print-${printerWidth} ${fontClass} ${sizeClass}`}>
          
          {/* KOT Header */}
          <div className="text-center space-y-1 pb-3 border-b-2 border-black">
            <div className="inline-flex items-center space-x-1 font-sans text-xs font-bold bg-black text-white px-2.5 py-0.5 rounded-full uppercase">
              <Utensils className="w-3.5 h-3.5" />
              <span>Kitchen Order Ticket (KOT)</span>
            </div>
            <h2 className="text-base font-black tracking-tight pt-1 text-black uppercase">
              {outletName(userProfile) || 'Set your restaurant name'}
            </h2>

          </div>

          {/* Token & Order Details */}
          <div className="flex justify-between items-center py-2 border-b border-dashed border-black font-sans">
            <div>
              <p className="text-sm font-black text-black">Order #{orderNumber}</p>
              <p className="text-xs font-bold text-black">Type: {orderType} {order?.table_number ? `(Table #${order.table_number})` : ''}</p>
            </div>
            <div className="text-right">
              <span className="text-xs font-black bg-gray-100 text-black border border-black px-2.5 py-1 rounded-md inline-block">
                {tokenNumber}
              </span>
            </div>
          </div>

          {/* Time & Customer */}
          <div className="text-[11px] py-1 border-b border-dashed border-black font-sans space-y-0.5 text-black">
            <p><strong>Date & Time:</strong> {new Date().toLocaleDateString()} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            {order?.customer_name && <p><strong>Customer:</strong> {order.customer_name}</p>}
          </div>

          {/* KOT Items List (NO PRICES) */}
          <div className="space-y-2 py-2 border-b-2 border-black text-black">
            <div className="flex justify-between font-black text-xs border-b border-black pb-1">
              <span className="w-4/5">ITEM NAME</span>
              <span className="w-1/5 text-right">QTY</span>
            </div>

            {items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs py-0.5">
                <span className="w-4/5 font-black truncate">
                  • {item.name} {item.variantLabel ? `(${item.variantLabel})` : ''}
                </span>
                <span className="w-1/5 text-right font-black text-sm text-black">
                  x{item.qty}
                </span>
              </div>
            ))}
          </div>

          {/* Special Requests */}
          {order?.special_request && (
            <div className="py-2 border-b border-dashed border-black font-sans">
              <p className="text-[11px] font-black text-red-600 uppercase">Special Instructions:</p>
              <p className="text-xs font-bold bg-red-50 p-2 rounded-md border border-red-200 mt-1 text-red-800">
                &quot;{order.special_request}&quot;
              </p>
            </div>
          )}

          {/* KOT Footer */}
          <div className="text-center text-[10px] text-black pt-2 pb-1 font-sans">
            <p className="font-black text-black">*** Send Directly To Kitchen ***</p>
          </div>

          {/* Powered by HFC Subtle Watermark Footer */}
          <div className="text-center pt-1.5 border-t border-dotted border-gray-400 font-sans">
            <p className="text-[9px] font-bold text-gray-700 uppercase tracking-widest">
                      — POWERED BY VYAPAR DEEPAM —
            </p>
          </div>
        </div>

        {/* Action Buttons (Hidden on Print) */}
        <div className="mt-6 flex items-center space-x-3 font-sans">
          <button
            onClick={handlePrint}
            className="flex-1 h-10 bg-purple-600 text-white rounded-xl text-xs font-semibold hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Print KOT Ticket</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 h-10 bg-white border border-[#E5E7EB] rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {printFallbackMsg && (
        <Toast message={printFallbackMsg} type="error" onClose={() => setPrintFallbackMsg('')} />
      )}
    </div>
  );
};
