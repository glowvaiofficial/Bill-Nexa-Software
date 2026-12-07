"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { db, getDoc, doc } from '@/lib/firebase';
import { useTableSession } from '@/lib/useTableSession';
import { fetchPublicMenu } from '@/lib/publicMenu';
import { MenuItem, MenuCategory } from '@/types';
import { WelcomeScreen } from '@/components/table/WelcomeScreen';
import { TableInUse } from '@/components/table/TableInUse';
import { MenuView, TableCartLine } from '@/components/table/MenuView';
import { VariantSheet } from '@/components/table/VariantSheet';
import { CartScreen } from '@/components/table/CartScreen';
import { OrderConfirmed } from '@/components/table/OrderConfirmed';
import { Toast } from '@/components/ui/Toast';


export default function CustomerTableEntryPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTableNumber = (params.tableNumber as string) || '1';
  const tableNumber = rawTableNumber.replace(/^table-?/i, '');
  // Which outlet this QR code belongs to — every table_sessions / menu lookup is scoped by this
  // id so two different restaurants' "Table 3" never collide in the same collections. A link
  // missing this param used to silently fall back to a hardcoded literal owner id ("hfc") —
  // confirmed against production to not be a real outlet, so it only ever produced a confusing
  // empty menu, but silently guessing an owner id for a guest-facing page is the wrong shape of
  // bug to leave in place even when today's blast radius is small. Missing now means missing.
  const restaurantIdParam = searchParams.get('r');
  const restaurantId = restaurantIdParam || '';
  const trackLinkSuffix = `?r=${encodeURIComponent(restaurantId)}`;

  const [viewState, setViewState] = useState<'checking' | 'available' | 'your_session' | 'locked' | 'ordering' | 'cart' | 'confirmed'>('checking');
  const [sessionData, setSessionData] = useState<any>(null);
  const [sessionToken, setSessionToken] = useState<string>('');

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoaded, setMenuLoaded] = useState(false);

  const [cart, setCart] = useState<TableCartLine[]>([]);
  const [selectedVariantItem, setSelectedVariantItem] = useState<MenuItem | null>(null);

  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [confirmedRoundNumber, setConfirmedRoundNumber] = useState(1);
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  // Every API call below used to only console.error on failure — a guest tapping "Place Order"
  // during a server hiccup saw nothing happen at all, with no way to tell a real failure from a
  // slow network, and no way to know whether retrying would double their order.
  const [errorMessage, setErrorMessage] = useState('');

  // The outlet's own name, shown on the welcome, menu and table screens.
  const [outletName, setOutletName] = useState('');
  useEffect(() => {
    if (!restaurantId) return;
    getDoc(doc(db, 'public_outlets', restaurantId))
      .then((snap) => setOutletName(snap.exists() ? String((snap.data() as any).name || '') : ''))
      .catch(() => setOutletName(''));
  }, [restaurantId]);

  // 1. Load this outlet's own Categories & Menu Items from Firestore (owner_id-scoped —
  // falls back to the FALLBACK_* constants above if this outlet hasn't synced a cloud menu).
  useEffect(() => {
    if (!restaurantId) { setMenuLoaded(true); return; }
    async function loadMenu() {
      try {
        const menu = await fetchPublicMenu(restaurantId);
        if (!menu.ordersOpen) setErrorMessage('This restaurant is not taking orders right now. Please ask the staff for help.');
        if (menu.categories.length > 0) {
          const cloudCats = menu.categories as unknown as MenuCategory[];
          cloudCats.sort((a, b) => a.sort_order - b.sort_order);
          setCategories(cloudCats);
        }
        if (menu.items.length > 0) {
          setMenuItems(menu.items as unknown as MenuItem[]);
        }
        setMenuLoaded(true);
      } catch (e) {
        console.warn('Firestore public menu load notice:', e);
        setMenuLoaded(true);
      }
    }
    loadMenu();
  }, [restaurantId]);

  // 2. Session Check on Mount
  useEffect(() => {
    if (!restaurantId) { setViewState('available'); return; }
    async function checkLock() {
      try {
        const storedToken = typeof window !== 'undefined' ? sessionStorage.getItem(`hfc_table_token_${tableNumber}`) || '' : '';
        setSessionToken(storedToken);

        const res = await fetch('/api/table/check-lock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tableNumber,
            restaurantId,
            sessionToken: storedToken,
          }),
        });

        const data = await res.json();

        if (data.status === 'your_session' && data.session) {
          setSessionData(data.session);
          setViewState('ordering');
        } else if (data.status === 'locked') {
          setViewState('locked');
        } else {
          setViewState('available');
        }
      } catch (err) {
        console.error('Check lock error:', err);
        setViewState('available');
      }
    }

    checkLock();
  }, [tableNumber, restaurantId]);

  // 3. Keep the session up to date. The server returns it only to the guest whose token matches (see lib/useTableSession.ts).
  useTableSession({
    restaurantId,
    tableNumber,
    sessionToken,
    enabled: viewState !== 'checking' && viewState !== 'available' && viewState !== 'locked',
    onSession: (data) => setSessionData(data),
    onEnded: () => {
      // The restaurant released the table (or another guest has it now).
      sessionStorage.removeItem(`hfc_table_token_${tableNumber}`);
      setSessionToken('');
      // A guest's in-progress, not-yet-submitted cart used to vanish the instant the table was released, with no indication
      // anything happened; this at least tells them why.
      setCart((prev) => {
        if (prev.length > 0) setErrorMessage('Your table session was ended by the restaurant, so your cart was cleared.');
        return [];
      });
      setViewState('available');
    },
  });

  // Handle Start Ordering (Welcome Screen CTA)
  const handleStartOrdering = async (customerCount: number) => {
    setIsCreatingSession(true);
    try {
      const res = await fetch('/api/table/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          restaurantId,
          customerCount,
        }),
      });

      const data = await res.json();

      if (data.success && data.sessionToken) {
        sessionStorage.setItem(`hfc_table_token_${tableNumber}`, data.sessionToken);
        setSessionToken(data.sessionToken);
        setViewState('ordering');
      } else if (res.status === 409) {
        setViewState('locked');
      } else {
        setErrorMessage(data.error || 'Could not start your order. Please try again.');
      }
    } catch (err) {
      console.error('Create session error:', err);
      setErrorMessage('Could not reach the restaurant. Check your connection and try again.');
    } finally {
      setIsCreatingSession(false);
    }
  };

  // Cart Management Functions
  const handleAddToCart = (item: MenuItem, variant: 'full' | 'half' = 'full', variantLabel?: string) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex((c) => c.item.id === item.id && c.variant === variant);
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx].qty += 1;
        return next;
      }
      return [...prev, { item, qty: 1, variant, variantLabel: variantLabel || (variant === 'half' ? '1 Person' : '2 Persons') }];
    });
  };

  const handleUpdateCartQty = (itemId: string, variant: 'full' | 'half', delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.item.id === itemId && c.variant === variant) {
            const newQty = c.qty + delta;
            return newQty > 0 ? { ...c, qty: newQty } : null;
          }
          return c;
        })
        .filter(Boolean) as TableCartLine[]
    );
  };

  const handleRemoveItem = (itemId: string, variant: 'full' | 'half') => {
    setCart((prev) => prev.filter((c) => !(c.item.id === itemId && c.variant === variant)));
  };

  // Place Order Round
  const handlePlaceOrderRound = async (notes: string) => {
    if (cart.length === 0) return;
    setIsPlacingOrder(true);

    try {
      const payloadItems = cart.map((c) => ({
        item_id: c.item.id,
        item_name: `${c.item.name} (${c.variantLabel || (c.variant === 'half' ? '1 Person' : '2 Persons')})`,
        variant: c.variant,
        price: c.variant === 'half' && c.item.half_price != null ? c.item.half_price : c.item.price,
        qty: c.qty,
        notes: c.notes || '',
      }));

      const res = await fetch('/api/table/add-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          restaurantId,
          sessionToken,
          items: payloadItems,
          notes,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setCart([]);
        setConfirmedRoundNumber(data.roundNumber || 1);
        setConfirmedTotal(data.newTotal || 0);
        setViewState('confirmed');
      } else {
        // Cart is deliberately left untouched here — the order did not go through, so nothing
        // the guest built should disappear. They can see the error and decide whether to retry.
        setErrorMessage(data.error || 'Could not place your order. Please try again.');
      }
    } catch (err) {
      console.error('Place order error:', err);
      setErrorMessage('Could not reach the restaurant. Check your connection and try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // Request Final Bill & Pay
  const handleRequestBill = async () => {
    try {
      const res = await fetch('/api/table/request-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          restaurantId,
          sessionToken,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        // A second tap on a bill that is already requested just carries on to the tracker.
        if (res.status === 409 && data.error === 'Bill already requested') {
          router.push(`/table/${tableNumber}/track${trackLinkSuffix}`);
          return;
        }
        setErrorMessage(data.error || 'Could not request the bill. Please try again or ask staff directly.');
        return;
      }
      router.push(`/table/${tableNumber}/track${trackLinkSuffix}`);
    } catch (err) {
      console.error('Request bill error:', err);
      setErrorMessage('Could not reach the restaurant. Check your connection and try again.');
    }
  };

  // 0. Invalid link — the QR code didn't carry a restaurant id at all. Shown before the
  // "checking" spinner so this never silently guesses which restaurant to order from.
  if (!restaurantId) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8 text-center font-sans">
        <p className="text-sm text-gray-600">This QR code is missing or outdated. Please ask the staff for a new one, or scan the code on your table again.</p>
      </div>
    );
  }

  // 1. Loading Checking Screen
  if (viewState === 'checking') {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto font-sans">
        <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-blue-600 mb-3" />
        <p className="text-xs text-gray-500 font-bold">Verifying table session...</p>
      </div>
    );
  }

  // 2. Table Locked Screen
  if (viewState === 'locked') {
    return <TableInUse tableNumber={tableNumber} restaurantName={outletName || undefined} />;
  }

  // 3. Welcome Screen (Fresh Table)
  if (viewState === 'available') {
    return (
      <>
        <WelcomeScreen
          tableNumber={tableNumber}
          restaurantName={outletName || undefined}
          onStartOrdering={handleStartOrdering}
          isLoading={isCreatingSession}
        />
        {errorMessage && <Toast message={errorMessage} onClose={() => setErrorMessage('')} />}
      </>
    );
  }

  // 4. Order Confirmed Screen
  if (viewState === 'confirmed') {
    return (
      <OrderConfirmed
        tableNumber={tableNumber}
        roundNumber={confirmedRoundNumber}
        newTotal={confirmedTotal}
        onOrderMore={() => setViewState('ordering')}
        onTrackBill={() => router.push(`/table/${tableNumber}/track${trackLinkSuffix}`)}
      />
    );
  }

  // 5. Cart Review Screen
  if (viewState === 'cart') {
    return (
      <>
        <CartScreen
          tableNumber={tableNumber}
          cart={cart}
          previousRounds={sessionData?.orders || []}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveItem}
          onBackToMenu={() => setViewState('ordering')}
          onPlaceOrder={handlePlaceOrderRound}
          onRequestBill={handleRequestBill}
          isPlacingOrder={isPlacingOrder}
        />
        {errorMessage && <Toast message={errorMessage} onClose={() => setErrorMessage('')} />}
      </>
    );
  }

  // 6. Default: Menu Browsing View
  if (menuLoaded && menuItems.length === 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8 text-center font-sans">
        <p className="text-sm text-gray-600">This restaurant has not added its menu yet. Please ask the staff to take your order.</p>
      </div>
    );
  }

  return (
    <>
      <MenuView
        tableNumber={tableNumber}
        restaurantName={outletName || undefined}
        categories={categories}
        items={menuItems}
        cart={cart}
        onAddToCart={handleAddToCart}
        onUpdateQty={handleUpdateCartQty}
        onOpenVariantSheet={(item) => setSelectedVariantItem(item)}
        onViewCart={() => setViewState('cart')}
        onTrackBill={() => router.push(`/table/${tableNumber}/track${trackLinkSuffix}`)}
        runningTotal={sessionData?.grand_total || sessionData?.subtotal || 0}
      />

      <VariantSheet
        item={selectedVariantItem}
        onClose={() => setSelectedVariantItem(null)}
        onSelectVariant={(item, variant, label) => {
          handleAddToCart(item, variant, label);
          setSelectedVariantItem(null);
        }}
      />
    </>
  );
}
