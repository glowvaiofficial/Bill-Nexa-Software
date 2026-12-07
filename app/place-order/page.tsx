"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useAppState } from '@/lib/store';
import { filterMenuCardData } from '@/lib/menuCards';
import { computeBill, subtotalOf } from '@/lib/bill';
import { isStockTracked, sellBlockReason } from '@/lib/stockRules';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart, 
  Utensils, 
  Wallet, 
  Tag, 
  ArrowRight,
  Layers,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { MenuItem, Order, OrderType, PaymentMethod } from '@/types';
import { ReceiptModal } from '@/components/pos/ReceiptModal';
import { PortionModal } from '@/components/pos/PortionModal';
import { KOTModal } from '@/components/pos/KOTModal';
import { CartOverlay } from '@/components/pos/CartOverlay';
import { DiscountApprovalModal } from '@/components/theft/DiscountApprovalModal';
import { discountNeedsApproval } from '@/lib/theftPolicy';
import { roleCan } from '@/lib/staffPermissions';
import { StaffPINModal } from '@/components/theft/StaffPINModal';
import { auth } from '@/lib/firebase';
import Link from 'next/link';
import { Toast } from '@/components/ui/Toast';

export default function PlaceOrderPage() {
  const {
    menus,
    activeMenu,
    setActiveMenu,
    categories,
    menuItems,
    tables,
    cart,
    cartOrderType,
    cartTableId,
    cartCustomerName,
    cartCustomerPhone,
    cartDiscount,
    cartTaxPercent,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    setCartOrderType,
    setCartTableId,
    setCartCustomerName,
    setCartCustomerPhone,
    setCartDiscount,
    placeCurrentOrder,
    addProductByBarcode,
    userProfile,
    activeStaff,
  } = useAppState();

  // After 10 minutes with no touch, a staff session must enter its own PIN before billing continues.
  const POS_IDLE_MS = 10 * 60_000;
  const [posLocked, setPosLocked] = useState(false);
  const lastTouch = useRef(Date.now());
  useEffect(() => {
    if (!activeStaff) return;
    const touch = () => { lastTouch.current = Date.now(); };
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = window.setInterval(() => {
      if (Date.now() - lastTouch.current > POS_IDLE_MS) setPosLocked(true);
    }, 15_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch));
      window.clearInterval(timer);
    };
  }, [activeStaff]);

  const unlockPos = async (staffId: string, pin: string): Promise<{ ok: true } | { ok: false; error: string }> => {
    const token = await auth.currentUser?.getIdToken();
    const res = await fetch('/api/theft/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ staff_id: staffId, pin }),
    });
    if (res.ok) {
      lastTouch.current = Date.now();
      return { ok: true };
    }
    const data = await res.json().catch(() => ({}));
    return { ok: false, error: data.error || 'Could not unlock. Try again.' };
  };
  // Adds an item, or says why it cannot be added (unavailable, out of stock).
  const tryAdd = (item: MenuItem, variant: 'full' | 'half', label: string, okText: string) => {
    const why = addToCart(item, variant, label);
    showToast(why ?? okText);
  };
  // The reason an item cannot be sold right now, counting what is already on this bill.
  const blockedFor = (item: MenuItem) =>
    sellBlockReason(item, cart.filter((c) => c.item.id === item.id).reduce((n, c) => n + c.qty, 0), 1);
  const [scanCode, setScanCode] = useState('');
  const [scanMsg, setScanMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submitScan = (e: React.FormEvent) => {
    e.preventDefault();
    const r = addProductByBarcode(scanCode);
    setScanMsg({ ok: r.ok, text: r.message });
    if (r.ok) setScanCode('');
    setTimeout(() => setScanMsg(null), 2500);
  };

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<Order | null>(null);

  // Modals state
  const [portionItem, setPortionItem] = useState<MenuItem | null>(null);
  const [portionModalOpen, setPortionModalOpen] = useState(false);

  const [kotModalOpen, setKotModalOpen] = useState(false);
  const [cartOverlayOpen, setCartOverlayOpen] = useState(false);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  // Category horizontal scroll ref
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const scrollCategories = (offset: number) => {
    if (categoryScrollRef.current) {
      categoryScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  // Filter menu items by active menu card, category and search
  const { categories: menuCardCategories, menuItems: menuCardItems } = filterMenuCardData(categories, menuItems, activeMenu);

  const filteredItems = menuCardItems.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category_id === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Calculate cart subtotal, tax, total
  // Worked out by the same function the saved order and the server use, so this screen shows exactly what is billed.
  const subtotal = subtotalOf(cart.map((c) => ({
    price: c.variant === 'half' && c.item.half_price != null ? c.item.half_price : c.item.price,
    qty: c.qty,
  })));
  const bill = computeBill({ subtotal, discount: cartDiscount, taxPercent: cartTaxPercent });
  const tax = bill.tax;
  const grandTotal = bill.total;

  // Stops a second tap from placing the same order twice while the first one is saving.
  const placingRef = useRef(false);

  // A cashier's discount above the outlet limit waits here until a manager approves it with their PIN.
  // Resolves to the approval id, undefined when no approval is needed, or null when cancelled.
  const [discountAsk, setDiscountAsk] = useState<{ amount: number; limit: number; target: string; resolve: (id: string | null) => void } | null>(null);
  const ownerSession = !activeStaff || activeStaff.role === 'owner';
  const canDiscount = !activeStaff || roleCan(userProfile?.role_permissions, activeStaff.role, 'apply_discounts');
  const discountLimit = userProfile?.discount_limit;
  // The approval is for one order id, so the id is chosen here and the order is saved with the same id.
  const getDiscountApproval = (amount: number, orderId: string): Promise<string | null | undefined> => {
    if (ownerSession || typeof discountLimit !== 'number' || !discountNeedsApproval(discountLimit, amount)) {
      return Promise.resolve(undefined);
    }
    return new Promise((resolve) => setDiscountAsk({ amount, limit: discountLimit, target: `orders/${orderId}`, resolve }));
  };
  const newOrderId = () => `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const finishDiscountAsk = (id: string | null) => {
    discountAsk?.resolve(id);
    setDiscountAsk(null);
  };

  const handleCheckout = async (method: PaymentMethod) => {
    if (cart.length === 0 || placingRef.current) return;
    placingRef.current = true;
    try {
      const orderId = newOrderId();
      const approval = await getDiscountApproval(cartDiscount, orderId);
      if (approval === null) {
        showToast('The order was not placed. The discount was not approved.');
        return;
      }
      const newOrder = await placeCurrentOrder(method, approval ? { orderId, discountApprovalId: approval } : { orderId });
      // The bill is saved, so the cart is done with. Leaving it full let a second tap ring the same sale again.
      clearCart();
      setActiveReceipt(newOrder);
      showToast(`Order #${newOrder.order_number} placed! ✅`);
    } catch (err) {
      console.error(err);
      showToast('Could not place the order. Please try again.');
    } finally {
      placingRef.current = false;
    }
  };

  const handleFinalOverlayOrder = async (
    method: PaymentMethod,
    details: {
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
  ) => {
    if (cart.length === 0 || placingRef.current) return;
    placingRef.current = true;
    try {
      const orderId = newOrderId();
      const approval = await getDiscountApproval(details.discount, orderId);
      if (approval === null) {
        showToast('The order was not placed. The discount was not approved.');
        return;
      }
      const newOrder = await placeCurrentOrder(method, { ...details, orderId, ...(approval ? { discountApprovalId: approval } : {}) });
      // The bill is saved, so the cart is done with (see handleCheckout).
      clearCart();
      setCartOverlayOpen(false);
      setActiveReceipt(newOrder);
      showToast(`Order #${newOrder.order_number} placed! ✅`);
      return newOrder;
    } catch (err) {
      console.error(err);
      showToast('Could not place the order. Please try again.');
    } finally {
      placingRef.current = false;
    }
  };

  return (
    <div className="w-full flex flex-col lg:flex-row gap-4 bg-white font-sans pb-16 lg:pb-0">
      
      {/* LEFT: Menu Grid & Free Flow Category Filter Bar */}
      <div className="flex-1 flex flex-col min-w-0 bg-white space-y-3.5 pr-1">
        
        {/* HEADER & FILTER CARD */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3.5 shadow-xs shrink-0">
          
          {/* Row 1: Title & Search bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#111827] tracking-tight leading-snug">Place Order (POS)</h1>
              <p className="text-xs text-[#6B7280]">Select menu items to build bill</p>
            </div>

            <form onSubmit={submitScan} className="relative w-full sm:w-56">
              <input
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                placeholder="Scan barcode…"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
              {scanMsg && <p className={`absolute left-0 top-full mt-1 text-xs font-semibold ${scanMsg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{scanMsg.text}</p>}
            </form>

            {menuItems.length > 0 && (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  placeholder="Search dishes or items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl text-xs font-semibold text-[#111827] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-all placeholder:text-[#9CA3AF]"
                />
              </div>
            )}
          </div>

          {/* Row 2: Menu Cards Switcher Tabs */}
          {menus.length > 1 && (
            <div className="flex items-center space-x-2 pt-2 border-t border-[#F3F4F6]">
              <span className="text-[11px] font-bold text-[#6B7280] uppercase tracking-wider shrink-0 flex items-center space-x-1 pr-1">
                <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Menu Card:</span>
              </span>
              <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-0.5">
                {menus.map((m) => {
                  const isActive = activeMenu === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setActiveMenu(m);
                        setSelectedCategory('all');
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-[#2563EB] text-white shadow-xs scale-[1.01]'
                          : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB] hover:text-[#111827]'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Row 3: FREE FLOWING CATEGORY PILLS BAR WITH SCROLL BUTTONS */}
          {menuCardItems.length > 0 && (
            <div className="pt-2 border-t border-[#F3F4F6]">
              <div className="flex items-center space-x-1.5 relative">
                {/* Left Scroll Button */}
                <button
                  type="button"
                  onClick={() => scrollCategories(-220)}
                  className="p-1.5 rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 transition-colors shrink-0 shadow-2xs hidden sm:flex cursor-pointer"
                  title="Scroll Left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Category Pills Container */}
                <div
                  ref={categoryScrollRef}
                  className="flex items-center space-x-2 overflow-x-auto pb-1 pt-0.5 flex-1 scroll-smooth scrollbar-thin scrollbar-thumb-blue-400 scrollbar-track-gray-100"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                      selectedCategory === 'all'
                        ? 'bg-[#2563EB] text-white shadow-xs scale-[1.01]'
                        : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F9FAFB] hover:border-[#D1D5DB]'
                    }`}
                  >
                    <span>All Items</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        selectedCategory === 'all' ? 'bg-white/20 text-white' : 'bg-[#F3F4F6] text-[#6B7280]'
                      }`}
                    >
                      {menuCardItems.length}
                    </span>
                  </button>

                  {menuCardCategories.map((cat) => {
                    const count = menuCardItems.filter((m) => m.category_id === cat.id).length;
                    const isActive = selectedCategory === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                          isActive
                            ? 'bg-[#2563EB] text-white shadow-xs scale-[1.01]'
                            : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F9FAFB] hover:border-[#D1D5DB]'
                        }`}
                      >
                        <span>{cat.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-[#F3F4F6] text-[#6B7280]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Scroll Button */}
                <button
                  type="button"
                  onClick={() => scrollCategories(220)}
                  className="p-1.5 rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 transition-colors shrink-0 shadow-2xs hidden sm:flex cursor-pointer"
                  title="Scroll Right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Menu Items Grid OR Empty State */}
        {menuItems.length === 0 ? (
          <div className="flex-1 border border-[#E5E7EB] rounded-2xl bg-white p-8 flex flex-col items-center justify-center text-center space-y-4 my-auto min-h-[350px]">
            <div className="w-16 h-16 rounded-full bg-[#EEF2FF] text-[#2563EB] border border-blue-100 flex items-center justify-center shadow-xs">
              <Utensils className="w-8 h-8" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h2 className="text-lg font-bold text-[#111827]">No menu items yet</h2>
              <p className="text-xs text-[#9CA3AF]">
                Upload a menu card photo or create items in the Menu Dashboard to start taking customer orders.
              </p>
            </div>
            <Link
              href="/menu-dashboard"
              className="px-5 py-2.5 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors inline-flex items-center space-x-2 shadow-xs cursor-pointer"
            >
              <span>Go to Menu Dashboard to add your items</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-6 overflow-y-auto">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 flex flex-col justify-between hover:border-indigo-300 transition-all shadow-xs group min-w-0 overflow-hidden"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-[#111827] line-clamp-2 min-w-0">{item.name}</h3>
                    {blockedFor(item) ? (
                      <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold bg-red-50 text-red-700 border border-red-200 shrink-0">
                        {item.is_available === false ? 'Unavailable' : 'Out of stock'}
                      </span>
                    ) : isStockTracked(item) ? (
                      <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        Stock: {item.stock}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] space-y-2.5">
                  {item.half_price ? (
                    <>
                      <div className="flex items-center justify-between text-xs font-bold text-[#111827]">
                        <span className="text-[#2563EB]">Half: ₹{item.half_price}</span>
                        <span className="text-gray-900">Full: ₹{item.price}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!!blockedFor(item)}
                          onClick={() => tryAdd(item, 'half', '1 Person', `Added ${item.name} (1 Person)`)}
                          className="py-1.5 px-2 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-[#2563EB] rounded-lg text-[11px] font-bold transition-colors cursor-pointer text-center truncate disabled:opacity-40 disabled:cursor-not-allowed"
                          title={`Add 1 Person (Half) - ₹${item.half_price}`}
                        >
                          + Half (₹{item.half_price})
                        </button>

                        <button
                          type="button"
                          disabled={!!blockedFor(item)}
                          onClick={() => {
                            setPortionItem(item);
                            setPortionModalOpen(true);
                          }}
                          className="py-1.5 px-2 disabled:opacity-40 disabled:cursor-not-allowed bg-[#2563EB] text-white rounded-lg text-[11px] font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1 cursor-pointer truncate shadow-2xs"
                        >
                          <Plus className="w-3 h-3 shrink-0" />
                          <span>+ Add</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm sm:text-base font-extrabold text-[#111827]">₹{item.price}</div>
                        <div className="text-[10px] text-gray-400 font-medium">Standard Portion</div>
                      </div>

                      <button
                        type="button"
                        disabled={!!blockedFor(item)}
                        onClick={() => tryAdd(item, 'full', '1 Person', `Added ${item.name}`)}
                        className="px-3.5 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed bg-[#2563EB] text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors flex items-center space-x-1 cursor-pointer shrink-0 shadow-2xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {filteredItems.length === 0 && (
              <div className="col-span-full text-center py-12 text-[#9CA3AF]">
                No menu items match your filter.
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT: Active Cart & Billing Panel (FIXED LAYOUT - Non-Scrolling Header/Footer, Internal Items Scroll) */}
      <div className="w-full lg:w-[380px] xl:w-[400px] bg-white border border-[#E5E7EB] rounded-2xl flex flex-col justify-between overflow-hidden shadow-xs shrink-0 lg:sticky lg:top-16 lg:h-[calc(100vh-5.5rem)]">
        
        {/* Cart Header (Fixed Top) */}
        <div className="p-3.5 sm:p-4 border-b border-[#E5E7EB] bg-white space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShoppingCart className="w-5 h-5 text-[#2563EB]" />
              <h2 className="font-bold text-base text-[#111827]">Current Order</h2>
            </div>
            
            <div className="flex items-center space-x-2">
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCartOverlayOpen(true)}
                  className="px-2.5 py-1 bg-blue-50 text-[#2563EB] border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors flex items-center space-x-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Full Cart</span>
                </button>
              )}
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Order Type Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F9FAFB] rounded-xl border border-[#E5E7EB]">
            {(['dine-in', 'takeaway', 'delivery'] as OrderType[]).map((type) => (
              <button
                key={type}
                onClick={() => setCartOrderType(type)}
                className={`py-1.5 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer ${
                  cartOrderType === type
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#9CA3AF] hover:text-[#4B5563]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Table Selector (if Dine-in) */}
          {cartOrderType === 'dine-in' && (
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-[#4B5563] shrink-0">Table:</span>
              <select
                value={cartTableId || ''}
                onChange={(e) => setCartTableId(e.target.value || null)}
                className="flex-1 px-3 py-1.5 bg-white border border-[#D1D5DB] rounded-lg text-xs font-medium text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Table #{t.table_number} {t.is_occupied ? '(Occupied)' : '(Available)'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Customer Inputs */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <input
              type="text"
              placeholder="Guest Name"
              value={cartCustomerName}
              onChange={(e) => setCartCustomerName(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-[#D1D5DB] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
            />
            <input
              type="text"
              placeholder="Phone Number"
              value={cartCustomerPhone}
              onChange={(e) => setCartCustomerPhone(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-[#D1D5DB] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        {/* Cart Line Items (ONLY THIS MIDDLE SECTION SCROLLS) */}
        <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-2.5 bg-white min-h-0">
          {cart.map((line, idx) => {
            const unitPrice = line.variant === 'half' && line.item.half_price ? line.item.half_price : line.item.price;
            const lineTotal = unitPrice * line.qty;

            return (
              <div
                key={`${line.item.id}-${line.variant}-${idx}`}
                className="flex items-center justify-between p-2.5 border border-[#E5E7EB] rounded-xl bg-white"
              >
                <div className="flex-1 min-w-0 pr-2">
                  <div className="text-xs font-semibold text-[#111827] truncate">
                    {line.item.name}
                  </div>
                  <div className="text-[11px] text-[#9CA3AF]">
                    {line.variantLabel || (line.variant === 'half' ? '1 Person' : '2 Persons')} • ₹{unitPrice}
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => updateCartQty(line.item.id, line.variant, -1)}
                    className="w-6 h-6 rounded-md border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:bg-[#F9FAFB] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-bold text-[#111827] w-4 text-center">
                    {line.qty}
                  </span>
                  <button
                    onClick={() => { const why = updateCartQty(line.item.id, line.variant, 1); if (why) showToast(why); }}
                    className="w-6 h-6 rounded-md border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:bg-[#F9FAFB] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>

                  <span className="text-xs font-bold text-[#111827] w-14 text-right">
                    ₹{lineTotal}
                  </span>
                </div>
              </div>
            );
          })}

          {cart.length === 0 && (
            <div className="h-40 flex flex-col items-center justify-center text-center text-[#9CA3AF] space-y-2">
              <ShoppingCart className="w-8 h-8 text-gray-300" />
              <p className="text-xs">No items in order yet.</p>
            </div>
          )}
        </div>

        {/* Bill Summary & Payment Actions (Fixed Bottom) */}
        <div className="p-3.5 sm:p-4 border-t border-[#E5E7EB] bg-white space-y-2.5 shrink-0">
          
          {/* Subtotal, Tax, Discount */}
          <div className="space-y-1.5 text-xs text-[#4B5563]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-[#111827]">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST ({cartTaxPercent}%)</span>
              <span className="font-semibold text-[#111827]">₹{tax.toFixed(2)}</span>
            </div>
            
            {/* Discount input row. Roles without the discount permission see no field. */}
            {canDiscount && (
            <div className="flex justify-between items-center pt-1">
              <span className="flex items-center space-x-1 text-[#9CA3AF]">
                <Tag className="w-3.5 h-3.5" />
                <span>Discount (₹)</span>
              </span>
              <input
                type="number"
                min="0"
                value={cartDiscount || ''}
                onChange={(e) => setCartDiscount(Math.max(0, Number(e.target.value) || 0))}
                placeholder="0"
                className="w-20 px-2 py-1 text-right bg-white border border-[#D1D5DB] rounded-md text-xs font-semibold focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            )}

            {/* Grand Total */}
            <div className="flex justify-between items-center text-base font-bold text-[#111827] pt-2 border-t border-[#E5E7EB]">
              <span>Total Payable</span>
              <span className="text-[#2563EB]">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Action Buttons: Full Cart Overlay Trigger + Quick Pay */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              disabled={cart.length === 0}
              onClick={() => setCartOverlayOpen(true)}
              className="h-10 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Proceed to Cart</span>
            </button>

            <button
              disabled={cart.length === 0}
              onClick={() => handleCheckout('cash')}
              className="h-10 bg-white border border-[#111827] text-[#111827] rounded-xl text-xs font-bold hover:bg-[#F9FAFB] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <Wallet className="w-4 h-4" />
              <span>Quick Cash</span>
            </button>
          </div>
        </div>
      </div>

      {/* Portion Selection Modal */}
      <PortionModal
        item={portionItem}
        isOpen={portionModalOpen}
        onClose={() => setPortionModalOpen(false)}
        onConfirm={(item, variant, label) => tryAdd(item, variant, label, `Added ${item.name} (${label})`)}
      />

      {/* KOT Kitchen Order Ticket Modal */}
      <KOTModal
        order={{ order_number: activeReceipt?.order_number, type: cartOrderType, table_number: tables.find(t => t.id === cartTableId)?.table_number, customer_name: cartCustomerName }}
        items={cart.map(c => ({ name: c.item.name, variantLabel: c.variantLabel || (c.variant === 'half' ? '1 Person' : '2 Persons'), qty: c.qty }))}
        isOpen={kotModalOpen}
        onClose={() => setKotModalOpen(false)}
      />

      {/* Full 5-Section Overlay Cart Drawer */}
      <CartOverlay
        isOpen={cartOverlayOpen}
        onClose={() => setCartOverlayOpen(false)}
        onOpenKOT={() => {
          setCartOverlayOpen(false);
          setKotModalOpen(true);
        }}
        onPlaceOrder={handleFinalOverlayOrder}
        showToast={showToast}
      />

      {/* Thermal Printable Receipt Modal */}
      <ReceiptModal 
        order={activeReceipt} 
        onClose={() => setActiveReceipt(null)}
        onCompleteOrder={() => {
          clearCart();
          if (activeReceipt) {
            showToast(`Order #${activeReceipt.order_number} completed & cart reset! ✅`);
          }
          setActiveReceipt(null);
        }}
      />

      {posLocked && activeStaff && (
        <StaffPINModal
          title="Screen locked"
          subtitle="It was idle for 10 minutes. Enter your PIN to continue."
          staff={[{ id: activeStaff.id, name: activeStaff.name }]}
          fixedStaffId={activeStaff.id}
          onSubmit={unlockPos}
          onDone={() => setPosLocked(false)}
        />
      )}

      {discountAsk && (
        <DiscountApprovalModal
          amount={discountAsk.amount}
          limit={discountAsk.limit}
          target={discountAsk.target}
          onApproved={(id) => finishDiscountAsk(id)}
          onCancel={() => finishDiscountAsk(null)}
        />
      )}

      {/* Toast Notification Alert */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
