"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { RESTAURANT } from '@/lib/constants';
import { QRCodeSVG } from 'qrcode.react';

// The help link goes to the outlet's own phone, never another outlet's number.
const helpWhatsapp = (phone?: string | null) => {
  const digits = (phone || '').replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? `https://wa.me/91${digits}` : '#';
};

interface ReceiptItem {
  item_name: string;
  qty: number;
  price: number;
  variant: string;
}

interface ReceiptData {
  order_number: string;
  owner_id?: string;
  restaurant_name?: string;
  restaurant_phone?: string;
  restaurant_fssai?: string;
  restaurant_upi?: string;
  restaurant_address?: string;
  restaurant_gstin?: string;
  restaurant_footer?: string;
  type: string;
  table_number?: number | null;
  customer_name?: string;
  customer_phone?: string;
  items: ReceiptItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment_method: string;
  created_at: string;
}

// The Firestore rule now blocks new forged receipt docs, but defends only the write side — this
// defends the read side against any doc that's missing fields the UI below calls .toFixed()/.map
// on unconditionally (an old doc from before the rule tightened, or one that failed to write a
// field for some other reason). Returns a receipt with every field in the shape the UI expects,
// or null if the doc is too malformed to safely show at all.
function sanitizeReceipt(raw: any): ReceiptData | null {
  if (!raw || typeof raw !== 'object') return null;
  const items = Array.isArray(raw.items)
    ? raw.items
        .filter((i: any) => i && typeof i === 'object')
        .map((i: any) => ({
          item_name: String(i.item_name ?? i.name ?? 'Item'),
          qty: Number(i.qty) > 0 ? Number(i.qty) : 1,
          price: Number(i.price) || 0,
          variant: typeof i.variant === 'string' ? i.variant : 'full',
        }))
    : [];
  if (items.length === 0) return null;
  return {
    order_number: String(raw.order_number ?? ''),
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : undefined,
    restaurant_name: typeof raw.restaurant_name === 'string' ? raw.restaurant_name : undefined,
    restaurant_phone: typeof raw.restaurant_phone === 'string' ? raw.restaurant_phone : undefined,
    restaurant_fssai: typeof raw.restaurant_fssai === 'string' ? raw.restaurant_fssai : undefined,
    restaurant_upi: typeof raw.restaurant_upi === 'string' ? raw.restaurant_upi : undefined,
    restaurant_address: typeof raw.restaurant_address === 'string' ? raw.restaurant_address : undefined,
    restaurant_gstin: typeof raw.restaurant_gstin === 'string' ? raw.restaurant_gstin : undefined,
    restaurant_footer: typeof raw.restaurant_footer === 'string' ? raw.restaurant_footer : undefined,
    type: typeof raw.type === 'string' ? raw.type : 'dine-in',
    table_number: typeof raw.table_number === 'number' ? raw.table_number : null,
    customer_name: typeof raw.customer_name === 'string' ? raw.customer_name : undefined,
    customer_phone: typeof raw.customer_phone === 'string' ? raw.customer_phone : undefined,
    items,
    subtotal: Number(raw.subtotal) || 0,
    discount: Number(raw.discount) || 0,
    tax: Number(raw.tax) || 0,
    total: Number(raw.total) || 0,
    payment_method: typeof raw.payment_method === 'string' ? raw.payment_method : 'cash',
    created_at: typeof raw.created_at === 'string' ? raw.created_at : new Date().toISOString(),
  };
}

function safeBase64Decode(str: string): any {
  if (!str) return null;
  try {
    let cleaned = str.replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/');
    while (cleaned.length % 4 !== 0) {
      cleaned += '=';
    }
    const jsonStr = decodeURIComponent(escape(atob(cleaned)));
    return JSON.parse(jsonStr);
  } catch {
    try {
      const rawCleaned = str.replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/');
      const jsonStr = atob(rawCleaned);
      return JSON.parse(jsonStr);
    } catch {
      return null;
    }
  }
}

