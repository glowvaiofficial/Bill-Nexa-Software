"use client";

// The workspace shell: no left sidebar. A top command bar holds grouped menus, search (Ctrl K),
// alerts and the account; a floating dock keeps the daily screens one tap away; on phones the
// dock becomes a bottom tab bar and "All apps" opens a launcher grid, like a phone's app screen.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart2, Bell, Bike, CalendarDays, ChefHat, ChevronDown, CreditCard, FileText, Gift, Grid3X3, Home,
  LayoutGrid, LogOut, Megaphone, MessageCircle, Network, Package, Phone, QrCode, Receipt, RotateCcw,
  Search, Settings, ShieldAlert, ShoppingCart, Store, Timer, Truck, UserCog, Users, Users2, Utensils, Wallet,
  Warehouse, X, ClipboardList, ScrollText, Plus,
} from 'lucide-react';
import { outletName } from '@/lib/receiptOutlet';
import { liveAlerts } from '@/lib/liveAlerts';
import { useAppState } from '@/lib/store';
import { BrandMark } from '@/components/site/Site';
import { PlanBadge } from '@/components/billing/Billing';

interface Item { name: string; path: string; icon: React.ElementType; hint: string }
interface Group { key: string; label: string; items: Item[] }

function buildGroups(owner: boolean): Group[] {
  const groups: Group[] = [
    { key: 'ops', label: 'Operations', items: [
      { name: 'Place Order', path: '/place-order', icon: ShoppingCart, hint: 'Take a bill at the counter' },
      { name: 'Floor Plan', path: '/floor', icon: LayoutGrid, hint: 'Tables and their orders' },
      { name: 'Kitchen Display', path: '/kitchen', icon: ChefHat, hint: 'Live tickets for the kitchen' },
      { name: 'Ongoing Orders', path: '/ongoing-orders', icon: Timer, hint: 'Everything still open' },
      { name: 'Table QR', path: '/table-qr', icon: QrCode, hint: 'Guest ordering codes' },
      { name: 'Table Dashboard', path: '/admin/tables', icon: Utensils, hint: 'Set up your tables' },
    ] },
    { key: 'catalog', label: 'Catalog', items: [
      { name: 'Menu Dashboard', path: '/menu-dashboard', icon: Utensils, hint: 'Menus, categories, dishes' },
      { name: 'Items Stock', path: '/items-stock', icon: Store, hint: 'What is in stock' },
      { name: 'Retail Products', path: '/products', icon: Package, hint: 'Packaged goods and barcodes' },
      { name: 'Raw Materials', path: '/raw-materials', icon: Warehouse, hint: 'Ingredients and usage' },
      { name: 'Purchases & Suppliers', path: '/purchases', icon: Truck, hint: 'Buying and vendors' },
      { name: 'Returns & Refunds', path: '/returns', icon: RotateCcw, hint: 'Sales and purchase returns' },
      { name: 'Expiry Tracking', path: '/expiry', icon: CalendarDays, hint: 'Batches close to expiry' },
    ] },
    { key: 'money', label: 'Money', items: [
      { name: 'Cash Drawer', path: '/cash-drawer', icon: Wallet, hint: 'Shifts and cash in hand' },
      { name: 'Expenses', path: '/expenses', icon: Receipt, hint: 'Where money went' },
      { name: 'Due & Customers', path: '/due-customers', icon: Users, hint: 'Credit and regulars' },
    ] },
    { key: 'people', label: 'People', items: [
      { name: 'Employees', path: '/employees', icon: Users2, hint: 'Team and attendance' },
      { name: 'Staff Access', path: '/staff-access', icon: UserCog, hint: 'Roles and PINs' },
    ] },
    { key: 'reports', label: 'Reports', items: [
      { name: 'Sales Reports', path: '/sales-reports', icon: BarChart2, hint: 'Revenue and trends' },
      { name: 'Order History', path: '/order-history', icon: ClipboardList, hint: 'Every bill, searchable' },
      { name: 'Z-Report', path: '/z-report', icon: FileText, hint: 'End-of-day summary' },
    ] },
    { key: 'grow', label: 'Growth', items: [
      { name: 'Offers & Coupons', path: '/marketing', icon: Megaphone, hint: 'Discounts that bring people back' },
      { name: 'Zomato & Swiggy', path: '/aggregators', icon: Bike, hint: 'Delivery partner orders' },
      { name: 'Loyalty Points', path: '/loyalty', icon: Gift, hint: 'Reward regulars' },
      { name: 'WhatsApp Campaigns', path: '/campaigns', icon: MessageCircle, hint: 'Message your customers' },
      { name: 'Multiple Branches', path: '/branches', icon: Network, hint: 'Run more than one outlet' },
    ] },
  ];
  if (owner) {
    groups.push({ key: 'security', label: 'Security', items: [
      { name: 'Theft Control', path: '/theft-control', icon: ShieldAlert, hint: 'Voids, discounts, alerts' },
      { name: 'Audit Log', path: '/staff-access?tab=audit', icon: ScrollText, hint: 'Who did what' },
    ] });
  }
  return groups;
}

