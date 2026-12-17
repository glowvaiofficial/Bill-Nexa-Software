"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { roleCan } from '@/lib/staffPermissions';
import { evaluateCoupon } from '@/lib/coupons';
import { computeBill, percentOf, serviceCharge, subtotalOf } from '@/lib/bill';
import type { Coupon } from '@/types';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingCart, 
  MessageSquare, 
  Printer, 
  ArrowLeft, 
  Search, 
  Wrench
} from 'lucide-react';
import { PaymentMethod, MenuItem, Order } from '@/types';
import { TemporaryItemModal } from './TemporaryItemModal';
import { RESTAURANT } from '@/lib/constants';
import { receiptOutlet } from '@/lib/receiptOutlet';
import { buildWhatsAppBill } from '@/lib/whatsappBill';
import { receiptFromOrder } from '@/lib/receiptDoc';
import { db, doc, setDoc } from '@/lib/firebase';

interface CartItemLine {
  item: MenuItem;
  qty: number;
  variant: 'full' | 'half';
  variantLabel?: string;
  isTemporary?: boolean;
}

interface CartOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenKOT: () => void;
  onPlaceOrder: (
    paymentMethod: PaymentMethod,
    additionalDetails: {
      discount: number;
      extraCharges: number;
      tips: number;
      specialRequest: string;
      printCount: number;
      isCredit: boolean;
      paymentDetails: string;
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      customerAddress: string;
      payments?: { method: PaymentMethod; amount: number }[];
      couponId?: string;
      couponCode?: string;
      pointsRedeemed?: number;
    }
  ) => Promise<Order | undefined> | void;
  showToast: (msg: string) => void;
}

