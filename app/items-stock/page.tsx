"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { Search, Plus, Minus, Filter, Download } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { csvLine, rangeFor, type PeriodKey } from '@/lib/salesReport';

export default function ItemsStockPage() {
  const { menuItems, categories, updateMenuItem, stockLogs, addStockLog, userProfile, activeStaff } = useAppState();
  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  const [activeTab, setActiveTab] = useState<'entry' | 'report'>('entry');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [reportDateFilter, setReportDateFilter] = useState<PeriodKey>('Today');
  const [showReportFilter, setShowReportFilter] = useState(false);
  const [reportSearch, setReportSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Local draft stock quantities & tracking state for Tab 1
  const [draftStock, setDraftStock] = useState<Record<string, { qty: number; tracked: boolean }>>(() => {
    const initial: Record<string, { qty: number; tracked: boolean }> = {};
    menuItems.forEach((item) => {
      initial[item.id] = {
        qty: item.stock ?? 50,
        tracked: item.track_stock ?? true,
      };
    });
    return initial;
  });

  const [toastMessage, setToastMessage] = useState('');

  // draftStock's baseline is frozen at whatever menuItems looked like on mount. If another
  // device sells an item while this page stays open, the live item.stock drops — but an untouched
  // item's draft.qty still holds the old, higher mount-time value. Applying used to compare
  // draft.qty against the LIVE item.stock for every item, not just ones the staff actually
  // edited here, so an untouched item would register as "changed" purely because someone else
  // sold it elsewhere, and clicking Apply would overwrite the real (lower) stock with the stale
  // (higher) snapshot — silently undoing that concurrent sale's stock deduction. Tracking which
  // items were actually touched in this session means an untouched item is never written,
  // regardless of how stale its frozen draft value is.
  const [touchedIds, setTouchedIds] = useState<Set<string>>(new Set());

  // Handle local changes
  const handleToggleTrack = (itemId: string, enabled: boolean) => {
    if (!canManage) {
      setToastMessage('Only the owner or a manager can change stock tracking.');
      return;
    }
    const liveItem = menuItems.find((m) => m.id === itemId);
    setDraftStock((prev) => {
      const current = prev[itemId] || { qty: liveItem?.stock ?? 50, tracked: liveItem?.track_stock ?? true };
      return {
        ...prev,
        [itemId]: { ...current, tracked: enabled },
      };
    });
    setTouchedIds((prev) => new Set(prev).add(itemId));
  };

  const handleQtyChange = (itemId: string, newQty: number) => {
    const validQty = Math.max(0, Number.isFinite(newQty) ? newQty : 0);
    const liveItem = menuItems.find((m) => m.id === itemId);
    setDraftStock((prev) => {
      const current = prev[itemId] || { qty: liveItem?.stock ?? 50, tracked: liveItem?.track_stock ?? true };
      return {
        ...prev,
        [itemId]: { ...current, qty: validQty },
      };
    });
    setTouchedIds((prev) => new Set(prev).add(itemId));
  };

  // Determine if any changes have been made — only ever looks at items the staff actually touched.
  const hasChanges = menuItems.some((item) => {
    if (!touchedIds.has(item.id)) return false;
    const draft = draftStock[item.id];
    if (!draft) return false;
    const initialStock = item.stock ?? 50;
    const initialTracked = item.track_stock ?? true;
    return draft.qty !== initialStock || draft.tracked !== initialTracked;
  });

  // Apply Stock changes
  const handleApplyStock = async () => {
    if (!hasChanges || saving) return;
    setSaving(true);

    const changedItemsLog: { name: string; menu_item_id: string; change: number }[] = [];
    const failedIds = new Set<string>();
    const pendingUpdates: Promise<void>[] = [];

    menuItems.forEach((item) => {
      if (!touchedIds.has(item.id)) return;
      const draft = draftStock[item.id];
      if (!draft) return;
      const initialStock = item.stock ?? 50;
      const initialTracked = item.track_stock ?? true;
      const diff = draft.qty - initialStock;
      const trackedChanged = draft.tracked !== initialTracked;

      if (diff !== 0 || trackedChanged) {
        const patch: Partial<typeof item> = {};
        if (diff !== 0 || !trackedChanged) patch.stock = draft.qty;
        if (trackedChanged) patch.track_stock = draft.tracked;

        pendingUpdates.push(
          updateMenuItem(item.id, patch).then((ok) => {
            if (!ok) {
              failedIds.add(item.id);
              return;
            }
            if (diff !== 0) {
              changedItemsLog.push({
                name: item.name,
                menu_item_id: item.id,
                change: diff,
              });
            }
          })
        );
      }
    });

    await Promise.all(pendingUpdates);

    if (changedItemsLog.length > 0) {
      await addStockLog({
        // The person who really made the change (the signed-in staff member, or the owner), not a fixed name.
        logged_by: activeStaff?.name || userProfile?.owner_name || 'Owner',
        source: 'Item Stock page',
        items: changedItemsLog,
      });
    }

    setSaving(false);
    setTouchedIds(failedIds);
    if (failedIds.size > 0) {
      setToastMessage('Some stock updates could not be saved. Check your permissions or connection.');
    } else {
      setToastMessage('Stock updated! ✅');
    }
  };

  // Filter items by category & search
  const filteredMenuItems = menuItems.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category_id === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Filtered Stock Logs by reportDateFilter
  // The filter holds a period name ("Today", "This Week"...), so it is turned into real dates first. It used to compare the
  // word "Today" with a date such as "2026-12-03", which never matched, so the report was always empty and could not be exported.
  const stockRange = rangeFor(reportDateFilter, new Date());
  const reportTerm = reportSearch.trim().toLowerCase();
  const filteredStockLogs = stockLogs.filter((log) => {
    const t = new Date(log.date).getTime();
    if (!Number.isFinite(t) || t < stockRange.from || t > stockRange.to) return false;
    if (!reportTerm) return true;
    return (
      log.logged_by.toLowerCase().includes(reportTerm) ||
      log.source.toLowerCase().includes(reportTerm) ||
      log.items.some((it) => it.name.toLowerCase().includes(reportTerm))
    );
  });

  // Export CSV for stock logs
  const handleExportCSV = () => {
    if (filteredStockLogs.length === 0) {
      setToastMessage('No stock log records to export!');
      return;
    }

    const headers = ['Log ID', 'Date & Time', 'Logged By', 'Source', 'Item Name', 'Change Qty'];
    const rows: string[] = [];
    const crlf = String.fromCharCode(13, 10);

    filteredStockLogs.forEach((log) => {
      const d = new Date(log.date);
      log.items.forEach((it: { name: string; change: number }) => {
        // Quoted, and formula-safe (item and staff names are typed by people).
        rows.push(csvLine([
          log.id,
          `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`,
          log.logged_by,
          log.source,
          it.name,
          it.change > 0 ? `+${it.change}` : `${it.change}`,
        ]));
      });
    });

    const csvRows = [csvLine(headers), ...rows];
    const blob = new Blob([csvRows.join(crlf)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Stock_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToastMessage('Stock report exported to CSV! 📥');
  };

  return (
    <div className="space-y-4 bg-white min-h-screen pb-24 font-sans select-none">
      
      {/* HEADER */}
      <div className="flex items-center space-x-3 border-b border-gray-200 pb-3">
        <h1 className="text-xl font-bold text-nx-ink">Items Stock</h1>
      </div>

      {/* TOP TABS (2 tabs, blue underline indicator) */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('entry')}
          className={`pb-2 px-4 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'entry'
              ? 'border-nx-blue text-nx-blue'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Stock Entry
        </button>
        <button
          onClick={() => setActiveTab('report')}
          className={`pb-2 px-4 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'report'
              ? 'border-nx-blue text-nx-blue'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Report
        </button>
      </div>

      {/* TAB 1 — STOCK ENTRY */}
      {activeTab === 'entry' && (
        <div className="space-y-4">
          
          {/* FILTER BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Category Dropdown Pill */}
            <div className="relative w-full sm:w-auto">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-auto appearance-none bg-white border border-nx-blue text-nx-blue px-4 py-2 pr-8 rounded-full text-xs font-bold focus:outline-none cursor-pointer shadow-xs"
              >
                <option value="all">All Categories ▼</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-100 border border-transparent rounded-full text-xs text-nx-ink focus:bg-white focus:border-nx-blue focus:outline-none transition-all placeholder:text-gray-400"
              />
            </div>
          </div>

          {/* CATEGORY GROUPS */}
          <div className="space-y-4">
            {categories.map((cat) => {
              const categoryItems = filteredMenuItems.filter((m) => m.category_id === cat.id);
              if (categoryItems.length === 0) return null;

              return (
                <div key={cat.id} className="bg-gray-100 rounded-xl p-4 shadow-xs">
                  {/* Category Title */}
                  <h2 className="text-lg font-bold uppercase text-nx-blue mb-3 tracking-wide">
                    {cat.name}
                  </h2>

                  {/* Items List */}
                  <div className="divide-y divide-gray-200">
                    {categoryItems.map((item) => {
                      const draft = touchedIds.has(item.id) && draftStock[item.id]
                        ? draftStock[item.id]
                        : { qty: item.stock ?? 50, tracked: item.track_stock ?? true };
                      const isTracked = draft.tracked;

                      return (
                        <div key={item.id} className="py-3 flex items-center justify-between">
                          
                          {/* Left: Item info */}
                          <div>
                            <div className="font-bold text-sm text-nx-ink">{item.name}</div>
                            <div className="text-xs text-gray-500">
                              {isTracked ? `Current Qty: ${draft.qty}` : 'Track Qty off'}
                            </div>
                          </div>

                          {/* Right: Toggle OR Controls */}
                          {!isTracked ? (
                            /* STATE A — Track Qty OFF */
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-semibold text-gray-400">Track Qty</span>
                              <button
                                type="button"
                                onClick={() => handleToggleTrack(item.id, true)}
                                className="w-10 h-6 bg-gray-300 rounded-full p-0.5 transition-colors cursor-pointer"
                              >
                                <div className="w-5 h-5 bg-white rounded-full shadow-xs transform transition-transform" />
                              </button>
                            </div>
                          ) : (
                            /* STATE B — Track Qty ON */
                            <div className="flex items-center space-x-2">
                              {/* Decrease [-] */}
                              <button
                                type="button"
                                onClick={() => handleQtyChange(item.id, draft.qty - 1)}
                                className="w-8 h-8 rounded-full bg-nx-blue text-white font-bold flex items-center justify-center hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
                              >
                                <Minus className="w-4 h-4" />
                              </button>

                              {/* Input box */}
                              <input
                                type="number"
                                min="0"
                                value={draft.qty}
                                onChange={(e) => handleQtyChange(item.id, parseInt(e.target.value) || 0)}
                                className="w-16 h-8 text-center bg-white border border-gray-300 rounded-lg text-xs font-bold text-nx-ink focus:outline-none focus:border-nx-blue"
                              />

                              {/* Increase [+] */}
                              <button
                                type="button"
                                onClick={() => handleQtyChange(item.id, draft.qty + 1)}
                                className="w-8 h-8 rounded-full bg-nx-blue text-white font-bold flex items-center justify-center hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
                              >
                                <Plus className="w-4 h-4" />
                              </button>

                              {/* Toggle Off option */}
                              <button
                                type="button"
                                onClick={() => handleToggleTrack(item.id, false)}
                                className="text-[11px] text-gray-400 hover:text-red-500 font-semibold ml-2 underline cursor-pointer"
                                title="Turn off stock tracking"
                              >
                                Off
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredMenuItems.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                No items match your filter.
              </div>
            )}
          </div>

          {/* FIXED BOTTOM: Apply Stock Button */}
          <div className="fixed bottom-[78px] left-4 right-4 lg:bottom-5 lg:left-auto lg:right-6 lg:w-72 z-40">
            <button
              disabled={!hasChanges || saving}
              onClick={handleApplyStock}
              className={`w-full py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg cursor-pointer ${
                hasChanges && !saving
                  ? 'bg-nx-blue text-white hover:bg-blue-700 shadow-blue-500/20'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              {saving ? 'Saving…' : 'Apply Stock'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2 — REPORT */}
      {activeTab === 'report' && (
        <div className="space-y-4">
          
          {/* FILTER BAR */}
          <div className="flex items-center justify-between">
            {/* Left: Date Dropdown */}
            <select
              value={reportDateFilter}
              onChange={(e) => setReportDateFilter(e.target.value as PeriodKey)}
              className="bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-nx-ink focus:outline-none cursor-pointer shadow-xs"
            >
              <option value="Today">Today ▼</option>
              <option value="Yesterday">Yesterday</option>
              <option value="This Week">This Week</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="This Month">This Month</option>
              <option value="Last Month">Last Month</option>
              <option value="All Time">All Time</option>
            </select>

            {/* Right: Icons */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setShowReportFilter((v) => !v)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${showReportFilter ? 'bg-nx-blue text-white border-nx-blue' : 'bg-blue-50 text-nx-blue border-blue-200 hover:bg-blue-100'}`}
                title="Filter stock report"
              >
                <Filter className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="p-2 bg-nx-blue text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
                title="Download CSV report"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Optional report search filter */}
          {showReportFilter && (
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Filter by item name, staff, or source..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-nx-ink focus:bg-white focus:border-nx-blue focus:outline-none"
              />
            </div>
          )}

          {/* Results count */}
          <div className="text-xs text-gray-500">
            {filteredStockLogs.length} entries found
          </div>

          {/* STOCK LOG CARDS */}
          <div className="space-y-3">
            {filteredStockLogs.map((log) => {
              const logDate = new Date(log.date);
              const formattedDate = logDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const formattedTime = logDate.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div key={log.id} className="bg-gray-100 rounded-xl p-4 shadow-xs space-y-3">
                  
                  {/* Header Row */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-sm text-nx-ink">
                        {formattedDate} at {formattedTime}
                      </div>
                      <div className="text-xs text-gray-500">By: {log.logged_by}</div>
                      <div className="text-xs text-gray-500">From: {log.source}</div>
                    </div>
                    <span className="text-xs font-semibold text-gray-500">
                      {log.items.length} items
                    </span>
                  </div>

                  <hr className="border-gray-200" />

                  {/* Item Rows */}
                  <div className="space-y-1.5">
                    {log.items.map((it: { name: string; change: number }, idx: number) => (
                      <div key={idx} className="flex justify-between items-center text-xs">
                        <span className="font-medium text-nx-ink">{it.name}</span>
                        <span
                          className={`font-bold ${
                            it.change > 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {it.change > 0 ? `↑ +${it.change}` : `↓ ${it.change}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {stockLogs.length === 0 && (
              <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-400 space-y-1">
                <p className="text-xs font-semibold">No stock updates logged yet.</p>
                <p className="text-[11px]">Any stock changes saved in Stock Entry will appear here.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