const DOCK: Item[] = [
  { name: 'Home', path: '/dashboard', icon: Home, hint: '' },
  { name: 'POS', path: '/place-order', icon: ShoppingCart, hint: '' },
  { name: 'Floor', path: '/floor', icon: LayoutGrid, hint: '' },
  { name: 'Kitchen', path: '/kitchen', icon: ChefHat, hint: '' },
  { name: 'Orders', path: '/ongoing-orders', icon: Timer, hint: '' },
];

export const Deck: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { currentUser, userProfile, logoutUser, activeStaff, products, rawMaterials, batches, orders, shiftLogs } = useAppState();
  const owner = !activeStaff || activeStaff.role === 'owner';
  const groups = useMemo(() => buildGroups(owner), [owner]);
  const all = useMemo(() => groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label }))), [groups]);

  const alertCount = useMemo(() => liveAlerts({
    products, rawMaterials, batches, orders, shiftLogs,
    expiryWarnDays: userProfile?.expiry_warn_days,
    pendingAlertMinutes: userProfile?.pending_alert_minutes,
  }).length, [products, rawMaterials, batches, orders, shiftLogs, userProfile]);
  const badge = alertCount > 99 ? '99+' : String(alertCount);

  const [open, setOpen] = useState<string | null>(null); // a group key, 'account', or null
  const [palette, setPalette] = useState(false);
  const [launcher, setLauncher] = useState(false);
  const [query, setQuery] = useState('');
  const barRef = useRef<HTMLDivElement>(null);

  // Close menus on navigation, outside click and Escape; Ctrl/Cmd+K opens search.
  useEffect(() => { setOpen(null); setLauncher(false); setPalette(false); }, [pathname]);
  useEffect(() => {
    const down = (e: MouseEvent) => { if (barRef.current && !barRef.current.contains(e.target as Node)) setOpen(null); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(null); setPalette(false); setLauncher(false); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setQuery(''); setPalette(true); }
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? all.filter((i) => i.name.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)) : all;
    return list.slice(0, 9);
  }, [all, query]);

  const here = (path: string) => pathname === path.split('?')[0];
  const groupActive = (g: Group) => g.items.some((i) => here(i.path));
  const name = outletName(userProfile) || 'Set your restaurant name';
  const initial = (userProfile?.owner_name || currentUser?.displayName || 'O')[0].toUpperCase();
  const signOut = async () => {
    await logoutUser();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload after logout clears app state
    window.location.href = '/login';
  };
  const onPos = pathname === '/place-order';

  return (
    <>
      {/* ───────── Top command bar ───────── */}
      <header ref={barRef} className="sticky top-0 z-40 bg-nx-ink text-white border-b-[1.5px] border-nx-ink">
        <div className="h-14 px-3 lg:px-5 flex items-center gap-2">
          <Link href="/dashboard" className="flex items-center gap-2.5 shrink-0 min-w-0 pr-2" aria-label="Dashboard">
            <BrandMark size={30} />
            <span className="hidden sm:block font-head font-bold text-[15px] tracking-tight truncate max-w-[180px]">{name}</span>
          </Link>

          {/* Grouped menus (desktop) */}
          <nav className="hidden lg:flex items-center gap-0.5 ml-2" aria-label="Workspace">
            {groups.map((g) => {
              const active = groupActive(g);
              const isOpen = open === g.key;
              return (
                <div key={g.key} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : g.key)}
                    aria-expanded={isOpen}
                    className={`h-14 px-3 flex items-center gap-1 text-[13px] font-semibold border-b-[3px] transition-colors ${
                      active ? 'border-nx-gold text-white' : isOpen ? 'border-white/30 text-white' : 'border-transparent text-white/70 hover:text-white'
                    }`}
                  >
                    {g.label}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="absolute left-0 top-full mt-0 w-[460px] max-w-[90vw] bg-white text-nx-ink border-[1.5px] border-nx-ink rounded-b-2xl shadow-[4px_4px_0_#0B1026] p-2 grid grid-cols-2 gap-1">
                      {g.items.map((i) => {
                        const Icon = i.icon;
                        const on = here(i.path);
                        return (
                          <Link
                            key={i.path}
                            href={i.path}
                            className={`flex items-start gap-3 rounded-xl p-2.5 transition-colors ${on ? 'bg-nx-blue-tint' : 'hover:bg-nx-canvas'}`}
                          >
                            <span className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${on ? 'bg-nx-blue text-white' : 'bg-nx-ink text-nx-gold'}`}>
                              <Icon className="w-4 h-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[13px] font-bold leading-tight">{i.name}</span>
                              <span className="block text-[11px] text-gray-500 leading-snug mt-0.5">{i.hint}</span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex-1" />

          {/* Search */}
          <button
            type="button"
            onClick={() => { setQuery(''); setPalette(true); }}
            className="hidden md:flex items-center gap-2 h-9 pl-3 pr-2 rounded-lg bg-white/10 hover:bg-white/15 text-white/70 text-[13px] min-w-[190px] transition-colors"
          >
            <Search className="w-4 h-4" />
            <span className="flex-1 text-left">Jump to…</span>
            <kbd className="text-[10px] font-bold bg-white/10 rounded px-1.5 py-0.5">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => { setQuery(''); setPalette(true); }} className="md:hidden w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center" aria-label="Search">
            <Search className="w-5 h-5" />
          </button>

          <Link href="/place-order" className="hidden sm:flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-nx-gold text-nx-ink text-[13px] font-extrabold hover:brightness-95 transition">
            <Plus className="w-4 h-4" /> New bill
          </Link>

          {/* Alerts */}
          <Link href="/notifications" className="relative w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center" aria-label="Notifications">
            <Bell className="w-5 h-5" />
            {alertCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-nx-gold text-nx-ink text-[10px] font-extrabold flex items-center justify-center">{badge}</span>
            )}
          </Link>

          {/* Account */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen(open === 'account' ? null : 'account')}
              aria-expanded={open === 'account'}
              className="w-9 h-9 rounded-lg overflow-hidden bg-nx-gold text-nx-ink font-extrabold text-sm flex items-center justify-center ring-2 ring-white/20 hover:ring-white/50 transition"
              aria-label="Account"
            >
              {currentUser?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element -- user-supplied remote photo URL
                <img src={currentUser.photoURL} alt="" className="w-full h-full object-cover" />
              ) : initial}
            </button>
            {open === 'account' && (
              <div className="absolute right-0 top-full mt-2 w-[290px] bg-white text-nx-ink border-[1.5px] border-nx-ink rounded-2xl shadow-[4px_4px_0_#0B1026] p-3 space-y-2">
                <div className="px-1">
                  <div className="font-head font-bold text-[15px] truncate">{name}</div>
                  <div className="text-xs text-gray-500 truncate">{userProfile?.owner_name || currentUser?.email}</div>
                </div>
                <div className="[&>div]:mx-0 [&>div]:mt-0"><PlanBadge /></div>
                <div className="border-t border-gray-100 pt-1 space-y-0.5">
                  {[
                    { n: 'Restaurant settings', p: '/settings', I: Settings },
                    { n: 'Billing plan', p: '/billing', I: CreditCard },
                    { n: 'Contact Bill Nexa', p: '/contact', I: Phone },
                  ].map(({ n, p, I }) => (
                    <Link key={p} href={p} className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] font-semibold hover:bg-nx-canvas">
                      <I className="w-4 h-4 text-nx-blue" /> {n}
                    </Link>
                  ))}
                  <button type="button" onClick={signOut} className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer">
                    <LogOut className="w-4 h-4" /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ───────── Page ───────── */}
      {children}

      {/* ───────── Floating dock (desktop) ───────── */}
      {!onPos && (
        <nav className="hidden lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-30 items-center gap-1 p-1.5 rounded-2xl bg-nx-ink border-[1.5px] border-white/10 shadow-[0_10px_30px_rgba(11,16,38,0.35)]" aria-label="Quick access">
          {DOCK.map((d) => {
            const Icon = d.icon;
            const on = here(d.path);
            return (
              <Link key={d.path} href={d.path} className={`flex items-center gap-2 h-10 px-3.5 rounded-xl text-[13px] font-bold transition-colors ${on ? 'bg-nx-blue text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
                <Icon className={`w-4 h-4 ${on ? 'text-nx-gold' : ''}`} /> {d.name}
              </Link>
            );
          })}
        </nav>
      )}

      {/* ───────── Bottom tab bar (phone) ───────── */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-nx-ink text-white border-t-[1.5px] border-nx-ink pb-[env(safe-area-inset-bottom)]" aria-label="Quick access">
        <div className="grid grid-cols-5 items-end px-1">
          {[DOCK[0], DOCK[2], null, DOCK[3]].map((d, idx) => {
            if (!d) {
              return (
                <Link key="pos" href="/place-order" className="flex flex-col items-center -mt-5" aria-label="Place order">
                  <span className={`w-14 h-14 rounded-2xl flex items-center justify-center border-[1.5px] border-nx-ink shadow-[3px_3px_0_#3347FF] bg-nx-gold text-nx-ink ${onPos ? 'ring-2 ring-white' : ''}`}>
                    <ShoppingCart className="w-6 h-6" />
                  </span>
                  <span className="text-[10px] font-bold mt-1 mb-1.5 text-white/80">POS</span>
                </Link>
              );
            }
            const Icon = d.icon;
            const on = here(d.path);
            return (
              <Link key={idx} href={d.path} className={`flex flex-col items-center gap-1 py-2 ${on ? 'text-nx-gold' : 'text-white/60'}`}>
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold">{d.name}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setLauncher(true)} className="flex flex-col items-center gap-1 py-2 text-white/60 cursor-pointer">
            <Grid3X3 className="w-5 h-5" />
            <span className="text-[10px] font-bold">All apps</span>
          </button>
        </div>
      </nav>

      {/* ───────── Launcher (phone app grid) ───────── */}
      {launcher && (
        <div className="lg:hidden fixed inset-0 z-50 bg-nx-ink text-white flex flex-col">
          <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandMark size={28} />
              <span className="font-head font-bold truncate">{name}</span>
            </div>
            <button type="button" onClick={() => setLauncher(false)} className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-10">
            <div className="mt-3 [&>div]:mx-0 [&>div]:mt-0"><PlanBadge /></div>
            {groups.map((g) => (
              <section key={g.key} className="mt-6">
                <h2 className="text-[11px] font-bold tracking-widest uppercase text-white/45 mb-3">{g.label}</h2>
                <div className="grid grid-cols-3 gap-x-2 gap-y-5">
                  {g.items.map((i) => {
                    const Icon = i.icon;
                    const on = here(i.path);
                    return (
                      <Link key={i.path} href={i.path} className="flex flex-col items-center gap-2 text-center">
                        <span className={`w-14 h-14 rounded-2xl flex items-center justify-center ${on ? 'bg-nx-blue text-nx-gold' : 'bg-white/10 text-white'}`}>
                          <Icon className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-semibold leading-tight text-white/85">{i.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
            <section className="mt-6">
              <h2 className="text-[11px] font-bold tracking-widest uppercase text-white/45 mb-3">Account</h2>
              <div className="grid grid-cols-3 gap-x-2 gap-y-5">
                {[
                  { n: 'Alerts', p: '/notifications', I: Bell },
                  { n: 'Settings', p: '/settings', I: Settings },
                  { n: 'Billing', p: '/billing', I: CreditCard },
                  { n: 'Contact', p: '/contact', I: Phone },
                ].map(({ n, p, I }) => (
                  <Link key={p} href={p} className="flex flex-col items-center gap-2 text-center">
                    <span className="relative w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center"><I className="w-6 h-6" />
                      {p === '/notifications' && alertCount > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-nx-gold text-nx-ink text-[10px] font-extrabold flex items-center justify-center">{badge}</span>}
                    </span>
                    <span className="text-[11px] font-semibold text-white/85">{n}</span>
                  </Link>
                ))}
                <button type="button" onClick={signOut} className="flex flex-col items-center gap-2 text-center cursor-pointer">
                  <span className="w-14 h-14 rounded-2xl bg-red-500/20 text-red-300 flex items-center justify-center"><LogOut className="w-6 h-6" /></span>
                  <span className="text-[11px] font-semibold text-red-300">Sign out</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ───────── Search palette ───────── */}
      {palette && (
        <div className="fixed inset-0 z-50 bg-nx-ink/60 backdrop-blur-[2px] flex items-start justify-center p-4 pt-[12vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) setPalette(false); }}>
          <div className="w-full max-w-lg bg-white text-nx-ink border-[1.5px] border-nx-ink rounded-2xl shadow-[5px_5px_0_#0B1026] overflow-hidden">
            <div className="flex items-center gap-3 px-4 h-14 border-b border-gray-100">
              <Search className="w-4 h-4 text-gray-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && matches[0]) { router.push(matches[0].path); } }}
                placeholder="Jump to a screen: orders, stock, reports…"
                className="flex-1 outline-none bg-transparent text-[15px] !shadow-none !border-0"
              />
              <kbd className="text-[10px] font-bold bg-gray-100 rounded px-1.5 py-0.5 text-gray-500">Esc</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-1.5">
              {matches.length === 0 && <li className="px-3 py-6 text-center text-sm text-gray-500">Nothing matches &ldquo;{query}&rdquo;.</li>}
              {matches.map((i, n) => {
                const Icon = i.icon;
                return (
                  <li key={i.path}>
                    <Link href={i.path} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl ${n === 0 ? 'bg-nx-blue-tint' : 'hover:bg-nx-canvas'}`}>
                      <span className="w-8 h-8 rounded-lg bg-nx-ink text-nx-gold flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-bold">{i.name}</span>
                        <span className="block text-[11px] text-gray-500 truncate">{i.hint}</span>
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{i.group}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
};