function ReceiptContent() {
  const searchParams = useSearchParams();
  const rawParamId = searchParams.get('id');
  const dataParam = searchParams.get('data');

  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  // Overlay the outlet's current details, so a change in Settings shows on bills already sent.
  useEffect(() => {
    const ownerId = receipt?.owner_id;
    if (!ownerId) return;
    let cancelled = false;
    getDoc(doc(db, 'public_outlets', ownerId))
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        const d = snap.data() as any;
        setReceipt((prev) => prev ? {
          ...prev,
          restaurant_name: d.name ?? prev.restaurant_name,
          restaurant_phone: d.phone ?? prev.restaurant_phone,
          restaurant_address: d.address ?? prev.restaurant_address,
          restaurant_fssai: d.fssai_no ?? prev.restaurant_fssai,
          restaurant_gstin: d.show_gstin_on_bill === false ? '' : (d.gstin ?? prev.restaurant_gstin),
          restaurant_upi: d.upi_id ?? prev.restaurant_upi,
          restaurant_footer: d.receipt_footer ?? prev.restaurant_footer,
        } : prev);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [receipt?.owner_id]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchReceipt() {
      setLoading(true);
      setError(false);

      let effectiveId = rawParamId || '';
      let effectiveData = dataParam || '';

      if (typeof window !== 'undefined') {
        const fullHref = window.location.href;

        if (!effectiveData && fullHref.includes('data=')) {
          try {
            const rawData = fullHref.split('data=')[1]?.split('&')[0];
            if (rawData) effectiveData = decodeURIComponent(rawData);
          } catch {}
        }

        if ((!effectiveId || effectiveId === '#') && fullHref.includes('id=')) {
          try {
            const rawId = fullHref.split('id=')[1]?.split('&')[0];
            if (rawId) effectiveId = decodeURIComponent(rawId);
          } catch {}
        }
      }

      const cleanId = effectiveId.replace(/^#/, '').trim();

      // Priority 1: Fetch directly from public Firestore 'receipts' collection by short receiptId
      if (cleanId) {
        try {
          const receiptDocRef = doc(db, 'receipts', cleanId);
          const docSnap = await getDoc(receiptDocRef);
          if (docSnap.exists() && isMounted) {
            const sanitized = sanitizeReceipt(docSnap.data());
            if (sanitized) {
              setReceipt(sanitized);
              setLoading(false);
              return;
            }
            // Malformed doc (missing/invalid items) — fall through to the other lookups below
            // instead of crashing the page by rendering it anyway.
          }
        } catch (err) {
          console.warn('Firestore receipts collection fetch notice:', err);
        }

        // There used to be a second lookup here reading straight from the 'orders' collection as
        // a fallback. It could never actually work for this page's real audience: an
        // unauthenticated guest's read never passes orders' isOwner()-only security rule, so it
        // always silently permission-denied and fell through — a fallback that never fires isn't
        // a fallback, it's dead code that looked like a safety net. The real gap it was papering
        // over: if the lightweight public 'receipts' doc write (in placeCurrentOrder / CartOverlay)
        // ever fails or is skipped, there is currently no way to recover this receipt — that would
        // need a server-side API route reading 'orders' with admin privileges, which doesn't exist
        // yet.
      }

      // Priority 2: Decode Base64 data parameter from URL if present
      if (effectiveData) {
        const decoded = safeBase64Decode(effectiveData);
        const sanitized = decoded ? sanitizeReceipt({
          ...decoded,
          order_number: decoded.order_number || `#${cleanId}`,
          restaurant_name: decoded.restaurant_name || RESTAURANT.name,
        }) : null;
        if (sanitized) {
          if (isMounted) {
            setReceipt(sanitized);
            setLoading(false);
          }
          return;
        }
      }

      if (isMounted) {
        setError(true);
        setLoading(false);
      }
    }

    fetchReceipt();

    return () => {
      isMounted = false;
    };
  }, [rawParamId, dataParam, searchParams]);

  // 1. LOADING STATE
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto" />
          <p className="text-gray-500 text-xs font-semibold">Loading your digital receipt...</p>
        </div>
      </div>
    );
  }

  // 2. ERROR / NOT FOUND STATE
  if (error || !receipt) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-sans">
        <div className="text-center max-w-sm bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
          <div className="text-5xl mb-3">🧾</div>
          <h1 className="text-lg font-bold text-gray-800 mb-1">Receipt Not Found</h1>
          <p className="text-gray-500 text-xs mb-5 leading-relaxed">
            Could not find digital receipt for Order #{rawParamId?.replace('#', '') || 'N/A'}. Please contact restaurant staff.
          </p>
          <a
            href={helpWhatsapp(receipt?.restaurant_phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-2xs"
          >
            📞 Contact Restaurant Helpdesk
          </a>
        </div>
      </div>
    );
  }

  const upiId = receipt.restaurant_upi || '';

  // Format Order Date & Time
  const orderDate = new Date(receipt.created_at);
  const dateStr = orderDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const timeStr = orderDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  // 3. RECEIPT UI (Mobile-First Premium Card)
  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4 font-sans text-xs flex justify-center">
      <div className="max-w-sm w-full space-y-4">
        
        {/* Receipt Card */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200">
          
          {/* Header: the outlet's own details */}
          <div className="bg-[#0F0F0F] px-6 pt-7 pb-6 text-center">
            <h1 className="text-white font-black text-xl leading-tight tracking-tight uppercase break-words">
              {receipt.restaurant_name}
            </h1>
            {receipt.restaurant_address && (
              <p className="text-gray-300 text-[11px] mt-1.5 leading-snug">{receipt.restaurant_address}</p>
            )}
            {receipt.restaurant_phone && (
              <p className="text-gray-300 text-[11px] mt-0.5">Ph: {receipt.restaurant_phone}</p>
            )}
            {receipt.restaurant_gstin && (
              <p className="text-gray-400 text-[10px] mt-0.5">GSTIN: {receipt.restaurant_gstin}</p>
            )}
          </div>

          {/* Order Info Strip */}
          <div className="bg-blue-600 px-6 py-3 flex justify-between items-center text-white">
            <div>
              <p className="text-blue-200 text-[10px] uppercase tracking-wider font-bold">
                Order Token
              </p>
              <p className="text-white font-black text-lg leading-none">
                #{receipt.order_number.replace('#', '')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-blue-200 text-[10px] font-medium">
                {dateStr}
              </p>
              <p className="text-white text-xs font-bold">
                {timeStr}
              </p>
            </div>
          </div>

          {/* Order Type & Customer */}
          <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-[10px] uppercase tracking-wider font-bold">
                Type:
              </span>
              <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full capitalize border border-blue-200">
                {receipt.type === 'dine-in' 
                  ? `🍽️ Table #${receipt.table_number || '1'}`
                  : receipt.type === 'takeaway'
                  ? '🥡 Takeaway'
                  : '🛵 Delivery'}
              </span>
            </div>

            {receipt.customer_name && receipt.customer_name !== 'Walk-in Guest' && (
              <div className="text-gray-700 font-semibold text-xs">
                👤 {receipt.customer_name}
              </div>
            )}
          </div>

          {/* Items List */}
          <div className="px-6 py-4">
            <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-3 font-bold">
              Order Items
            </p>
            
            <div className="space-y-2.5">
              {receipt.items.map((item, i) => (
                <div key={i} className="flex justify-between items-start py-1.5 border-b border-gray-50 last:border-0">
                  <div className="flex-1 pr-3">
                    <p className="text-gray-900 text-xs font-bold leading-tight">
                      {item.item_name}
                    </p>
                    <p className="text-gray-500 text-[11px] mt-0.5 font-medium">
                      {item.variant === 'half' ? '1 Person' : '2 Persons'} × {item.qty}
                    </p>
                  </div>
                  <p className="text-gray-900 text-xs font-extrabold whitespace-nowrap">
                    ₹{(item.price * item.qty).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bill Summary */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 space-y-1.5 text-xs">
            <div className="flex justify-between text-gray-600 font-medium">
              <span>Subtotal</span>
              <span className="text-gray-900 font-bold">₹{receipt.subtotal.toFixed(2)}</span>
            </div>
            
            {receipt.discount > 0 && (
              <div className="flex justify-between text-red-600 font-bold">
                <span>Special Discount</span>
                <span>-₹{receipt.discount.toFixed(2)}</span>
              </div>
            )}
            
            {receipt.tax > 0 && (
              <div className="flex justify-between text-gray-600 font-medium">
                <span>GST Tax</span>
                <span className="text-gray-900 font-bold">₹{receipt.tax.toFixed(2)}</span>
              </div>
            )}

            <div className="border-t border-dashed border-gray-300 mt-3 pt-3 flex justify-between items-center">
              <span className="text-gray-900 font-black text-sm uppercase">
                GRAND TOTAL
              </span>
              <span className="text-blue-600 font-black text-lg">
                ₹{receipt.total.toFixed(2)}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between pt-1 border-t border-gray-200">
              <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                Paid Via:
              </span>
              <span className="text-xs font-black text-gray-900 uppercase">
                {receipt.payment_method === 'due'
                  ? '📋 Credit (Due)'
                  : receipt.payment_method === 'upi'
                  ? '📱 UPI'
                  : receipt.payment_method === 'card'
                  ? '💳 Card'
                  : '💵 Cash'}
              </span>
            </div>
          </div>

          {/* UPI QR Code (Native Vector SVG + Full Uncropped Image Fallback) */}
          <div className="px-6 py-5 text-center border-t border-gray-100 bg-white space-y-3">
            {upiId && (<>
            <p className="text-xs font-black text-gray-900 uppercase tracking-wider">
              Scan to Pay via UPI
            </p>

            {/* Native Sharp Vector QR Code */}
            <div className="flex justify-center my-1">
              <div className="p-2 bg-white border-2 border-black rounded-xl shadow-xs inline-block">
                <QRCodeSVG
                  value={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(receipt.restaurant_name || RESTAURANT.name)}&am=${receipt.total.toFixed(2)}&cu=INR`}
                  size={165}
                  level="M"
                  fgColor="#000000"
                  bgColor="#FFFFFF"
                  includeMargin={false}
                />
              </div>
            </div>

            <p className="text-xs font-bold text-gray-900">
              UPI ID: <span className="text-blue-600 font-black">{upiId}</span>
            </p>
            <p className="text-[10px] font-medium text-gray-500">
              Accepts GPay, PhonePe, Paytm, BHIM & All Banking UPI Apps
            </p>
            </>)}

          </div>

          {/* Footer */}
          <div className="bg-[#0F0F0F] px-6 py-4 text-center">
            <p className="text-white text-xs font-bold">
              {receipt.restaurant_footer || `Thank you for visiting ${receipt.restaurant_name || 'us'}! 🙏`}
            </p>
            <p className="text-gray-400 text-[10px] mt-1 font-medium">
              {(receipt.restaurant_fssai) && <>FSSAI Reg No: {receipt.restaurant_fssai}</>}
            </p>
          </div>
        </div>

        {/* WhatsApp Help Button */}
        <div className="text-center pt-1">
          <a
            href={helpWhatsapp(receipt?.restaurant_phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 hover:text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <span>💬 Need assistance? WhatsApp Helpdesk</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function ReceiptPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-gray-500">Loading receipt...</div>}>
      <ReceiptContent />
    </Suspense>
  );
}
