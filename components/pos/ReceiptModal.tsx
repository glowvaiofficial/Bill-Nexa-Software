"use client";

import React, { useState } from 'react';
import { Order } from '@/types';
import { Printer, X, ShieldCheck, CheckCircle2, Copy, Check, Utensils, Scissors } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ConfirmDeleteModal } from '@/components/ui/ConfirmDeleteModal';
import { Toast } from '@/components/ui/Toast';
import { useAppState } from '@/lib/store';
import { getDirectPrinterState, printDirectOrder } from '@/lib/directPrinter';
import { printThermal, thermalDocument } from '@/lib/thermalPrint';
import type { PrintStyle } from '@/types';
import { outletName } from '@/lib/receiptOutlet';

interface ReceiptModalProps {
  order: Order | null;
  onClose: () => void;
  onCompleteOrder?: () => void;
}

export type PrintMode = 'bill-kot' | 'bill-only' | 'kot-only';

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, onClose, onCompleteOrder }) => {
  const { printerWidth, printCopies, receiptFont, receiptFontSize, userProfile } = useAppState();

  const activeRestaurantName = outletName(userProfile);
  const activeAddress = (userProfile as any)?.address || '';
  const activePhone = userProfile?.phone || '';
  const activeFssai = (userProfile as any)?.fssai_no || '';
  const activeUpi = userProfile?.upi_id || '';
  const [copied, setCopied] = useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [printMode, setPrintMode] = useState<PrintMode>('bill-only');
  const [printFallbackMsg, setPrintFallbackMsg] = useState('');

  if (!order) return null;

  const handlePrint = async (mode?: PrintMode) => {
    const selectedMode = mode || printMode;
    setPrintMode(selectedMode);

    const directState = getDirectPrinterState();
    if (directState.connected) {
      try {
        await printDirectOrder(
          order,
          selectedMode,
          printerWidth,
          {
            name: activeRestaurantName,
            address: activeAddress || undefined,
            phone: activePhone || undefined,
            fssai: activeFssai || undefined,
            gstin: userProfile?.show_gstin_on_bill === false ? undefined : (userProfile?.gstin || undefined),
            footer: userProfile?.receipt_footer || undefined,
          },
          printCopies,
          printStyle
        );
        return;
      } catch (err: any) {
        console.warn("Direct hardware print notice, falling back to browser print:", err);
        setPrintFallbackMsg(
          `Hardware printer "${directState.name}" didn't respond — opening browser print dialog instead. ${err?.message || ''}`.trim()
        );
        // A failure partway through can mean some bill copies already printed on the hardware
        // printer — either the KOT step failing after the whole bill succeeded, or the bill's own
        // multi-copy loop failing after copy 1 of 3 already came out. Falling back to the original
        // job would reprint copies that are already sitting on the counter. directPrinter.ts puts
        // the count of copies that already printed into the error message precisely so this can
        // tell "nothing printed yet" from "N copies already printed" and only print what's left.
        const copiesMatch = /(\d+)\s+cop(?:y|ies)\s+printed before this|bill already printed\s+(\d+)\s+cop(?:y|ies)/i.exec(err?.message || '');
        const billCopiesAlreadyPrinted = copiesMatch ? Number(copiesMatch[1] ?? copiesMatch[2]) : 0;
        if (billCopiesAlreadyPrinted > 0) {
          const thermalDetails = {
            name: activeRestaurantName,
            address: activeAddress || undefined,
            phone: activePhone || undefined,
            fssai: activeFssai || undefined,
            gstin: userProfile?.show_gstin_on_bill === false ? undefined : (userProfile?.gstin || undefined),
            footer: userProfile?.receipt_footer || undefined,
          };
          if (selectedMode === 'bill-kot') {
            printThermal(thermalDocument(order, 'kot-only', printerWidth, thermalDetails, 1, printStyle));
            return;
          }
          const remaining = Math.max(0, printCopies - billCopiesAlreadyPrinted);
          if (remaining > 0) {
            printThermal(thermalDocument(order, 'bill-only', printerWidth, thermalDetails, remaining, printStyle));
          }
          return;
        }
      }
    }

    const thermalDetails = {
      name: activeRestaurantName,
      address: activeAddress || undefined,
      phone: activePhone || undefined,
      fssai: activeFssai || undefined,
      gstin: userProfile?.show_gstin_on_bill === false ? undefined : (userProfile?.gstin || undefined),
      footer: userProfile?.receipt_footer || undefined,
    };
    printThermal(thermalDocument(order, selectedMode, printerWidth, thermalDetails, printCopies, printStyle));
  };

  const handleCopyBillText = () => {
    const textBill = `
🧾 ${outletName(userProfile)}
Order #: ${order.order_number}
Type: ${order.type.toUpperCase()}
Date: ${new Date(order.created_at).toLocaleDateString('en-IN')}

--------------------------------
${order.items.map(i => `${i.item_name} x${i.qty} - ₹${(i.price * i.qty).toFixed(2)}`).join('\n')}
--------------------------------
Total Amount: ₹${order.total.toFixed(2)}
Payment Mode: ${order.payment_method.toUpperCase()}
Thank you! Visit Us Again 🙏
`.trim();

    navigator.clipboard.writeText(textBill)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => console.error("Failed to copy bill to clipboard:", err));
  };

  const formattedDate = new Date(order.created_at).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const formattedTime = new Date(order.created_at).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const subtotalBeforeTax = order.total - order.tax + order.discount;
  const calculatedTaxPercent = subtotalBeforeTax > 0 ? Math.round((order.tax / subtotalBeforeTax) * 100) : 5;
  const cleanOrderNumber = order.order_number.startsWith('#') ? order.order_number : `#${order.order_number.replace('HFC-', '')}`;
  const tokenNumber = `Token ${cleanOrderNumber}`;

  const handleConfirmComplete = () => {
    setConfirmCompleteOpen(false);
    if (onCompleteOrder) {
      onCompleteOrder();
    }
    onClose();
  };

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

  const fontLabel = receiptFont === 'compact-sans' 
    ? 'Compact Sans' 
    : receiptFont === 'mono' 
    ? 'Classic Mono' 
    : 'Clean Sans';

  const copiesToRender = Array.from({ length: Math.max(1, printCopies) }, (_, i) => i + 1);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 select-none">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full p-4 sm:p-5 shadow-2xl relative text-xs max-h-[94vh] flex flex-col font-sans">
        
        {/* Printer Config Badge & Close Header Bar */}
        <div className="mb-2.5 pb-2 border-b border-gray-100 flex items-center justify-between text-[10px] text-gray-500 font-medium pr-8 relative">
          <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-bold border border-blue-200">
              🖨️ {printerWidth === 'retsol-rtp80' ? 'RETSOL RTP-80 (80mm)' : printerWidth === 'auto-fit' ? 'Auto-Fit' : printerWidth}
            </span>
            <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md font-semibold">
              Font: {fontLabel} | Copies: {printCopies}
            </span>
          </div>

          <button
            onClick={onClose}
            className="absolute top-0 right-0 p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 font-sans cursor-pointer z-10 transition-colors"
            title="Close window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Print Mode Selector Bar (Hidden on Print) */}
        <div className="mb-3 p-1 bg-gray-100 rounded-xl flex items-center space-x-1 no-print">
          <button
            onClick={() => setPrintMode('bill-only')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
              printMode === 'bill-only' 
                ? 'bg-[#2563EB] text-white shadow-xs' 
                : 'text-gray-700 hover:bg-gray-200'
            }`}
          >
            <span>Bill Only</span>
          </button>

          <button
            onClick={() => setPrintMode('bill-kot')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
              printMode === 'bill-kot' 
                ? 'bg-indigo-600 text-white shadow-xs' 
                : 'text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Bill + KOT</span>
          </button>

          <button
            onClick={() => setPrintMode('kot-only')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
              printMode === 'kot-only'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>KOT Only</span>
          </button>
        </div>

        {/* Printable Thermal Receipt Area */}
        <div id="printable-receipt" className={`space-y-4 text-black overflow-y-auto print:overflow-visible print:max-h-none print:h-auto pr-1 print-${printerWidth} ${fontClass} ${sizeClass}`}>
          {copiesToRender.map((copyNum) => (
            <div key={copyNum} className={`${copyNum > 1 ? 'pt-4 border-t-2 border-dashed border-black page-break-before-always' : ''} space-y-3`}>
              
              {/* SECTION 1: CUSTOMER BILL */}
              {(printMode === 'bill-kot' || printMode === 'bill-only') && (
                <div className="space-y-3">
                  {printCopies > 1 && (
                    <div className="text-center text-[9px] font-black tracking-widest text-gray-500 uppercase pb-1 border-b border-dashed border-gray-300">
                      *** COPY {copyNum} OF {printCopies} ***
                    </div>
                  )}

                  {/* Header & Logo */}
                  <div className="text-center space-y-1 pb-2.5 border-b border-dashed border-black">
                    <div className="flex justify-center mb-1">
                      
                    </div>
                    <h2 className="text-base font-black tracking-tight text-black uppercase">
                      {activeRestaurantName}
                    </h2>

                    {activeAddress && (
                      <p className="text-[10px] text-black font-medium leading-tight">
                        {activeAddress}
                      </p>
                    )}
                    {activeFssai && (
                      <p className="text-[10px] font-bold text-black flex items-center justify-center space-x-1 pt-0.5">
                        <ShieldCheck className="w-3 h-3 text-emerald-600 inline shrink-0" />
                        <span>FSSAI Reg No: <strong>{activeFssai}</strong></span>
                      </p>
                    )}
                    {(order.invoice_no || userProfile?.gstin) && (
                      <p className="text-[10px] text-black font-semibold">
                        {userProfile?.gstin && userProfile.show_gstin_on_bill !== false ? <>GSTIN: <strong>{userProfile.gstin}</strong></> : null}
                        {order.invoice_no ? <>{userProfile?.gstin ? ' · ' : ''}Invoice: <strong>{order.invoice_no}</strong></> : null}
                      </p>
                    )}
                    {activePhone && (
                      <p className="text-[10px] text-black font-semibold">Ph: {activePhone}</p>
                    )}
                  </div>

                  {/* Order Details & Token */}
                  <div className="flex justify-between items-center text-[11px] py-1 border-b border-dashed border-black text-black">
                    <div>
                      <p><strong>Order #:</strong> {cleanOrderNumber}</p>
                      <p><strong>Type:</strong> <span className="uppercase font-bold">{order.type}</span> {order.table_number ? `(Table #${order.table_number})` : ''}</p>
                    </div>
                    <div className="text-right">
                      <p><strong>Date:</strong> {formattedDate}</p>
                      <p><strong>Time:</strong> {formattedTime}</p>
                    </div>
                  </div>

                  {/* Customer info */}
                  <div className="text-[11px] pb-1 border-b border-dashed border-black text-black">
                    <p><strong>Customer:</strong> {order.customer_name || 'Walk-in Guest'}</p>
                    {order.customer_phone && <p><strong>Phone:</strong> {order.customer_phone}</p>}
                  </div>

                  {/* Items Table */}
                  <div className="space-y-1.5 py-1 border-b border-dashed border-black text-black">
                    <div className="flex justify-between font-black text-[11px] border-b-2 border-black pb-1">
                      <span className="w-1/2">ITEM</span>
                      <span className="w-1/6 text-center">QTY</span>
                      <span className="w-1/3 text-right">PRICE (₹)</span>
                    </div>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] py-0.5 font-bold text-black">
                        <span className="w-1/2 truncate font-bold">
                          {item.item_name} {item.variant === 'half' ? '(Half)' : ''}
                        </span>
                        <span className="w-1/6 text-center font-black">{item.qty}</span>
                        <span className="w-1/3 text-right font-black">₹{(item.price * item.qty).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Totals Calculation */}
                  <div className="space-y-1 text-[11px] pt-1 text-black">
                    <div className="flex justify-between font-bold">
                      <span>Subtotal</span>
                      <span>₹{(order.total - order.tax + order.discount).toFixed(2)}</span>
                    </div>
                    {order.tax > 0 && (
                      <>
                        <div className="flex justify-between font-bold">
                          <span>CGST ({(calculatedTaxPercent / 2).toFixed(1)}%)</span>
                          <span>₹{(order.cgst ?? order.tax / 2).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>SGST ({(calculatedTaxPercent / 2).toFixed(1)}%)</span>
                          <span>₹{(order.sgst ?? order.tax / 2).toFixed(2)}</span>
                        </div>
                      </>
                    )}
                    {order.discount > 0 && (
                      <div className="flex justify-between text-red-600 font-bold">
                        <span>Special Discount</span>
                        <span>-₹{order.discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-black text-sm pt-2 border-t-2 border-black text-black">
                      <span>GRAND TOTAL</span>
                      <span>₹{order.total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] pt-1 font-bold">
                      <span>Payment Method:</span>
                      <span className="uppercase font-black text-black">{order.payment_method}</span>
                    </div>
                  </div>

                  {/* Owner Payment QR Code (Native Sharp Vector SVG for 203 DPI Thermal Printers) */}
                  {activeUpi && (
                    <div className="text-center pt-2 pb-1 border-t border-dashed border-black">
                      <p className="text-[10px] font-black text-black uppercase mb-1">Scan to Pay via UPI / QR</p>
                      <div className="flex justify-center items-center bg-white p-1.5 border border-black rounded-xs inline-block mx-auto my-0.5">
                        <QRCodeSVG
                          value={`upi://pay?pa=${encodeURIComponent(activeUpi)}&pn=${encodeURIComponent(activeRestaurantName)}&am=${order.total.toFixed(2)}&cu=INR`}
                          size={145}
                          level="M"
                          fgColor="#000000"
                          bgColor="#FFFFFF"
                          includeMargin={false}
                        />
                      </div>
                      <p className="text-[10px] font-black text-black pt-0.5">UPI ID: <strong>{activeUpi}</strong></p>
                      <p className="text-[9px] font-bold text-black">Accepts PhonePe, GPay, Paytm, BHIM</p>
                    </div>
                  )}

                  {/* Footer Note */}
                  <div className="text-center text-[10px] text-black pt-2 border-t border-dashed border-black pb-1">
                    <p className="font-black text-black">{userProfile?.receipt_footer || <>Thank you for visiting {userProfile?.restaurant_name || 'us'}!</>}</p>
                    <p className="font-bold">Please Visit Us Again 🙏</p>
                  </div>

                  {/* Powered by HFC Subtle Watermark Footer */}
                  <div className="text-center pt-1.5 border-t border-dotted border-gray-400">
                    <p className="text-[9px] font-bold text-gray-700 uppercase tracking-widest">
                      — POWERED BY VYAPAR DEEPAM —
                    </p>
                  </div>
                </div>
              )}

              {/* HARDWARE AUTO-CUT PAGE BREAK FOR THERMAL PRINTER (RETSOL RTP-80 & 80mm) */}
              {printMode === 'bill-kot' && (
                <>
                  <div className="thermal-page-break page-break-always" />
                  <div className="no-print pt-2 pb-1 my-1 border-t-2 border-dashed border-black text-center text-black font-black text-[10px] uppercase bg-gray-50">
                    ✂ - - - AUTO-CUT: KITCHEN ORDER TICKET (KOT) BELOW - - - ✂
                  </div>
                </>
              )}

              {/* SECTION 2: KITCHEN ORDER TICKET (KOT) */}
              {(printMode === 'bill-kot' || printMode === 'kot-only') && (
                <div className="space-y-3 pt-2 text-black">
                  
                  {/* KOT Header */}
                  <div className="text-center space-y-1 pb-2 border-b-2 border-black">
                    <div className="inline-flex items-center space-x-1 text-[10px] font-bold bg-black text-white px-2 py-0.5 rounded-full uppercase">
                      <Utensils className="w-3.5 h-3.5 inline shrink-0" />
                      <span>Kitchen Order Ticket (KOT)</span>
                    </div>
                    <h3 className="text-sm font-black tracking-tight pt-1 text-black uppercase">
                      {activeRestaurantName}
                    </h3>
                  </div>


                  {/* Token & Order Details */}
                  <div className="flex justify-between items-center py-1.5 border-b border-dashed border-black text-black">
                    <div>
                      <p className="text-xs font-black text-black">Order {cleanOrderNumber}</p>
                      <p className="text-[10px] font-bold text-black">Type: <span className="uppercase">{order.type}</span> {order.table_number ? `(Table #${order.table_number})` : ''}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black bg-gray-100 text-black border border-black px-2 py-0.5 rounded-md inline-block">
                        {tokenNumber}
                      </span>
                    </div>
                  </div>

                  {/* Time & Customer */}
                  <div className="text-[10px] py-1 border-b border-dashed border-black space-y-0.5 text-black">
                    <p><strong>Date & Time:</strong> {formattedDate} {formattedTime}</p>
                    <p><strong>Customer:</strong> {order.customer_name || 'Walk-in Guest'}</p>
                  </div>

                  {/* KOT Items List (Quantities Only) */}
                  <div className="space-y-1 py-1 border-b-2 border-black text-black">
                    <div className="flex justify-between font-black text-[11px] border-b border-black pb-0.5">
                      <span className="w-4/5">ITEM NAME</span>
                      <span className="w-1/5 text-right">QTY</span>
                    </div>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] py-0.5 text-black font-bold">
                        <span className="w-4/5 truncate font-black">
                          • {item.item_name} {item.variant === 'half' ? '(Half / 1 Person)' : ''}
                        </span>
                        <span className="w-1/5 text-right font-black text-xs text-black">
                          x{item.qty}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Special Requests */}
                  {order.special_request && (
                    <div className="py-1 border-b border-dashed border-black text-black">
                      <p className="text-[10px] font-black text-red-600 uppercase">Special Instructions:</p>
                      <p className="text-[11px] font-bold bg-red-50 p-1.5 rounded-md border border-red-200 mt-0.5 text-red-800">
                        &quot;{order.special_request}&quot;
                      </p>
                    </div>
                  )}

                  {/* KOT Footer */}
                  <div className="text-center text-[9px] text-black pt-1 pb-1">
                    <p className="font-black text-black uppercase">*** SEND DIRECTLY TO KITCHEN ***</p>
                  </div>

                  {/* Powered by HFC Subtle Watermark Footer */}
                  <div className="text-center pt-1.5 border-t border-dotted border-gray-400">
                    <p className="text-[9px] font-bold text-gray-700 uppercase tracking-widest">
                      — POWERED BY VYAPAR DEEPAM —
                    </p>
                  </div>
                </div>
              )}

            </div>
          ))}
        </div>

        {/* Action Buttons Grid (Hidden on Print) */}
        <div className="mt-3 flex flex-col space-y-2 font-sans pt-2.5 border-t border-[#E5E7EB] shrink-0 no-print">
          {/* Row 1: Print — always prints whatever mode is selected above, so what you see is what prints */}
          <button
            onClick={() => handlePrint()}
            className={`h-11 w-full text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs ${
              printMode === 'kot-only' ? 'bg-purple-600 hover:bg-purple-700' : printMode === 'bill-kot' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-[#2563EB] hover:bg-blue-700'
            }`}
          >
            {printMode === 'bill-kot' ? <Scissors className="w-4 h-4" /> : printMode === 'kot-only' ? <Utensils className="w-4 h-4" /> : <Printer className="w-4 h-4" />}
            <span>{printMode === 'bill-kot' ? 'Print Bill + KOT' : printMode === 'kot-only' ? 'Print KOT' : 'Print Bill'}</span>
          </button>

          {/* Row 2: Secondary Options */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleCopyBillText}
              className={`h-9 border rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
                copied 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700' 
                  : 'bg-white border-[#D1D5DB] text-gray-700 hover:bg-gray-50'
              }`}
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy Bill Text'}</span>
            </button>

            <button
              onClick={onClose}
              className="h-9 bg-gray-100 border border-[#D1D5DB] rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-200 transition-colors cursor-pointer"
            >
              Close Window
            </button>
          </div>

          {/* Row 3: Complete Order Button */}
          {onCompleteOrder && (
            <button
              onClick={() => setConfirmCompleteOpen(true)}
              className="w-full h-10 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-xs mt-1"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete Order & Clear Cart (Next Guest)</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={confirmCompleteOpen}
        onClose={() => setConfirmCompleteOpen(false)}
        onConfirm={handleConfirmComplete}
        title="Complete Order & Reset Cart?"
        message={`Confirm payment of ₹${order.total.toFixed(2)} received for Order ${cleanOrderNumber}? This will mark the order as completed and clear the cart for the next customer.`}
      />

      {printFallbackMsg && (
        <Toast message={printFallbackMsg} type="error" onClose={() => setPrintFallbackMsg('')} />
      )}
    </div>
  );
};
