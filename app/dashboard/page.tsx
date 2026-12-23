"use client";

import { outletName } from '@/lib/receiptOutlet';
import { profileCompletion } from '@/lib/outletProfile';

import React, { useState, useEffect } from 'react';
import { useAppState } from '@/lib/store';
import {
  TrendingUp, 
  ShoppingCart, 
  Utensils, 
  Plus, 
  ArrowRight, 
  Wallet, 
  Receipt,
  AlertTriangle,
  RefreshCw,
  ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Roll } from '@/components/layout/Depth';
import { Floor3D } from '@/components/table/Floor3D';
import { useTableStatus } from '@/components/table/useTableStatus';

const toDateKey = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export default function DashboardPage() {
  const { orders, rawMaterials, tables, cashDrawer, expenses, openingBalances, userProfile, dataOwnerId, setCartTableId, setCartOrderType } = useAppState();
  const router = useRouter();
  const { statusOf, totalOf } = useTableStatus(dataOwnerId);

  const [dateMode, setDateMode] = useState<'day' | 'month' | 'year'>('day');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(300); // 5 minutes in seconds

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (countdown === 0) {
      handleRefresh();
    }
  }, [countdown]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setCountdown(300);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const completion = profileCompletion(userProfile);

  // Metrics — this card is explicitly labeled "TODAY'S REVENUE" / "TOTAL ORDERS" etc, but used to
  // read straight from the full, all-time `orders`/`cashDrawer`/`expenses` arrays with no date
  // filtering at all. A restaurant open for months would see cumulative lifetime totals labeled
  // as today's — a real restaurant owner could make decisions off a number that's simply false.
  // The Day/Month/Year toggle above was also purely decorative (switched state, filtered nothing).
  // All of this is now scoped to the real current date and the selected period.
  const now = new Date();
  const periodOrders = orders.filter((o) => {
    const d = new Date(o.created_at);
    if (isNaN(d.getTime())) return false;
    if (dateMode === 'day') return toDateKey(d) === toDateKey(now);
    if (dateMode === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    return d.getFullYear() === now.getFullYear();
  });
  const periodRevenue = periodOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  // Active kitchen orders is a live "right now" operational indicator, not a historical one — it
  // stays scoped to the full order list regardless of which date range is selected above it.
  const pendingOrders = orders.filter((o) => o.status === 'pending' || o.status === 'cooking');
  const occupiedTables = tables.filter((t) => statusOf(t) !== 'free').length;
  const openTable = (t: { id: string }) => {
    setCartOrderType('dine-in');
    setCartTableId(t.id);
    router.push('/place-order');
  };

  // Real day-over-day comparison instead of a hardcoded "+12.4% vs yesterday" that was shown no
  // matter what the real numbers were. Only shown in Day mode, where "yesterday" is a meaningful
  // comparison; Month/Year modes just don't show a comparison rather than fabricate one.
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayRevenue = orders
    .filter((o) => { const d = new Date(o.created_at); return toDateKey(d) === toDateKey(yesterday) && d <= yesterday; }) // up to this time of day
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const revenueChangePct = yesterdayRevenue > 0 ? Math.round(((periodRevenue - yesterdayRevenue) / yesterdayRevenue) * 100) : null;

  const periodLabel = dateMode === 'day'
    ? now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : dateMode === 'month'
    ? now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : String(now.getFullYear());

  const lowStockMaterials = rawMaterials.filter((rm) => rm.quantity <= rm.min_threshold);

  // Cash drawer metrics — scoped to today specifically (a shift's cash float/in/out is always a
  // single day's concern, regardless of the Day/Month/Year toggle above), and the opening float
  // now reads the same per-date value the cash-drawer page actually persists, instead of a
  // hardcoded 0 that made every day's closing balance wrong by the real opening amount.
  const todayKey = toDateKey(now);
  const openingFloat = openingBalances[todayKey] ?? 0;
  const todayCashEntries = cashDrawer.filter((c) => toDateKey(new Date(c.date)) === todayKey);
  const cashIn = todayCashEntries.filter(c => c.type === 'in').reduce((sum, c) => sum + c.amount, 0);
  const cashOut = todayCashEntries.filter(c => c.type === 'out').reduce((sum, c) => sum + c.amount, 0);
  const closingBalance = openingFloat + cashIn - cashOut;

  // Expenses breakdown — scoped to the same selected period as revenue above.
  const periodExpenses = expenses.filter((e) => {
    const d = new Date(e.date);
    if (isNaN(d.getTime())) return false;
    if (dateMode === 'day') return toDateKey(d) === toDateKey(now);
    if (dateMode === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    return d.getFullYear() === now.getFullYear();
  });
  const totalExpensesAmount = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
  const rawMatExp = periodExpenses.filter(e => e.category === 'Raw Materials').reduce((sum, e) => sum + e.amount, 0);
  const employeeExp = periodExpenses.filter(e => e.category === 'Staff Expenses' || e.category === 'Utilities').reduce((sum, e) => sum + e.amount, 0);
  const regularExp = periodExpenses.filter(e => e.category === 'Supplies' || e.category === 'Maintenance').reduce((sum, e) => sum + e.amount, 0);

  // Business summary
  const estProfit = periodRevenue - totalExpensesAmount;
  const averageBill = periodOrders.length > 0 ? Math.round(periodRevenue / periodOrders.length) : 0;

  // Sales columns: by hour for a day, by date for a month, by month for a year. Real bills only.
  const slot = (d: Date) => (dateMode === 'day' ? d.getHours() : dateMode === 'month' ? d.getDate() : d.getMonth());
  const sums = new Map<number, number>();
  periodOrders.forEach((o) => { const k = slot(new Date(o.created_at)); sums.set(k, (sums.get(k) || 0) + (Number(o.total) || 0)); });
  const nowSlot = slot(now);
  const used = [...sums.keys()];
  const from = dateMode === 'day' ? Math.min(10, nowSlot, ...used) : dateMode === 'month' ? 1 : 0;
  const to = dateMode === 'day' ? Math.max(nowSlot, ...used) : nowSlot;
  const slotLabel = (k: number) => (dateMode === 'day' ? `${k % 12 || 12}${k < 12 ? 'am' : 'pm'}` : dateMode === 'month' ? String(k) : new Date(2026, k, 1).toLocaleDateString('en-IN', { month: 'short' }));
  const columns = Array.from({ length: Math.max(1, to - from + 1) }, (_, i) => ({ k: from + i, sum: sums.get(from + i) || 0 }));
  const peak = Math.max(1, ...columns.map((c) => c.sum));
  const best = columns.reduce((a, b) => (b.sum > a.sum ? b : a), columns[0]);
  const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">

      {/* 1. The outlet, the period, and the one thing you come here to do */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-nx-ink">{outletName(userProfile) || 'Set your restaurant name'}</h1>
          <p className="mt-1 text-sm text-gray-600">{periodLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-[#D3D9EE] p-1" role="group" aria-label="Period">
            {(['day', 'month', 'year'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={dateMode === mode}
                onClick={() => setDateMode(mode)}
                className={`rounded-lg px-4 py-2 text-[13px] font-bold capitalize cursor-pointer ${dateMode === mode ? 'bg-white text-nx-ink shadow-[0_3px_0_#AEB8DB]' : 'text-gray-600 hover:text-nx-ink'}`}
              >
                {mode}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            title={`Refreshes by itself in ${formatCountdown(countdown)}`}
            aria-label="Refresh now"
            className="flex h-10 items-center gap-2 rounded-xl border border-transparent bg-white px-3 text-[13px] font-semibold text-gray-600 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {formatCountdown(countdown)}
          </button>
          <Link href="/place-order" className="inline-flex h-11 items-center gap-2 rounded-xl bg-nx-blue px-5 text-sm text-white">
            <Plus className="h-4 w-4" strokeWidth={3} /> New bill
          </Link>
        </div>
      </div>

      {completion.percent < 100 && (
        <div className="bg-white border border-blue-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-black text-nx-ink">Complete your profile — {completion.percent}% done</p>
              <p className="text-xs text-gray-500">Your bills, KOTs and public ordering page use these details. Fill in what is left.</p>
            </div>
            <div className="w-full sm:w-48 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-nx-blue rounded-full transition-all" style={{ width: `${completion.percent}%` }} />
            </div>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {completion.items.filter((i) => !i.done).map((i) => (
              <li key={i.label}>
                <Link href={i.where === 'settings' || !i.required ? '/settings' : '/onboarding'} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-nx-ink hover:bg-gray-50">
                  <span>{i.label}{i.required ? ' *' : ''}</span>
                  <span className="text-nx-blue">Add →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 2. Sales, and the floor as a model */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="flex flex-col rounded-2xl bg-nx-ink p-6 text-white shadow-[0_6px_0_#3A4478,0_24px_30px_-16px_rgba(11,16,38,.5)]" aria-label="Sales">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-white/75">{dateMode === 'day' ? 'Sales today' : dateMode === 'month' ? 'Sales this month' : 'Sales this year'}</h2>
              <Roll value={rupees(periodRevenue)} className="mt-2 block font-head text-[clamp(2.5rem,1.6rem+3vw,4rem)] font-bold tracking-tight" />
              {dateMode === 'day' && revenueChangePct !== null && (
                <p className={`mt-2 flex items-center gap-1.5 text-sm font-semibold ${revenueChangePct >= 0 ? 'text-[#5EEAB5]' : 'text-[#FF9C9C]'}`}>
                  <TrendingUp className={`h-4 w-4 ${revenueChangePct < 0 ? '-scale-y-100' : ''}`} />
                  {Math.abs(revenueChangePct)}% {revenueChangePct >= 0 ? 'more' : 'less'} than yesterday by this time
                </p>
              )}
            </div>
            <dl className="flex gap-7 text-right">
              <div><dt className="text-xs text-white/70">Bills</dt><dd className="mt-1 font-head text-2xl font-bold"><Roll value={String(periodOrders.length)} /></dd></div>
              <div><dt className="text-xs text-white/70">Average bill</dt><dd className="mt-1 font-head text-2xl font-bold"><Roll value={rupees(averageBill)} /></dd></div>
            </dl>
          </div>

          <div className="mt-auto pt-8">
            <div className="flex h-36 items-end gap-[clamp(9px,1.1vw,18px)] border-b-2 border-white/25 pr-2" role="img" aria-label={best.sum > 0 ? `Best: ${slotLabel(best.k)}, ${rupees(best.sum)}` : 'No sales yet in this period'}>
              {columns.map((c, i) => (
                <div key={`${dateMode}-${c.k}`} className="group relative flex h-full min-w-0 flex-1 items-end" title={`${slotLabel(c.k)}: ${rupees(c.sum)}`}>
                  {c.sum > 0 && (
                    <div
                      className="nx-col w-full"
                      style={{
                        height: `${Math.max(4, (c.sum / peak) * 84)}%`, animationDelay: `${Math.min(i * 25, 400)}ms`,
                        ...(c.k === best.k ? { ['--c' as string]: '#FFB81C', ['--ct' as string]: '#FFD677', ['--cs' as string]: '#B77F00' } : { ['--c' as string]: '#5264FF', ['--ct' as string]: '#8E9AFF', ['--cs' as string]: '#2231D9' }),
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-[clamp(9px,1.1vw,18px)] pr-2 text-[11px] text-white/70" aria-hidden="true">
              {columns.map((c, i) => <span key={c.k} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">{i % Math.ceil(columns.length / 12) === 0 ? slotLabel(c.k) : ''}</span>)}
            </div>
            <p className="mt-3 text-sm text-white/75">{best.sum > 0 ? <>Best {dateMode === 'day' ? 'hour' : dateMode === 'month' ? 'date' : 'month'}: <b className="text-nx-gold">{slotLabel(best.k)}</b>, {rupees(best.sum)}</> : 'No sales yet. The first bill will show here.'}</p>
          </div>
        </section>

        <section className="flex flex-col overflow-hidden rounded-2xl bg-white p-6" aria-label="Tables">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg text-nx-ink">{tables.length ? `${occupiedTables} of ${tables.length} tables taken` : 'Your tables'}</h2>
              <p className="text-sm text-gray-600">{tables.length ? 'Pick a table to take its order.' : 'Add tables to see your floor here.'}</p>
            </div>
            <Link href="/floor" className="shrink-0 text-sm font-semibold text-nx-blue hover:underline">Floor plan</Link>
          </div>
          <div className="flex flex-1 items-center justify-center">
            {tables.length > 0
              ? <Floor3D tables={tables.slice(0, 24)} statusOf={statusOf} totalOf={totalOf} onOpen={openTable} size={290} />
              : <Link href="/floor" className="my-10 inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm text-white"><Plus className="h-4 w-4" /> Add tables</Link>}
          </div>
          {tables.length > 0 && (
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-semibold text-gray-600">
              <li className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-[3px] bg-white shadow-[inset_0_0_0_1.5px_#8E96B8]" />Free</li>
              <li className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-[3px] bg-nx-blue" />Ordering</li>
              <li className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-[3px] bg-nx-gold" />Bill requested</li>
            </ul>
          )}
        </section>
      </div>

      {/* 4. SECTION 3 — INVENTORY ALERT BANNER */}
      {lowStockMaterials.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-amber-900">Inventory Alert: Low Raw Materials</h3>
              <p className="text-xs font-semibold text-amber-700 mt-0.5">
                {lowStockMaterials.map(m => `${m.name} (${m.quantity} ${m.unit})`).join(', ')}
              </p>
            </div>
          </div>
          <Link
            href="/raw-materials"
            className="px-3.5 py-1.5 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-lg hover:bg-amber-100 transition-colors shrink-0 text-center"
          >
            Refill Inventory
          </Link>
        </div>
      )}

      {/* 3. The kitchen rail: tickets still open, oldest first */}
      <section aria-label="Kitchen">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg text-nx-ink">{pendingOrders.length ? `${pendingOrders.length} in the kitchen` : 'Kitchen is clear'}</h2>
          <Link href="/kitchen" className="text-sm font-semibold text-nx-blue hover:underline">Kitchen display</Link>
        </div>
        {pendingOrders.length > 0 && (
          <>
            <div className="mt-3 h-3 rounded-full bg-nx-ink shadow-[inset_0_2px_0_rgba(255,255,255,.25),0_3px_0_#3A4478]" aria-hidden="true" />
            <div className="no-scrollbar -mt-1 flex gap-4 overflow-x-auto px-3 pb-4">
              {[...pendingOrders].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()).slice(0, 12).map((o, i) => {
                const mins = Math.max(0, Math.floor((now.getTime() - new Date(o.created_at).getTime()) / 60000));
                return (
                  <Link key={o.id} href="/ongoing-orders" style={{ animationDelay: `${150 + i * 60}ms` }} className="nx-ticket flex w-44 shrink-0 flex-col rounded-lg bg-white p-3.5 shadow-[0_4px_0_#C6CDE6]">
                    <span className="flex items-baseline justify-between gap-2">
                      <b className="truncate font-head text-base">{o.table_number ? `Table ${o.table_number}` : o.order_number}</b>
                      <span className={`shrink-0 text-xs font-bold ${mins >= 15 ? 'text-red-700' : 'text-gray-600'}`}>{mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`}</span>
                    </span>
                    <span className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-gray-600">{o.items.map((i) => `${i.qty} ${i.item_name}`).join(', ')}</span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* 4. Money: the drawer as a sum, then what is left */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="rounded-2xl bg-white p-6" aria-label="Cash drawer">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg text-nx-ink"><Wallet className="h-5 w-5 text-nx-blue" /> Cash drawer today</h2>
            <Link href="/cash-drawer" className="flex items-center text-sm font-semibold text-nx-blue hover:underline">Open <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { t: 'Opening', v: openingFloat, c: 'text-nx-ink', s: '' },
              { t: 'Cash in', v: cashIn, c: 'text-emerald-700', s: '+ ' },
              { t: 'Cash out', v: cashOut, c: 'text-red-700', s: '− ' },
              { t: 'In the drawer', v: closingBalance, c: 'text-nx-ink', s: '= ' },
            ].map((x, i) => (
              <div key={x.t} className={`rounded-xl px-4 py-3 ${i === 3 ? 'bg-nx-gold-tint' : 'bg-[#F3F5FC]'}`}>
                <dt className="text-xs text-gray-600">{x.t}</dt>
                <dd className={`mt-1 whitespace-nowrap font-head text-xl font-bold ${x.c}`}>{x.s}₹{x.v.toLocaleString('en-IN')}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { n: 'Place order', p: '/place-order', I: ShoppingCart },
              { n: 'Cash ledger', p: '/cash-drawer', I: Wallet },
              { n: 'Log expense', p: '/expenses', I: Receipt },
              { n: 'Edit menu', p: '/menu-dashboard', I: Utensils },
            ].map(({ n, p, I }) => (
              <Link key={p} href={p} data-tilt className="flex items-center gap-2.5 rounded-xl bg-nx-blue-tint px-4 py-3.5 text-sm font-bold text-nx-ink shadow-[0_4px_0_#B9C2F5]">
                <I className="h-5 w-5 shrink-0 text-nx-blue" /> {n}
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6" aria-label="Profit">
          <div className="flex items-center justify-between">
            <h2 className="text-lg text-nx-ink">Estimated profit</h2>
            <Link href="/expenses" className="flex items-center text-sm font-semibold text-nx-blue hover:underline">Expenses <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <Roll value={`${estProfit < 0 ? '-' : ''}${rupees(Math.abs(estProfit))}`} className={`mt-3 block font-head text-4xl font-bold ${estProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`} />
          <dl className="mt-5 space-y-2 text-sm text-gray-600">
            {[['Sales', periodRevenue], ['Raw material', -rawMatExp], ['Staff and utilities', -employeeExp], ['Supplies and upkeep', -regularExp], ...(totalExpensesAmount - rawMatExp - employeeExp - regularExp > 0.5 ? [['Other expenses', -(totalExpensesAmount - rawMatExp - employeeExp - regularExp)]] : [])].map(([t, v]) => (
              <div key={t as string} className="flex justify-between border-b border-gray-100 pb-2 last:border-0">
                <dt>{t}</dt><dd className="font-semibold text-nx-ink">{Number(v) < 0 ? '− ' : ''}{rupees(Math.abs(Number(v)))}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* 5. Recent orders */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs space-y-3">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-bold text-base text-nx-ink">Recent orders</h2>
          <Link
            href="/order-history"
            className="text-xs text-nx-blue font-semibold hover:underline flex items-center space-x-1"
          >
            <span>View All History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Table View (Desktop & Tablet) */}
        <div className="overflow-x-auto hidden sm:block">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-[11px]">
                <th className="p-3 font-semibold">Order</th>
                <th className="p-3 font-semibold">Type</th>
                <th className="p-3 font-semibold">Customer</th>
                <th className="p-3 font-semibold">Items</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {periodOrders.slice(0, 10).map((ord) => (
                <tr key={ord.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3 font-semibold text-nx-ink">{ord.order_number}</td>
                  <td className="p-3 capitalize font-medium text-gray-600">
                    {ord.type} {ord.table_number ? `(T#${ord.table_number})` : ''}
                  </td>
                  <td className="p-3 text-nx-ink">{ord.customer_name || 'Walk-in Guest'}</td>
                  <td className="p-3 text-gray-600 max-w-xs truncate">
                    {ord.items.map(i => `${i.qty}x ${i.item_name}`).join(', ')}
                  </td>
                  <td className="p-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                      ord.status === 'cooking' ? 'bg-orange-100 text-orange-700' :
                      ord.status === 'served' ? 'bg-green-100 text-green-700' :
                      ord.status === 'completed' ? 'bg-gray-100 text-gray-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {ord.status}
                    </span>
                  </td>
                  <td className="p-3 font-bold text-nx-ink">₹{ord.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Card List View (Mobile) */}
        <div className="block sm:hidden divide-y divide-gray-100">
          {periodOrders.slice(0, 10).map((ord) => (
            <div key={ord.id} className="p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-nx-ink">{ord.order_number}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                  ord.status === 'cooking' ? 'bg-orange-100 text-orange-700' :
                  ord.status === 'served' ? 'bg-green-100 text-green-700' :
                  ord.status === 'completed' ? 'bg-gray-100 text-gray-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {ord.status}
                </span>
              </div>
              <div className="text-xs text-gray-600">
                {ord.customer_name || 'Walk-in Guest'} • {ord.type} {ord.table_number ? `(T#${ord.table_number})` : ''}
              </div>
              <div className="text-xs text-gray-500 truncate">
                {ord.items.map(i => `${i.qty}x ${i.item_name}`).join(', ')}
              </div>
              <div className="text-sm font-bold text-nx-ink text-right">
                ₹{ord.total}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