export const CartOverlay: React.FC<CartOverlayProps> = ({
  isOpen,
  onClose,
  onOpenKOT,
  onPlaceOrder,
  showToast,
}) => {
  const {
    cart,
    cartOrderType,
    cartTableId,
    cartCustomerName,
    cartCustomerPhone,
    updateCartQty,
    removeFromCart,
    clearCart,
    addToCart,
    customers,
    tables,
    userProfile,
    coupons,
    loyalty,
    activeStaff,
  } = useAppState();
  // Roles without the discount permission cannot add a discount here.
  const canDiscount = !activeStaff || roleCan(userProfile?.role_permissions, activeStaff.role, 'apply_discounts');

  // Temporary Items State
  const [tempItemModalOpen, setTempItemModalOpen] = useState(false);

  // Discount State
  const [showDiscountInline, setShowDiscountInline] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [pointsToUse, setPointsToUse] = useState(0);
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);

  // Extra Charges State
  const [showExtraChargesInline, setShowExtraChargesInline] = useState(false);
  const [extraLabel, setExtraLabel] = useState('Packaging');
  const [extraAmount, setExtraAmount] = useState<number>(0);

  // Tips State
  const [showTipsInline, setShowTipsInline] = useState(false);
  const [tipAmount, setTipAmount] = useState<number>(0);

  // Payment Mode State
  const [isCreditCustomer, setIsCreditCustomer] = useState(false);
  const [isSplitPayment, setIsSplitPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentDetails, setPaymentDetails] = useState('');
  const [split1Mode, setSplit1Mode] = useState<PaymentMethod>('cash');
  const [split1Amount, setSplit1Amount] = useState<number>(0);
  const [split2Mode, setSplit2Mode] = useState<PaymentMethod>('upi');
  const [split2Amount, setSplit2Amount] = useState<number>(0);

  // Customer Details State
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerName, setCustomerName] = useState(cartCustomerName);
  const [customerPhone, setCustomerPhone] = useState(cartCustomerPhone);
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Special Request State
  const [specialRequest, setSpecialRequest] = useState('');

  // Print Count State
  const [printCount, setPrintCount] = useState(1);
  // Set while the WhatsApp bill is being saved and sent. Declared with the other state, above the early return.
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  // The overlay stays mounted between orders, so its own settings must be cleared once an order is done (the cart is
  // emptied after a save). Without this the next guest inherited the last bill's coupon, tip, extra charge, split
  // amounts and the Credit toggle, which could turn a cash sale into a credit sale.
  const hadCart = React.useRef(false);
  React.useEffect(() => {
    if (cart.length > 0) { hadCart.current = true; return; }
    if (!hadCart.current) return;
    hadCart.current = false;
    setShowDiscountInline(false); setCouponInput(''); setAppliedCoupon(null); setCouponMsg(''); setPointsToUse(0);
    setDiscountType('fixed'); setDiscountValue(0);
    setShowExtraChargesInline(false); setExtraLabel('Packaging'); setExtraAmount(0);
    setShowTipsInline(false); setTipAmount(0);
    setIsCreditCustomer(false); setIsSplitPayment(false); setPaymentMethod('cash'); setPaymentDetails('');
    setSplit1Mode('cash'); setSplit1Amount(0); setSplit2Mode('upi'); setSplit2Amount(0);
    setCustomerSearch(''); setCustomerName(''); setCustomerPhone(''); setCustomerEmail(''); setCustomerAddress('');
    setShowCustomerDropdown(false); setSpecialRequest(''); setPrintCount(1);
  }, [cart.length]);

  // A customer chosen on the POS screen after this panel was first created still reaches the bill.
  React.useEffect(() => { if (cartCustomerName) setCustomerName(cartCustomerName); }, [cartCustomerName]);
  React.useEffect(() => { if (cartCustomerPhone) setCustomerPhone(cartCustomerPhone); }, [cartCustomerPhone]);

  if (!isOpen) return null;

  // Calculate Subtotal
  const subtotal = subtotalOf(cart.map((c) => ({
    price: c.variant === 'half' && c.item.half_price != null ? c.item.half_price : c.item.price,
    qty: c.qty,
  })));

  // Calculate Discount Amount
  const manualDiscount = discountType === 'percentage'
    ? percentOf(subtotal, discountValue)
    : Math.max(0, discountValue || 0);
  const couponResult = appliedCoupon ? evaluateCoupon(appliedCoupon, subtotal) : null;
  const couponOk = !!(couponResult && couponResult.ok);
  const rawDiscount = couponResult ? (couponOk ? couponResult.discount : 0) : manualDiscount;
  // Cashiers are held to the owner's discount limit. Owners and managers are not.
  const canOverrideDiscount = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';
  const discountCapPct = canOverrideDiscount ? null : (userProfile?.max_discount_pct ?? null);
  // The cap was only ever enforced on the manual discount input — a coupon code applied the same
  // way still bypassed it entirely, so it's applied here to whichever discount is actually in
  // effect, not just the manual-entry UI path.
  const baseDiscount = discountCapPct !== null ? Math.min(rawDiscount, Math.floor((subtotal * discountCapPct) / 100)) : rawDiscount;
  const member = loyalty.find((m) => m.phone === (customerPhone || cartCustomerPhone || '').replace(/\D/g, '').slice(-10));
  const pointValue = userProfile?.loyalty_value_per_point ?? 1;
  const maxPoints = member ? Math.min(member.points, Math.floor((subtotal - baseDiscount) / pointValue)) : 0;
  const pointsApplied = Math.max(0, Math.min(pointsToUse, maxPoints));
  const pointsDiscount = pointsApplied * pointValue;
  const discountAmount = baseDiscount + pointsDiscount;
  const serviceAmount = serviceCharge(subtotal, userProfile?.service_charge_pct ?? 0);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setAppliedCoupon(null);
      setCouponMsg(code ? 'No coupon with that code.' : 'Enter a coupon code.');
      return;
    }
    setAppliedCoupon(found);
    setCouponMsg(evaluateCoupon(found, subtotal).message);
    setDiscountValue(0);
  };

  // The grand total comes from the same function the saved order and the server use (lib/bill.ts): GST is charged on
  // the price after discount, the discount cannot exceed the subtotal, and extra charges and tips cannot be negative.
  const extraCharged = Math.max(0, extraAmount || 0);
  const tipCharged = Math.max(0, tipAmount || 0);
  const bill = computeBill({
    subtotal,
    discount: discountAmount,
    taxPercent: userProfile?.gst_default_rate ?? 0,
    extraCharges: extraCharged + serviceAmount,
    tips: tipCharged,
  });
  const gstAmount = bill.tax;
  const cgstAmount = bill.cgst;
  const sgstAmount = bill.sgst;
  const grandTotal = bill.total;

  // Add Temporary Item
  const handleAddTempItem = (name: string, price: number) => {
    const tempMenuItem: MenuItem = {
      id: `temp-${Date.now()}`,
      name,
      price,
      half_price: null,
      is_available: true,
      stock: 99,
      category_id: 'temp',
    };
    addToCart(tempMenuItem, 'full', 'Custom');
    showToast(`Temporary item "${name}" added to cart!`);
  };

  // Select matching customer from DB search
  const filteredCustomers = customers.filter((c) =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.phone.includes(customerSearch)
  );

  const handleSelectCustomer = (c: typeof customers[0]) => {
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    setCustomerSearch(c.name);
    setShowCustomerDropdown(false);
  };

  // Checks the cart and builds the request that saves the order. Shows a message and returns null when it cannot.
  const buildOrderRequest = () => {
    if (cart.length === 0) return null;

    if (isCreditCustomer && !customerPhone) {
      showToast('Customer Phone Number is required for Credit / Due Orders!');
      return null;
    }

    // Rounded to paise before comparing — grandTotal is built from several Math.round(...)/100
    // divisions chained together, which can land a few cents off in binary floating point (e.g.
    // 149.99999999999997), wrongly blocking a cashier who entered the exact amounts shown on screen.
    if (isSplitPayment && !isCreditCustomer && Math.round((split1Amount + split2Amount) * 100) !== Math.round(grandTotal * 100)) {
      showToast(`Split payment amounts (₹${split1Amount + split2Amount}) must equal Grand Total (₹${grandTotal})!`);
      return null;
    }

    const method = isCreditCustomer ? 'due' : paymentMethod;
    const details = {
      discount: bill.discount,
      extraCharges: extraCharged + serviceAmount,
      tips: tipCharged,
      specialRequest,
      printCount,
      isCredit: isCreditCustomer,
      paymentDetails: isSplitPayment && !isCreditCustomer ? `Split: ${split1Mode.toUpperCase()} ₹${split1Amount} / ${split2Mode.toUpperCase()} ₹${split2Amount}` : paymentDetails,
      customerName: customerName || 'Walk-in Guest',
      customerPhone: customerPhone || 'N/A',
      customerEmail,
      customerAddress,
      payments: isSplitPayment && !isCreditCustomer ? [{ method: split1Mode, amount: split1Amount }, { method: split2Mode, amount: split2Amount }] : undefined,
      couponId: couponOk && appliedCoupon ? appliedCoupon.id : undefined,
      pointsRedeemed: pointsApplied > 0 ? pointsApplied : undefined,
      couponCode: couponOk && appliedCoupon ? appliedCoupon.code : undefined,
    };
    return { method, details };
  };

  // Place Final Order Action
  const [placing, setPlacing] = useState(false);
  const handleFinalOrderSubmit = async () => {
    if (placing) return;
    const request = buildOrderRequest();
    if (!request) return;
    setPlacing(true);
    try {
      await onPlaceOrder(request.method, request.details);
    } finally {
      setPlacing(false);
    }
  };

  // Saves the order, then sends its bill on WhatsApp. The bill is built from the saved order, so
  // its number, items and totals match the POS bill and Order History.
  const handleSendWhatsApp = async () => {
    if (sendingWhatsApp) return;
    const request = buildOrderRequest();
    if (!request) return;

    // Open the window while the click still counts as a user action; browsers block pop-ups opened after a wait.
    const win = window.open('', '_blank');
    setSendingWhatsApp(true);
    try {
      const saved = await onPlaceOrder(request.method, request.details);
      if (!saved) {
        win?.close();
        showToast('The order could not be saved, so the bill was not sent.');
        return;
      }
      // The bill link only works once its receipt exists, so write it first and stop if that fails.
      const outlet = receiptOutlet(userProfile);
      // The bill's own random receipt id (made when the bill was saved), never the guessable order number.
      const receiptId = saved.receipt_id;
      if (!receiptId) {
        win?.close();
        showToast('The order was saved, but it has no digital bill link. Open it from Order History.');
        return;
      }
      try {
        await setDoc(doc(db, 'receipts', receiptId), receiptFromOrder(saved, outlet, userProfile?.uid ?? null));
      } catch (err) {
        console.error('Receipt write failed:', err);
        win?.close();
        showToast('The order was saved, but its digital bill could not be created. Check your connection and try again.');
        return;
      }
      const billUrl = `${RESTAURANT.receiptBaseUrl}/receipt?id=${receiptId}`;
      const text = buildWhatsAppBill(saved, outlet, billUrl);
      const targetPhone = (customerPhone || cartCustomerPhone).replace(/\D/g, '');
      const url = targetPhone
        ? `https://wa.me/91${targetPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      if (win) win.location.href = url;
      else window.open(url, '_blank');
      showToast('Order saved and WhatsApp bill opened.');
    } catch (err) {
      console.error(err);
      win?.close();
      showToast('Could not send the bill. Please try again.');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
      {/* Drawer Overlay Panel */}
      <div className="w-full md:w-[500px] lg:w-[540px] bg-white h-full flex flex-col justify-between shadow-2xl overflow-hidden font-sans border-l border-gray-200 animate-in slide-in-from-right duration-200">
        
        {/* HEADER */}
        <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center space-x-2.5">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-nx-ink flex items-center space-x-1.5">
                <ShoppingCart className="w-5 h-5 text-nx-blue" />
                <span>Order Cart</span>
              </h2>
              <p className="text-xs text-gray-500">Review cart, discount, payment mode & customer bill</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => showToast('Order settings configured!')}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors cursor-pointer"
              title="Order Settings"
            >
              <Wrench className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY SECTIONS */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          
          {/* SECTION 1 — CART ITEMS CARD */}
          <div className="bg-nx-blue-tint border border-indigo-100 rounded-2xl p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-indigo-200/60 pb-2.5">
              <h3 className="font-bold text-sm text-nx-ink-2 flex items-center space-x-1.5">
                <ShoppingCart className="w-4 h-4 text-nx-blue" />
                <span>Cart Items ({cart.reduce((sum, i) => sum + i.qty, 0)})</span>
              </h3>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center space-x-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {/* Items Table Header */}
            {cart.length > 0 && (
              <div className="grid grid-cols-12 text-[11px] font-bold text-nx-blue uppercase border-b border-indigo-200/60 pb-1.5">
                <span className="col-span-5">Item</span>
                <span className="col-span-2 text-center">Price</span>
                <span className="col-span-3 text-center">Qty</span>
                <span className="col-span-2 text-right">Total</span>
              </div>
            )}

            {/* Cart Items List */}
            <div className="space-y-2.5">
              {cart.map((line, idx) => {
                const unitPrice = line.variant === 'half' && line.item.half_price ? line.item.half_price : line.item.price;
                const lineTotal = unitPrice * line.qty;

                return (
                  <div
                    key={`${line.item.id}-${line.variant}-${idx}`}
                    className="grid grid-cols-12 items-center py-2 px-3 bg-white rounded-xl border border-indigo-100 shadow-2xs text-xs"
                  >
                    <div className="col-span-5 pr-1">
                      <div className="font-bold text-nx-ink line-clamp-2">{line.item.name}</div>
                      <div className="text-[10px] font-medium text-gray-600">
                        ({line.variantLabel || (line.variant === 'half' ? '1 Person' : '2 Persons')})
                      </div>
                    </div>

                    <div className="col-span-2 text-center font-medium text-gray-700">
                      ₹{unitPrice}
                    </div>

                    <div className="col-span-3 flex items-center justify-center space-x-1.5">
                      <button
                        onClick={() => updateCartQty(line.item.id, line.variant, -1)}
                        className="w-5 h-5 rounded-md border border-gray-300 bg-gray-50 flex items-center justify-center text-gray-700 hover:bg-gray-200 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-nx-ink w-4 text-center">{line.qty}</span>
                      <button
                        onClick={() => { const why = updateCartQty(line.item.id, line.variant, 1); if (why) showToast(why); }}
                        className="w-5 h-5 rounded-md border border-gray-300 bg-gray-50 flex items-center justify-center text-gray-700 hover:bg-gray-200 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => removeFromCart(line.item.id, line.variant)}
                        className="text-red-500 hover:text-red-700 ml-1 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="col-span-2 text-right font-bold text-nx-ink">
                      ₹{lineTotal.toFixed(2)}
                    </div>
                  </div>
                );
              })}

              {cart.length === 0 && (
                <div className="text-center py-8 bg-white/70 rounded-xl border border-dashed border-indigo-200 text-gray-500 space-y-1">
                  <p className="text-xs font-semibold">Your cart is empty.</p>
                  <p className="text-[11px]">Select items from the menu grid to add to bill.</p>
                </div>
              )}
            </div>

            {/* + Add Temporary Item Button */}
            <button
              type="button"
              onClick={() => setTempItemModalOpen(true)}
              className="w-full py-2 bg-white border border-dashed border-nx-blue text-nx-blue rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Temporary Item</span>
            </button>

            {/* Bill Calculations Card Inside Section 1 */}
            <div className="pt-3 border-t border-indigo-200/60 space-y-2 text-xs font-medium text-gray-700">
              <div className="flex justify-between text-gray-600">
                <span>Total Items Qty:</span>
                <span className="font-bold text-nx-ink">{cart.reduce((sum, i) => sum + i.qty, 0)} items</span>
              </div>
              
              <div className="flex justify-between font-semibold">
                <span>Subtotal:</span>
                <span className="font-bold text-nx-ink">₹{subtotal.toFixed(2)}</span>
              </div>

              {/* Special Discount Row */}
              <div className="pt-1 space-y-2">
                <p className="text-xs font-bold text-nx-blue">Coupon code</p>
                <div className="flex items-center gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g. WEEKEND15"
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold uppercase focus:border-nx-blue focus:outline-none"
                  />
                  <button type="button" onClick={applyCoupon} className="rounded-lg bg-nx-blue px-3 py-1.5 text-xs font-bold text-white">Apply</button>
                  {appliedCoupon && (
                    <button type="button" onClick={() => { setAppliedCoupon(null); setCouponInput(''); setCouponMsg(''); }} className="text-[11px] font-semibold text-red-600">Remove</button>
                  )}
                </div>
                {couponMsg && <p className={`text-[11px] font-semibold ${couponOk ? 'text-emerald-700' : 'text-red-600'}`}>{couponMsg}</p>}
                {appliedCoupon && couponOk && <p className="text-[11px] text-gray-500">A coupon replaces the special discount below.</p>}
                {member && member.points > 0 && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
                    <p className="text-xs font-bold text-amber-900">Loyalty: {member.name || member.phone} has {member.points} points (worth ₹{member.points * pointValue})</p>
                    <div className="flex items-center gap-2">
                      <input type="number" min={0} max={maxPoints} value={pointsToUse || ""} onChange={(e) => setPointsToUse(Math.max(0, Number(e.target.value) || 0))} placeholder={`Use up to ${maxPoints}`} className="w-32 rounded-lg border border-amber-300 px-2 py-1 text-xs" />
                      <button type="button" onClick={() => setPointsToUse(maxPoints)} className="rounded-lg bg-amber-700 px-3 py-1 text-xs font-bold text-white">Use max</button>
                      {pointsApplied > 0 && <span className="text-xs font-semibold text-amber-900">−₹{pointsDiscount}</span>}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-nx-blue flex items-center space-x-1">
                    <span>Special Discount</span>
                    {discountAmount > 0 && <span className="text-red-600">(-₹{discountAmount})</span>}
                  </span>
                  {!canDiscount ? (
                    <span className="text-[11px] font-semibold text-gray-600">Ask a manager</span>
                  ) : !showDiscountInline ? (
                    <button
                      type="button"
                      onClick={() => setShowDiscountInline(true)}
                      className="px-2 py-0.5 bg-white border border-indigo-300 text-nx-blue rounded-full text-[11px] font-bold hover:bg-indigo-50 cursor-pointer"
                    >
                      + Add
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDiscountInline(false);
                        setDiscountValue(0);
                      }}
                      className="text-[11px] text-red-600 font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {showDiscountInline && (
                  <div className="mt-2 p-2.5 bg-white rounded-xl border border-indigo-200 space-y-2">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setDiscountType('percentage')}
                        className={`flex-1 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          discountType === 'percentage' ? 'bg-nx-blue text-white' : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        % Percentage
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiscountType('fixed')}
                        className={`flex-1 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          discountType === 'fixed' ? 'bg-nx-blue text-white' : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        ₹ Fixed Amount
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      placeholder={discountType === 'percentage' ? 'e.g. 10 (%)' : 'e.g. 50 (₹)'}
                      value={discountValue || ''}
                      onChange={(e) => {
                        let v = Math.max(0, Number(e.target.value) || 0);
                        if (discountType === 'percentage') v = Math.min(100, v);
                        if (discountCapPct !== null) {
                          const cap = discountType === 'percentage' ? discountCapPct : Math.floor((subtotal * discountCapPct) / 100);
                          if (v > cap) v = cap;
                        }
                        setDiscountValue(v);
                      }}
                      className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-nx-blue"
                    />
                  </div>
                )}
              </div>

              {serviceAmount > 0 && (
                <div className="flex justify-between text-xs font-bold text-gray-700">
                  <span>Service charge ({userProfile?.service_charge_pct}%)</span>
                  <span>+₹{serviceAmount.toFixed(2)}</span>
                </div>
              )}

              {/* Extra Charges Row */}
              <div className="pt-1 border-t border-indigo-100">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-nx-blue">
                    Extra Charges {extraAmount > 0 && <span className="text-emerald-700">(+{extraLabel}: ₹{extraAmount})</span>}
                  </span>
                  {!showExtraChargesInline ? (
                    <button
                      type="button"
                      onClick={() => setShowExtraChargesInline(true)}
                      className="px-2 py-0.5 bg-white border border-indigo-300 text-nx-blue rounded-full text-[11px] font-bold hover:bg-indigo-50 cursor-pointer"
                    >
                      + Add
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowExtraChargesInline(false);
                        setExtraAmount(0);
                      }}
                      className="text-[11px] text-red-600 font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {showExtraChargesInline && (
                  <div className="mt-2 p-2.5 bg-white rounded-xl border border-indigo-200 grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Label (e.g. Packaging)"
                      value={extraLabel}
                      onChange={(e) => setExtraLabel(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-nx-blue"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Amount (₹)"
                      value={extraAmount || ''}
                      onChange={(e) => setExtraAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-nx-blue"
                    />
                  </div>
                )}
              </div>

              {/* Tips Row */}
              <div className="pt-1 border-t border-indigo-100">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-nx-blue">
                    Tips {tipAmount > 0 && <span className="text-emerald-700">(+₹{tipAmount})</span>}
                  </span>
                  {!showTipsInline ? (
                    <button
                      type="button"
                      onClick={() => setShowTipsInline(true)}
                      className="px-2 py-0.5 bg-white border border-indigo-300 text-nx-blue rounded-full text-[11px] font-bold hover:bg-indigo-50 cursor-pointer"
                    >
                      + Add
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowTipsInline(false);
                        setTipAmount(0);
                      }}
                      className="text-[11px] text-red-600 font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {showTipsInline && (
                  <div className="mt-2 p-2.5 bg-white rounded-xl border border-indigo-200 space-y-2">
                    <div className="flex items-center space-x-2">
                      {[10, 20, 50].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setTipAmount(amt)}
                          className={`flex-1 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            tipAmount === amt ? 'bg-nx-blue text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          ₹{amt}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min="0"
                      placeholder="Or enter custom tip amount (₹)"
                      value={tipAmount || ''}
                      onChange={(e) => setTipAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-nx-blue"
                    />
                  </div>
                )}
              </div>

              {/* Grand Total Row */}
              <div className="flex justify-between items-center pt-2.5 border-t-2 border-indigo-300 text-base font-black text-nx-ink-2">
                <span>Grand Total:</span>
                <span className="text-nx-blue text-lg">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* SECTION 2 — PAYMENT MODE CARD */}
          <div className="bg-nx-blue-tint border border-indigo-100 rounded-2xl p-4 space-y-3 shadow-xs">
            <h3 className="font-bold text-sm text-nx-ink-2">Payment Mode</h3>

            {/* Row 1: Credit / Due Customer Toggle */}
            <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-indigo-100">
              <div>
                <div className="text-xs font-bold text-nx-ink">Credit / Due Customer</div>
                <div className="text-[10px] text-gray-500">Add total amount to customer&apos;s due balance</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCreditCustomer}
                  onChange={(e) => setIsCreditCustomer(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-nx-blue"></div>
              </label>
            </div>

            {/* Row 2: Split Payment Toggle */}
            {!isCreditCustomer && (
              <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-indigo-100">
                <div>
                  <div className="text-xs font-bold text-nx-ink">Split Payment</div>
                  <div className="text-[10px] text-gray-500">Split bill across two payment modes</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSplitPayment}
                    onChange={(e) => setIsSplitPayment(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-nx-blue"></div>
                </label>
              </div>
            )}

            {/* Split Payment Fields */}
            {isSplitPayment && !isCreditCustomer ? (
              <div className="p-3 bg-white rounded-xl border border-indigo-200 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Mode 1</label>
                    <select
                      value={split1Mode}
                      onChange={(e) => setSplit1Mode(e.target.value as PaymentMethod)}
                      className="w-full px-2 py-1 bg-white border border-gray-300 rounded-lg text-xs font-semibold"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI / QR</option>
                      <option value="card">Card</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Amount 1 (₹)</label>
                    <input
                      type="number"
                      value={split1Amount || ''}
                      onChange={(e) => setSplit1Amount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2 py-1 bg-white border border-gray-300 rounded-lg text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-100">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Mode 2</label>
                    <select
                      value={split2Mode}
                      onChange={(e) => setSplit2Mode(e.target.value as PaymentMethod)}
                      className="w-full px-2 py-1 bg-white border border-gray-300 rounded-lg text-xs font-semibold"
                    >
                      <option value="upi">UPI / QR</option>
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Amount 2 (₹)</label>
                    <input
                      type="number"
                      value={split2Amount || ''}
                      onChange={(e) => setSplit2Amount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2 py-1 bg-white border border-gray-300 rounded-lg text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Single Payment Mode Selector */
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Payment Mode
                  </label>
                  <select
                    disabled={isCreditCustomer}
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-nx-ink focus:outline-none focus:border-nx-blue"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI / QR</option>
                    <option value="card">Credit / Debit Card</option>
                  </select>
                </div>

                <input
                  type="text"
                  placeholder="Payment Mode Details (Optional e.g. GPay - Rahul)"
                  value={paymentDetails}
                  onChange={(e) => setPaymentDetails(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs text-nx-ink focus:outline-none focus:border-nx-blue"
                />
              </div>
            )}
          </div>

          {/* SECTION 3 — CUSTOMER DETAILS CARD */}
          <div className="bg-nx-blue-tint border border-indigo-100 rounded-2xl p-4 space-y-3 shadow-xs relative">
            <h3 className="font-bold text-sm text-nx-ink-2">Customer Details</h3>

            {/* Search Input with Live DB Suggestions */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or number..."
                value={customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setShowCustomerDropdown(true);
                }}
                className="w-full pl-9 pr-3 py-2 bg-white border border-gray-300 rounded-xl text-xs text-nx-ink focus:outline-none focus:border-nx-blue"
              />

              {showCustomerDropdown && customerSearch.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-36 overflow-y-auto z-20">
                  {filteredCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCustomer(c)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 text-xs border-b border-gray-100 flex justify-between"
                    >
                      <span className="font-bold text-gray-900">{c.name}</span>
                      <span className="text-gray-500">{c.phone}</span>
                    </button>
                  ))}
                  {filteredCustomers.length === 0 && (
                    <div className="px-3 py-2 text-xs text-gray-400">No matching customer found</div>
                  )}
                </div>
              )}
            </div>

            {/* Customer Input Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-0.5">
                  Mobile / WhatsApp {isCreditCustomer && <span className="text-red-500">*</span>}
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-nx-ink"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Customer Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-nx-ink"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Email (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@email.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-nx-ink"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Address (Optional)</label>
                <input
                  type="text"
                  placeholder="Gachibowli, Hyderabad"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-nx-ink"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4 — SPECIAL REQUEST CARD */}
          <div className="bg-nx-blue-tint border border-indigo-100 rounded-2xl p-4 space-y-2 shadow-xs">
            <h3 className="font-bold text-sm text-nx-ink-2">Special Request</h3>
            <textarea
              rows={2}
              placeholder="Special Request (Optional e.g. Less spicy, extra raita)"
              value={specialRequest}
              onChange={(e) => setSpecialRequest(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs text-nx-ink focus:outline-none focus:border-nx-blue"
            />
          </div>

          {/* SECTION 5 — PRINT COUNT CARD */}
          <div className="bg-nx-blue-tint border border-indigo-100 rounded-2xl p-4 space-y-2 shadow-xs">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm text-nx-ink-2">Print Count</h3>
                <p className="text-[11px] text-gray-500">How many thermal print copies do you need?</p>
              </div>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPrintCount(num)}
                    className={`w-8 h-8 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      printCount === num
                        ? 'bg-nx-blue text-white shadow-xs scale-105'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* FIXED BOTTOM ACTION BAR */}
        <div className="p-4 border-t border-gray-200 bg-white space-y-2.5 shrink-0 shadow-lg">
          
          {/* 1. Send WhatsApp Bill & Order Button */}
          <button
            type="button"
            onClick={handleSendWhatsApp}
            disabled={sendingWhatsApp}
            className="w-full py-2.5 bg-white border-2 border-emerald-600 text-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-2xs"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>Send WhatsApp Bill & Order</span>
          </button>

          {/* 2. Three Action Buttons Row */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 bg-white border border-gray-300 text-gray-700 rounded-full text-xs font-bold hover:bg-gray-50 transition-colors flex items-center justify-center space-x-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>← Menu</span>
            </button>

            <button
              type="button"
              onClick={onOpenKOT}
              className="py-2.5 bg-gray-100 border border-gray-300 text-gray-900 rounded-full text-xs font-bold hover:bg-gray-200 transition-colors flex items-center justify-center space-x-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-gray-700" />
              <span>🖨️ KOT</span>
            </button>

            <button
              type="button"
              disabled={cart.length === 0 || placing}
              onClick={handleFinalOrderSubmit}
              className="py-2.5 bg-nx-blue text-white rounded-full text-xs font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{placing ? 'Placing…' : '🖨️ Order'}</span>
            </button>
          </div>
        </div>

        {/* Temporary Item Modal */}
        <TemporaryItemModal
          isOpen={tempItemModalOpen}
          onClose={() => setTempItemModalOpen(false)}
          onAdd={handleAddTempItem}
        />
      </div>
    </div>
  );
};
