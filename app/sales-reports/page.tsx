"use client";

import React, { useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import {
  BarChart2,
  Calendar,
  DollarSign,
  FileText,
  Trophy,
  ClipboardList,
  Download,
} from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CHANNELS,
  PERIODS,
  chartSeries,
  defaultChartMode,
  gstr1Draft,
  ordersIn,
  rangeFor,
  rangeLabel,
  salesCsv,
  summarize,
  type ChartMode,
  type PeriodKey,
} from '@/lib/salesReport';

const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const CHANNEL_LABEL: Record<string, string> = { 'dine-in': '🍽️ Table', takeaway: '🚶 Pick Up', delivery: '🛵 Delivery' };
const PAYMENT_LABEL: Record<string, string> = { cash: '💵 Cash', upi: '📱 UPI', card: '💳 Card', due: '📒 Credit (not yet paid)' };
const CHART_MODES: { key: ChartMode; label: string }[] = [
  { key: 'hour', label: 'Hour' },
  { key: 'day', label: 'Day' },
  { key: 'month', label: 'Month' },
];

// Saves text as a file. The same blob route the other exports use.
function download(text: string, fileName: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SalesReportsPage() {
  const { orders, userProfile } = useAppState();

  const [period, setPeriod] = useState<PeriodKey>('Today');
  const [custom, setCustom] = useState<{ from: string; to: string }>({ from: '', to: '' });
  const [chartChoice, setChartChoice] = useState<ChartMode | null>(null);
  const [showAllTopItems, setShowAllTopItems] = useState(false);
  const [includeTips, setIncludeTips] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Everything below comes from the selected period, so every card shows exactly the dates it covers.
  const now = new Date();
  const range = rangeFor(period, now, custom);
  const label = rangeLabel(range);
  const activeOrders = useMemo(() => ordersIn(orders, range), [orders, range.from, range.to]);
  const summary = useMemo(() => summarize(activeOrders, { includeTips }), [activeOrders, includeTips]);
  const chartMode = chartChoice ?? defaultChartMode(range, now);
  const chartData = useMemo(() => chartSeries(activeOrders, range, chartMode, includeTips, now), [activeOrders, range.from, range.to, chartMode, includeTips]);

  const gstin = (userProfile?.gstin || '').trim();
  const displayedTopItems = showAllTopItems ? summary.topItems : summary.topItems.slice(0, 3);
  const channelRows = summary.byChannel.filter((c) => CHANNELS.some((x) => x.key === c.key) || c.count > 0);
  const defaultRate = userProfile?.gst_default_rate ?? 0;

  const handleExportCSV = () => {
    if (activeOrders.length === 0) {
      setToastMessage('No sales records to export!');
      return;
    }
    download(salesCsv(activeOrders, includeTips), `Detailed_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
    setToastMessage('Sales report exported to CSV! 📥');
  };

  // The B2CS table for one month, for the accountant. A draft: it is checked and filed by them.
  const handleGenerateGSTR1 = () => {
    const result = gstr1Draft(orders, range, gstin);
    if (!result.ok) {
      setToastMessage(result.error);
      return;
    }
    download(JSON.stringify(result.json, null, 2), `GSTR1_B2CS_${result.json.fp}.json`, 'application/json');
    setToastMessage('GSTR-1 B2CS draft downloaded. Ask your accountant to check it before filing. 📄');
  };

  const sectionHead = (icon: React.ReactNode, title: string) => (
    <div>
      <h2 className="text-sm font-bold text-[#2563EB] flex items-center space-x-1.5">
        {icon}
        <span>{title}</span>
      </h2>
      <p className="text-[11px] text-gray-500">{label}</p>
    </div>
  );

  return (
    <div className="space-y-4 bg-white min-h-screen pb-16 font-sans">

      {/* HEADER */}
      <div className="flex items-center space-x-3 border-b border-[#E5E7EB] pb-3">
        <h1 className="text-xl font-bold text-[#111827]">Sales Reports</h1>
      </div>

      {/* SECTION 1 — PERIOD */}
      <div className="bg-[#F9FAFB] rounded-xl p-4 border border-[#E5E7EB] space-y-3">
        <h2 className="text-sm font-bold text-[#2563EB] flex items-center space-x-1.5">
          <FileText className="w-4 h-4" />
          <span>Sales Report Period</span>
        </h2>
        <div className="bg-blue-50/80 rounded-xl p-3 border border-blue-100 space-y-2">
          <label htmlFor="period" className="flex items-center space-x-1 text-xs font-bold text-[#111827]">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Select Period</span>
          </label>
          <select
            id="period"
            value={period}
            onChange={(e) => { setPeriod(e.target.value as PeriodKey); setChartChoice(null); }}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs font-semibold text-[#111827] focus:outline-none cursor-pointer"
          >
            {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>

          {period === 'Custom Range' && (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-semibold text-gray-600">
                From
                <input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="mt-0.5 w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs" />
              </label>
              <label className="text-[11px] font-semibold text-gray-600">
                To
                <input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="mt-0.5 w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs" />
              </label>
              {(!custom.from || !custom.to) && <p className="col-span-2 text-[11px] text-amber-700">Pick both dates. Until then this shows today.</p>}
            </div>
          )}

          <p className="text-center text-[11px] text-gray-600">{label}</p>
          <p className="text-center text-[10px] text-gray-400">Live: the report updates as bills are saved. Voided bills are not counted.</p>
        </div>
      </div>

      {/* SECTION 2 — SALES CHART CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BarChart2 className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-lg font-bold text-[#111827]">Sales Chart</h2>
          </div>

          <div className="flex items-center space-x-1 p-1 bg-[#F3F4F6] rounded-lg" role="group" aria-label="Chart grouping">
            {CHART_MODES.map((mode) => (
              <button
                key={mode.key}
                type="button"
                aria-pressed={chartMode === mode.key}
                onClick={() => setChartChoice(mode.key)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  chartMode === mode.key ? 'bg-[#2563EB] text-white shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-gray-500">{label}</p>

        <div className="flex items-center justify-between pt-1">
          <div className="text-sm font-bold text-[#2563EB]">Total: {money(summary.grandTotal)}</div>
          <div className="text-xs font-bold text-amber-600">Avg per bill: {money(summary.average)}</div>
        </div>

        <div className="h-[200px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 15, right: 5, left: -25, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(value: any) => [money(Number(value) || 0), 'Sales']}
                contentStyle={{ borderRadius: '8px', fontSize: '11px', fontWeight: 'bold' }}
              />
              <Bar dataKey="amount" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SECTION 3 — SALES SUMMARY CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-3">
        {sectionHead(<DollarSign className="w-4 h-4" />, 'Sales Summary')}

        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
            <span className="font-semibold text-gray-700">Total Bills</span>
            <span className="font-bold text-[#111827]">{summary.count}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
            <span className="font-semibold text-gray-700">Items Total</span>
            <span className="font-bold text-[#111827]">{money(summary.subtotal)}</span>
          </div>
          {summary.discount > 0 && (
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="font-semibold text-gray-700">Discounts</span>
              <span className="font-bold text-[#111827]">− {money(summary.discount)}</span>
            </div>
          )}
          <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
            <span className="font-semibold text-gray-700">Taxable Value (after discount)</span>
            <span className="font-bold text-[#111827]">{money(summary.taxable)}</span>
          </div>

          <div className="py-1.5 border-b border-[#E5E7EB] space-y-1">
            <div className="font-semibold text-gray-700">GST Breakdown</div>
            {summary.byRate.length === 0 ? (
              <p className="pl-3 text-[11px] text-gray-400">No bills in this period.</p>
            ) : summary.byRate.map((r) => (
              <div key={r.rate} className="pl-3 space-y-0.5 text-[11px] text-gray-500">
                <div className="flex justify-between"><span>GST {r.rate}% on {money(r.taxable)}</span><span>{money(r.tax)}</span></div>
                <div className="flex justify-between pl-3"><span>CGST ({r.rate / 2}%)</span><span>{money(r.cgst)}</span></div>
                <div className="flex justify-between pl-3"><span>SGST ({r.rate / 2}%)</span><span>{money(r.sgst)}</span></div>
              </div>
            ))}
            <div className="flex justify-between font-semibold text-[#2563EB] pt-1">
              <span>Total GST</span>
              <span>{money(summary.tax)}</span>
            </div>
          </div>

          {summary.extras > 0 && (
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="font-semibold text-gray-700">Extra charges and service charge</span>
              <span className="font-bold text-[#111827]">{money(summary.extras)}</span>
            </div>
          )}
          {summary.tips > 0 && (
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="font-semibold text-gray-700">Tips {includeTips ? '(included below)' : '(not included below)'}</span>
              <span className="font-bold text-[#111827]">{money(summary.tips)}</span>
            </div>
          )}
          {summary.other !== 0 && (
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="font-semibold text-gray-700">Rounding and other</span>
              <span className="font-bold text-[#111827]">{money(summary.other)}</span>
            </div>
          )}

          <div className="flex justify-between items-center py-2 pt-3 text-base font-bold text-[#2563EB]">
            <span>GRAND TOTAL</span>
            <span className="text-lg">{money(summary.grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* SECTION 4 — MODE-WISE BREAKDOWN CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-3">
        {sectionHead(<BarChart2 className="w-4 h-4" />, 'Mode-wise Breakdown')}

        <div className="space-y-2 text-xs">
          {channelRows.map((c) => (
            <div key={c.key} className="flex justify-between items-center py-1.5 border-b border-[#E5E7EB]">
              <span className="font-medium text-gray-800">{CHANNEL_LABEL[c.key] || `📦 ${c.key}`}</span>
              <span className="text-gray-500">{c.count} bills</span>
              <span className="font-bold text-[#2563EB]">{money(c.amount)}</span>
            </div>
          ))}
          <div className="flex justify-between items-center py-2 font-bold text-xs text-[#2563EB]">
            <span>TOTAL</span>
            <span>{summary.count} bills</span>
            <span className="text-sm">{money(summary.grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* SECTION 5 — PAYMENT MODE-WISE BREAKDOWN CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-3">
        {sectionHead(<DollarSign className="w-4 h-4" />, 'Payment Mode-wise Breakdown')}
        <p className="text-[11px] text-gray-500">Money billed, tips included. Split bills are counted by each part. Credit bills are not paid yet.</p>

        <div className="space-y-2 text-xs">
          {summary.byPayment.length === 0 && <p className="py-2 text-gray-400">No bills in this period.</p>}
          {summary.byPayment.map((p) => (
            <div key={p.method} className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="font-medium text-gray-800">{PAYMENT_LABEL[p.method] || p.method}</span>
              <span className="font-bold text-[#2563EB]">{money(p.amount)}</span>
            </div>
          ))}
          <div className="flex justify-between py-2 font-bold text-xs text-[#2563EB]">
            <span>TOTAL</span>
            <span className="text-sm">{money(summary.collected)}</span>
          </div>
        </div>
      </div>

      {/* SECTION 6 — TOP SELLING ITEMS CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-3">
        {sectionHead(<Trophy className="w-4 h-4" />, 'Top Selling Items')}

        <div className="divide-y divide-[#E5E7EB]">
          {displayedTopItems.map((item, index) => {
            const rank = index + 1;
            const rankBadge = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}`;
            return (
              <div key={`${item.name}-${item.variant}`} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3">
                  <span className="w-6 text-center text-sm font-bold">{rankBadge}</span>
                  <div>
                    <div className="font-bold text-[#111827]">{item.name}</div>
                    <div className="text-[11px] text-gray-400">{item.variant}</div>
                  </div>
                </div>
                <div className="font-bold text-[#2563EB]">{item.qty} sold</div>
              </div>
            );
          })}

          {summary.topItems.length === 0 && (
            <div className="text-center py-6 text-gray-400 text-xs">No sales logged yet for this period.</div>
          )}
        </div>

        {summary.topItems.length > 3 && (
          <button type="button" onClick={() => setShowAllTopItems(!showAllTopItems)} className="text-xs font-bold text-[#2563EB] hover:underline pt-1 cursor-pointer block">
            {showAllTopItems ? 'Show Less ▲' : 'Show More ▼'}
          </button>
        )}
      </div>

      {/* SECTION 7 — GST DETAILS CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-[#2563EB] flex items-center space-x-1.5">
          <ClipboardList className="w-4 h-4" />
          <span>GST Details</span>
        </h2>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
            <span className="text-gray-600 font-medium">Outlet GSTIN</span>
            <span className="font-semibold text-gray-800">{gstin || 'Not configured (add it in Settings)'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
            <span className="text-gray-600 font-medium">Default GST rate</span>
            <span className="font-semibold text-gray-800">{defaultRate ? `${defaultRate}%` : '0% (none set in Settings)'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
            <span className="text-gray-600 font-medium">Rates in this period</span>
            <span className="font-semibold text-gray-800">{summary.byRate.length ? summary.byRate.map((r) => `${r.rate}%`).join(', ') : 'None'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
            <span className="text-gray-600 font-medium">HSN/SAC</span>
            <span className="font-semibold text-gray-800">996331 applies to restaurant service. Retail items use their own HSN.</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-600 font-medium">Supply</span>
            <span className="font-semibold text-gray-800">Within the state (CGST + SGST)</span>
          </div>
        </div>
      </div>

      {/* SECTION 8 — EXPORT OPTIONS CARD */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 shadow-xs space-y-4">
        {sectionHead(<Download className="w-4 h-4" />, 'Export Options')}

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-[#E5E7EB]">
          <div>
            <div className="text-xs font-bold text-[#111827]">Include Tips</div>
            <div className="text-[10px] text-gray-500 leading-tight">
              Add tips to the Grand Total on this page, in the CSV and in the Tax Summary. Off by default.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={includeTips}
            aria-label="Include tips"
            onClick={() => setIncludeTips(!includeTips)}
            className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${includeTips ? 'bg-[#2563EB]' : 'bg-gray-300'}`}
          >
            <div className={`w-5 h-5 bg-white rounded-full shadow-xs transform transition-transform ${includeTips ? 'translate-x-4' : 'translate-x-0'}`} />
          </button>
        </div>

        <div className="space-y-2.5">
          <div>
            <button onClick={handleExportCSV} className="w-full py-3 bg-[#16A34A] text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer">
              ⬇ Export to Excel (CSV)
            </button>
            <p className="text-[10px] text-gray-400 text-center mt-1">Every bill in the period, with taxable value, CGST, SGST and how it was paid</p>
          </div>

          <div>
            <button onClick={handleGenerateGSTR1} className="w-full py-3 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs cursor-pointer">
              📄 GSTR-1 draft (B2CS table)
            </button>
            <p className="text-[10px] text-gray-400 text-center mt-1">
              One month at a time, added up by GST rate. A draft for your accountant to check; refunds are not netted off.
            </p>
          </div>

          <div>
            <button onClick={() => window.print()} className="w-full py-3 bg-white border border-[#2563EB] text-[#2563EB] rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors cursor-pointer">
              🧾 Tax Summary Report
            </button>
            <p className="text-[10px] text-gray-400 text-center mt-1">Print or save as PDF to share with your accountant</p>
          </div>
        </div>
      </div>

      {/* Printed by "Tax Summary Report": only this block prints (see globals.css). */}
      <div id="printable-tax-summary" className="hidden print:block font-sans text-black p-6 text-sm">
        <h1 className="text-xl font-bold">{userProfile?.restaurant_name || 'Tax Summary'}</h1>
        <p>GSTIN: {gstin || 'not configured'}</p>
        <p>Period: {label}</p>
        <table className="mt-4 w-full border-collapse text-left">
          <tbody>
            <tr><td className="py-1">Bills</td><td className="text-right">{summary.count}</td></tr>
            <tr><td className="py-1">Items total</td><td className="text-right">{money(summary.subtotal)}</td></tr>
            <tr><td className="py-1">Discounts</td><td className="text-right">− {money(summary.discount)}</td></tr>
            <tr><td className="py-1 font-bold">Taxable value</td><td className="text-right font-bold">{money(summary.taxable)}</td></tr>
            {summary.byRate.map((r) => (
              <React.Fragment key={r.rate}>
                <tr><td className="py-1">CGST {r.rate / 2}% on {money(r.taxable)}</td><td className="text-right">{money(r.cgst)}</td></tr>
                <tr><td className="py-1">SGST {r.rate / 2}% on {money(r.taxable)}</td><td className="text-right">{money(r.sgst)}</td></tr>
              </React.Fragment>
            ))}
            <tr><td className="py-1 font-bold">Total GST</td><td className="text-right font-bold">{money(summary.tax)}</td></tr>
            {summary.extras > 0 && <tr><td className="py-1">Extra and service charges</td><td className="text-right">{money(summary.extras)}</td></tr>}
            {includeTips && summary.tips > 0 && <tr><td className="py-1">Tips</td><td className="text-right">{money(summary.tips)}</td></tr>}
            <tr><td className="py-1 text-base font-bold">Grand total{includeTips ? ' (tips included)' : ''}</td><td className="text-right text-base font-bold">{money(summary.grandTotal)}</td></tr>
          </tbody>
        </table>
        <h2 className="mt-6 font-bold">How it was paid</h2>
        <table className="w-full border-collapse text-left">
          <tbody>
            {summary.byPayment.map((p) => <tr key={p.method}><td className="py-1 capitalize">{p.method === 'due' ? 'Credit (not yet paid)' : p.method}</td><td className="text-right">{money(p.amount)}</td></tr>)}
          </tbody>
        </table>
        <p className="mt-6 text-xs text-gray-600">Prepared from the bills saved in the billing software. Refunds are recorded separately. Please check with your accountant before filing.</p>
      </div>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
