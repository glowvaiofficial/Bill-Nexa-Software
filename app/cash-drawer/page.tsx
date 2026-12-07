"use client";

import React, { useState, useEffect } from 'react';
import { useAppState } from '@/lib/store';
import { 
  Wallet, 
  ChevronLeft, 
  ChevronRight, 
  Pencil, 
  PlusCircle, 
  MinusCircle, 
  ShieldCheck, 
  Plus, 
  X, 
  ChevronDown, 
  ChevronUp, 
  Lock 
} from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { ManagerPinModal } from '@/components/theft/ManagerPinModal';
import { voidNeedsApproval } from '@/lib/theftPolicy';
import { auth, db, doc, onSnapshot, collection, query, where } from '@/lib/firebase';
import { ShiftOpenModal } from '@/components/theft/ShiftOpenModal';
import { StaffMealModal } from '@/components/theft/StaffMealModal';

const toDateKey = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export default function CashDrawerPage() {
  const { 
    orders, 
    cashDrawer, 
    addCashEntry, 
    shiftLogs, 
    closeShift, 
    openingBalances,
    setOpeningBalanceForDate,
    activeStaff,
    userProfile,
    dataOwnerId,
  } = useAppState();
  // Staff count the drawer blind: the expected figure stays hidden, and any difference needs a manager's PIN.
  const isStaff = !!activeStaff && activeStaff.role !== 'owner';
  const [pendingShift, setPendingShift] = useState<{ id: string; difference: number } | null>(null);
  const [pendingCashEntry, setPendingCashEntry] = useState<{ type: 'in' | 'out'; amount: number; category: string; note: string; date: string } | null>(null);
  // Open shift, running status, cash drops and the close checks.
  const [shiftSession, setShiftSession] = useState<any | null>(null);
  const [showOpenShift, setShowOpenShift] = useState(false);
  const [voidsToday, setVoidsToday] = useState(0);
  const [cashDropOpen, setCashDropOpen] = useState(false);
  const [dropAmount, setDropAmount] = useState('');
  const [dropReason, setDropReason] = useState('');
  const [pendingDrop, setPendingDrop] = useState<{ amount: number; reason: string } | null>(null);
  const [closeReason, setCloseReason] = useState('');
  const [voidsConfirmed, setVoidsConfirmed] = useState(false);
  const [mealOpen, setMealOpen] = useState(false);
  const [mealsTotal, setMealsTotal] = useState(0);

  // Selected date state (defaults to today)
  const [selectedDate, setSelectedDate] = useState(new Date());
  const dateKey = toDateKey(selectedDate);

  const formattedDateHeader = selectedDate.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const isToday = dateKey === toDateKey(new Date());

  useEffect(() => {
    if (!dataOwnerId) return;
    return onSnapshot(doc(db, 'shift_sessions', `${dataOwnerId}_${dateKey}`), (snap) => setShiftSession(snap.exists() ? snap.data() : null));
  }, [dataOwnerId, dateKey]);

  useEffect(() => {
    if (!dataOwnerId) return;
    return onSnapshot(
      query(collection(db, 'staff_meals'), where('owner_id', '==', dataOwnerId)),
      (snap) => setMealsTotal(snap.docs
        .filter((d) => toDateKey(new Date(String(d.data().date))) === dateKey)
        .reduce((s, d) => s + (Number(d.data().amount) || 0), 0)),
    );
  }, [dataOwnerId, dateKey]);

  useEffect(() => {
    // The audit log is owner-only in the rules, so a staff session does not read it here.
    if (!dataOwnerId || isStaff) return;
    return onSnapshot(
      query(collection(db, 'audit_logs'), where('owner_id', '==', dataOwnerId), where('action_type', '==', 'order_voided')),
      (snap) => setVoidsToday(snap.docs.filter((d) => toDateKey(new Date(String(d.data().timestamp))) === dateKey).length),
    );
  }, [dataOwnerId, dateKey]);

  // Opening Balance state
  const [editingOpening, setEditingOpening] = useState(false);
  const [openingInput, setOpeningInput] = useState('');

  // Expandable cards state
  const [cashInExpanded, setCashInExpanded] = useState(true);
  const [cashOutExpanded, setCashOutExpanded] = useState(true);

  // Verification State
  const [editingActualCash, setEditingActualCash] = useState(false);
  const [actualCashInput, setActualCashInput] = useState('');
  const [actualCashValue, setActualCashValue] = useState<number | null>(null);

  // Modals state
  const [closeShiftModalOpen, setCloseShiftModalOpen] = useState(false);
  const [cashEntryModalOpen, setCashEntryModalOpen] = useState(false);

  // FAB Modal Form State
  const [entryType, setEntryType] = useState<'in' | 'out'>('in');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryCategory, setEntryCategory] = useState('Cash Sales');
  const [entryDescription, setEntryDescription] = useState('');
  const [entryDate, setEntryDate] = useState(dateKey);

  const [toastMessage, setToastMessage] = useState('');

  // Shift closed state for selected date
  const existingShift = shiftLogs.find((s) => s.date === dateKey);
  const isShiftClosed = !!existingShift;

  // Calculate Cash Sales for selected date from orders
  const dateCashOrders = orders.filter((o) => {
    if (o.is_deleted) return false;
    if (o.payment_method !== 'cash') return false;
    const orderDateKey = toDateKey(new Date(o.created_at));
    return orderDateKey === dateKey;
  });
  const autoCashInSales = dateCashOrders.reduce((sum, o) => sum + o.total, 0);

  // Manual cash entries from cashDrawer store for selected date
  const dateCashDrawerEntries = cashDrawer.filter((c) => {
    const entryDateKey = toDateKey(new Date(c.date));
    return entryDateKey === dateKey;
  });

  const manualCashInEntries = dateCashDrawerEntries.filter((c) => c.type === 'in' && c.source !== 'auto');
  const manualCashOutEntries = dateCashDrawerEntries.filter((c) => c.type === 'out');

  const manualCashInTotal = manualCashInEntries.reduce((sum, c) => sum + c.amount, 0);
  const totalCashIn = autoCashInSales + manualCashInTotal;
  const totalCashOut = manualCashOutEntries.reduce((sum, c) => sum + c.amount, 0);

  // Opening balance calculation
  // The owner's opening balance wins; otherwise the float counted when the shift opened, then the closed shift's opening.
  const currentOpening = openingBalances[dateKey] ?? (existingShift ? existingShift.opening : (shiftSession?.opening_cash ?? 0));
  const closingBalance = currentOpening + totalCashIn - totalCashOut;

  // Expected vs Actual Cash Verification
  const difference = actualCashValue !== null ? actualCashValue - closingBalance : null;

  // Navigate Date
  const handlePrevDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
    setActualCashValue(null);
  };

  const handleNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    setSelectedDate(next);
    setActualCashValue(null);
  };

  // Save Opening Balance
  const handleSaveOpening = async () => {
    const val = parseFloat(openingInput);
    if (!isNaN(val) && val >= 0) {
      const ok = await setOpeningBalanceForDate(dateKey, val);
      setToastMessage(ok ? `Opening balance set to ₹${val}!` : 'Could not save the opening balance. Check your connection and try again.');
    }
    setEditingOpening(false);
  };

  // Confirm Cash Entry Modal Save
  // Staff manual entries go through the server, which applies the outlet's approval rule and writes the audit record.
  const finishCashEntry = (ok: boolean, amt: number, type: 'in' | 'out') => {
    if (!ok) {
      setToastMessage('Could not save this entry. Check your connection and try again.');
      return;
    }
    setEntryAmount('');
    setEntryDescription('');
    setCashEntryModalOpen(false);
    setToastMessage(`Logged ₹${amt} Cash ${type.toUpperCase()}! ✅`);
  };

  const handleSaveCashEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(entryAmount);
    if (isNaN(amt) || amt <= 0) return;

    const note = entryDescription || `${entryType === 'in' ? 'Manual Cash In' : 'Manual Cash Out'} (${entryCategory})`;
    const date = new Date(entryDate || dateKey).toISOString();

    if (!isStaff) {
      const ok = await addCashEntry({ type: entryType, amount: amt, category: entryCategory, note, source: 'manual', date });
      finishCashEntry(ok, amt, entryType);
      return;
    }

    const entry = { type: entryType, amount: amt, category: entryCategory, note, date };
    if (voidNeedsApproval(userProfile)) {
      setPendingCashEntry(entry);
      setCashEntryModalOpen(false);
      return;
    }
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/theft/cash-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify(entry),
      });
      finishCashEntry(res.ok, amt, entryType);
    } catch {
      finishCashEntry(false, amt, entryType);
    }
  };

  // Saves the close. For staff a difference has already been approved by a manager (approvalId), or is zero.
  const finishCloseShift = async (shiftId: string, approvalId: string | null, roundedDifference: number | null) => {
    const saved = await closeShift({
      id: shiftId,
      date: dateKey,
      opening: currentOpening,
      cash_in: totalCashIn,
      cash_out: totalCashOut,
      closing: closingBalance,
      actual_cash: actualCashValue,
      difference: roundedDifference,
      closed_by: activeStaff?.name || 'Owner',
      approval_id: approvalId,
      difference_reason: roundedDifference === null || roundedDifference === 0 ? null : closeReason || null,
      void_review_confirmed: voidsToday > 0 ? voidsConfirmed : false,
    });
    setToastMessage(saved ? `Shift for ${dateKey} closed & locked! 🔒` : 'The shift could not be saved. Check your connection and try again.');
    setCloseReason('');
    setVoidsConfirmed(false);
  };

  // Close Shift Action
  const handleConfirmCloseShift = async () => {
    const roundedNow = difference === null ? null : Math.round(difference * 100) / 100;
    if (roundedNow !== null && roundedNow !== 0 && !closeReason) {
      setToastMessage('Choose the reason for the difference before closing.');
      return;
    }
    if (voidsToday > 0 && !voidsConfirmed) {
      setToastMessage("Confirm that today's voids are legitimate before closing.");
      return;
    }
    setCloseShiftModalOpen(false);
    const shiftId = `shift-${Date.now()}`;
    const rounded = difference === null ? null : Math.round(difference * 100) / 100;
    if (isStaff) {
      if (actualCashValue === null) {
        setToastMessage('Count the cash in the drawer before closing.');
        return;
      }
      if (rounded !== 0) {
        setPendingShift({ id: shiftId, difference: rounded ?? 0 });
        return;
      }
    }
    await finishCloseShift(shiftId, null, rounded);
  };

  const shiftOpenNow = !!shiftSession && !isShiftClosed;
  const salesCountToday = orders.filter((o) => !o.is_deleted && toDateKey(new Date(o.created_at)) === dateKey).length;

  const continueCashDrop = async () => {
    const amt = Number(dropAmount);
    if (!Number.isFinite(amt) || amt <= 0) return setToastMessage('Enter the amount taken out.');
    if (!dropReason.trim()) return setToastMessage('Choose or write the reason.');
    setCashDropOpen(false);
    if (isStaff) {
      setPendingDrop({ amount: amt, reason: dropReason.trim() });
    } else {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/theft/cash-drop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ amount: amt, reason: dropReason.trim() }),
      });
      setToastMessage(res.ok ? `Cash drop of ₹${amt} recorded. ✅` : 'The cash drop could not be recorded.');
    }
    setDropAmount('');
    setDropReason('');
  };

  return (
    <div className="space-y-4 bg-white min-h-screen pb-24 font-sans select-none">
      
      {/* HEADER */}
      <div className="flex items-center space-x-3 border-b border-[#E5E7EB] pb-3">
        <h1 className="text-xl font-bold text-[#111827]">Cash Drawer</h1>
      </div>

      {/* DATE NAVIGATION BAR */}
      <div className="flex items-center justify-between bg-gray-50 border border-[#E5E7EB] rounded-xl p-2.5 shadow-2xs">
        <button
          type="button"
          onClick={handlePrevDay}
          className="p-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          title="Previous Day"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="font-bold text-sm text-[#111827] flex items-center space-x-1.5">
          <span>📅</span>
          <span>{isToday ? `Today • ${formattedDateHeader}` : formattedDateHeader}</span>
          {isShiftClosed && (
            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-300 flex items-center space-x-1 ml-2">
              <Lock className="w-3 h-3" />
              <span>Shift Closed</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleNextDay}
          className="p-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          title="Next Day"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {isToday && !isShiftClosed && !shiftSession && (
        <button type="button" onClick={() => setShowOpenShift(true)} className="w-full rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer">
          Open today&apos;s shift
        </button>
      )}

      {shiftOpenNow && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>🟢 Shift Active</span>
            <span>{shiftSession.staff_name}</span>
            <span>Started {new Date(shiftSession.opened_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
            <span>Orders: {salesCountToday}</span>
            {!isStaff && <span>Cash: ₹{autoCashInSales.toFixed(0)}</span>}
            {voidsToday > 0 && <span className="text-red-700">⚠️ {voidsToday} void{voidsToday === 1 ? '' : 's'} today</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setMealOpen(true)} className="rounded-lg border border-emerald-400 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer">Staff meal</button>
            <button type="button" onClick={() => setCashDropOpen(true)} className="rounded-lg border border-emerald-400 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer">Cash drop</button>
          </div>
        </div>
      )}

      {/* CARD 1 — CASH DRAWER SUMMARY */}
      <div className="bg-[#EEF2FF] border border-indigo-100 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111827] flex items-center space-x-2">
            <Wallet className="w-5 h-5 text-[#2563EB]" />
            <span>Cash Drawer</span>
          </h2>
        </div>

        {/* 4-column Grid */}
        <div className="grid grid-cols-4 gap-2 pt-1 border-t border-indigo-200/60 text-center">
          
          {/* Opening Column */}
          <div className="p-2 bg-white rounded-lg border border-indigo-100">
            <div className="text-[11px] font-semibold text-gray-500 flex items-center justify-center space-x-1">
              <span>Opening</span>
              {!isShiftClosed && !isStaff && (
                <button
                  type="button"
                  onClick={() => {
                    setOpeningInput(currentOpening.toString());
                    setEditingOpening(true);
                  }}
                  className="text-[#2563EB] hover:text-blue-800 cursor-pointer"
                  title="Edit Opening Balance"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>
            
            {editingOpening ? (
              <div className="mt-1 flex items-center justify-center space-x-1">
                <input
                  type="number"
                  value={openingInput}
                  onChange={(e) => setOpeningInput(e.target.value)}
                  className="w-16 px-1 py-0.5 text-xs border border-[#2563EB] rounded text-center font-bold"
                />
                <button
                  onClick={handleSaveOpening}
                  className="text-[10px] bg-[#2563EB] text-white px-1.5 py-0.5 rounded font-bold"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="text-sm sm:text-base font-bold text-[#111827] mt-1">
                {isStaff ? <span className="text-xs font-semibold text-gray-500">Hidden</span> : `₹${currentOpening}`}
              </div>
            )}
          </div>

          {/* Cash In Column */}
          <div className="p-2 bg-white rounded-lg border border-indigo-100">
            <div className="text-[11px] font-semibold text-gray-500">Cash In</div>
            <div className="text-sm sm:text-base font-bold text-emerald-600 mt-1">
              {isStaff ? <span className="text-xs font-semibold text-gray-500">Hidden</span> : `₹${totalCashIn}`}
            </div>
          </div>

          {/* Cash Out Column */}
          <div className="p-2 bg-white rounded-lg border border-indigo-100">
            <div className="text-[11px] font-semibold text-gray-500">Cash Out</div>
            <div className="text-sm sm:text-base font-bold text-red-600 mt-1">
              {isStaff ? <span className="text-xs font-semibold text-gray-500">Hidden</span> : `₹${totalCashOut}`}
            </div>
          </div>

          {/* Closing Column */}
          <div className="p-2 bg-white rounded-lg border border-indigo-100">
            <div className="text-[11px] font-semibold text-gray-500">Closing</div>
            <div className="text-sm sm:text-base font-black text-[#111827] mt-1">
              {isStaff ? <span className="text-xs font-semibold text-gray-500">Count the drawer</span> : `₹${closingBalance}`}
            </div>
          </div>
        </div>

        {/* Note Text below */}
        {currentOpening === 0 && !existingShift && !isStaff && (
          <p className="text-xs text-gray-500 italic pt-1">
            &quot;No closed shift to carry forward from — set the opening balance to start tracking.&quot;
          </p>
        )}
      </div>

      {/* CARD 2 — CASH IN */}
      <div className="bg-[#EEF2FF] border border-indigo-100 rounded-xl p-4 shadow-xs space-y-3">
        <div
          onClick={() => setCashInExpanded(!cashInExpanded)}
          className="flex items-center justify-between cursor-pointer"
        >
          <div className="flex items-center space-x-2 font-bold text-base text-[#111827]">
            <PlusCircle className="w-5 h-5 text-emerald-600" />
            <span>Cash In</span>
          </div>
          <div className="flex items-center space-x-2">
            {isStaff
              ? <span className="text-xs font-semibold text-gray-500">Hidden</span>
              : <span className="font-bold text-base text-emerald-600">₹{totalCashIn.toFixed(2)}</span>}
            {cashInExpanded ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </div>
        </div>

        {cashInExpanded && !isStaff && (
          <div className="pt-2 border-t border-indigo-200/60 space-y-2 text-xs">
            
            {/* Cash Sales Row */}
            <div className="bg-white rounded-lg p-3 border border-indigo-100 space-y-2">
              <div className="flex justify-between items-center font-bold text-[#111827]">
                <span>Cash Sales ({dateCashOrders.length} orders)</span>
                <span className="text-emerald-700">₹{autoCashInSales.toFixed(2)}</span>
              </div>
              <div className="space-y-1 text-gray-600 pl-2">
                {dateCashOrders.map((ord) => (
                  <div key={ord.id} className="flex justify-between text-[11px]">
                    <span>Order #{ord.order_number} ({new Date(ord.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})</span>
                    <span className="font-semibold text-gray-800">₹{ord.total}</span>
                  </div>
                ))}
                {dateCashOrders.length === 0 && (
                  <div className="text-gray-400 italic text-[11px]">No cash sales recorded today yet.</div>
                )}
              </div>
            </div>

            {/* Manual Cash In Row */}
            <div className="bg-white rounded-lg p-3 border border-indigo-100 space-y-2">
              <div className="flex justify-between items-center font-bold text-[#111827]">
                <span>Manual Cash In ({manualCashInEntries.length} entries)</span>
                <span className="text-emerald-700">₹{manualCashInTotal.toFixed(2)}</span>
              </div>
              <div className="space-y-1 text-gray-600 pl-2">
                {manualCashInEntries.map((c) => (
                  <div key={c.id} className="flex justify-between text-[11px]">
                    <span>{c.note}</span>
                    <span className="font-semibold text-emerald-700">+₹{c.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CARD 3 — CASH OUT */}
      <div className="bg-[#EEF2FF] border border-indigo-100 rounded-xl p-4 shadow-xs space-y-3">
        <div
          onClick={() => setCashOutExpanded(!cashOutExpanded)}
          className="flex items-center justify-between cursor-pointer"
        >
          <div className="flex items-center space-x-2 font-bold text-base text-[#111827]">
            <MinusCircle className="w-5 h-5 text-red-600" />
            <span>Cash Out</span>
          </div>
          <div className="flex items-center space-x-2">
            {isStaff
              ? <span className="text-xs font-semibold text-gray-500">Hidden</span>
              : <span className="font-bold text-base text-red-600">₹{totalCashOut.toFixed(2)}</span>}
            {cashOutExpanded ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </div>
        </div>

        {cashOutExpanded && (
          <div className="pt-2 border-t border-indigo-200/60 space-y-2 text-xs">
            {manualCashOutEntries.length === 0 ? (
              <div className="text-gray-500 italic text-xs py-1">Nothing yet</div>
            ) : (
              <div className="bg-white rounded-lg p-3 border border-indigo-100 space-y-2">
                {manualCashOutEntries.map((c) => (
                  <div key={c.id} className="flex justify-between items-center py-1 border-b border-gray-100 last:border-0 text-xs">
                    <div>
                      <span className="font-bold text-[#111827]">{c.note}</span>
                      {c.category && <span className="text-[10px] text-gray-400 block">{c.category}</span>}
                    </div>
                    <span className="font-bold text-red-600">-₹{c.amount}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CARD 4 — CASH VERIFICATION */}
      <div className="bg-[#EEF2FF] border border-indigo-100 rounded-xl p-4 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-[#111827] flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
          <span>Cash Verification</span>
        </h2>

        <div className="space-y-2 text-xs pt-1 border-t border-indigo-200/60">
          <div className="flex justify-between items-center py-1 border-b border-indigo-100">
            <span className="font-semibold text-gray-700">Expected Cash</span>
            {isStaff
              ? <span className="text-xs font-semibold text-gray-500">Hidden. Count the drawer below.</span>
              : <span className="font-bold text-[#111827]">₹{closingBalance.toFixed(2)}</span>}
          </div>

          <div className="flex justify-between items-center py-1 border-b border-indigo-100">
            <span className="font-semibold text-gray-700">Actual Cash</span>
            {editingActualCash ? (
              <div className="flex items-center space-x-1">
                <input
                  type="number"
                  value={actualCashInput}
                  onChange={(e) => setActualCashInput(e.target.value)}
                  placeholder="Enter cash in drawer"
                  className="w-28 px-2 py-1 border border-[#2563EB] rounded text-xs font-bold bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = parseFloat(actualCashInput);
                    if (!isNaN(val)) setActualCashValue(val);
                    setEditingActualCash(false);
                  }}
                  className="px-2 py-1 bg-[#2563EB] text-white text-[11px] font-bold rounded"
                >
                  Confirm
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActualCashInput(isStaff ? '' : closingBalance.toString());
                  setEditingActualCash(true);
                }}
                className="font-bold text-gray-500 hover:text-[#2563EB] underline cursor-pointer"
              >
                {actualCashValue !== null ? `₹${actualCashValue.toFixed(2)}` : 'Not counted'}
              </button>
            )}
          </div>

          {/* Verification result note */}
          {difference !== null && isStaff && (
            <div className="pt-2 text-xs font-semibold text-center text-gray-700">
              Counted. It is checked against the drawer when you close the shift.
            </div>
          )}
          {difference !== null && !isStaff && (
            <div className="pt-2 text-xs font-bold text-center">
              {difference === 0 && <span className="text-emerald-600">✅ Cash matches!</span>}
              {difference > 0 && <span className="text-emerald-600">↑ Over by ₹{difference}</span>}
              {difference < 0 && <span className="text-red-600">↓ Short by ₹{Math.abs(difference)}</span>}
            </div>
          )}
        </div>

        {/* Close Shift Button */}
        <button
          disabled={isShiftClosed}
          onClick={() => setCloseShiftModalOpen(true)}
          className={`w-full py-3 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
            isShiftClosed
              ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
              : 'bg-[#2563EB] text-white hover:bg-blue-700'
          }`}
        >
          {isShiftClosed ? 'Shift Closed for Today' : 'Close Shift'}
        </button>
      </div>

      {/* FAB — CASH ENTRY BUTTON */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={() => setCashEntryModalOpen(true)}
          className="px-5 py-3 bg-indigo-100 border border-indigo-300 text-[#111827] rounded-full text-xs font-bold shadow-xl hover:bg-indigo-200 transition-all flex items-center space-x-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#2563EB]" />
          <span>+ Cash Entry</span>
        </button>
      </div>

      {/* CASH ENTRY MODAL */}
      {cashEntryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-sm w-full p-5 shadow-2xl relative space-y-4 font-sans text-xs">
            
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <h3 className="font-bold text-sm text-[#111827]">Cash Entry</h3>
              <button onClick={() => setCashEntryModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCashEntry} className="space-y-3">
              {/* Type Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('in');
                    setEntryCategory('Cash Sales');
                  }}
                  className={`py-1.5 font-bold rounded-lg text-xs cursor-pointer ${
                    entryType === 'in' ? 'bg-[#2563EB] text-white shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Cash In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('out');
                    setEntryCategory('Expense');
                  }}
                  className={`py-1.5 font-bold rounded-lg text-xs cursor-pointer ${
                    entryType === 'out' ? 'bg-red-600 text-white shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Cash Out
                </button>
              </div>

              {/* Amount */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="500"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Category</label>
                <select
                  value={entryCategory}
                  onChange={(e) => setEntryCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#2563EB]"
                >
                  {entryType === 'in' ? (
                    <>
                      <option value="Cash Sales">Cash Sales</option>
                      <option value="Advance">Advance</option>
                      <option value="Other">Other</option>
                    </>
                  ) : (
                    <>
                      <option value="Expense">Expense</option>
                      <option value="Petty Cash">Petty Cash</option>
                      <option value="Refund">Refund</option>
                      <option value="Other">Other</option>
                    </>
                  )}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Milk & curd purchase"
                  value={entryDescription}
                  onChange={(e) => setEntryDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Date */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCashEntryModalOpen(false)}
                  className="flex-1 py-2.5 bg-gray-100 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 cursor-pointer shadow-xs"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLOSE SHIFT MODAL */}
      {closeShiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-xs w-full p-5 shadow-2xl text-center space-y-3 font-sans">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-gray-900">Close shift for {dateKey}?</h3>
              <p className="text-xs text-gray-600 mt-1">
                {isStaff ? 'The count you entered will be saved with this shift.' : `Opening: ₹${currentOpening} | Closing: ₹${closingBalance}`}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">
                This will lock today&apos;s cash drawer entries.
              </p>
            </div>

            <p className="text-left text-xs font-semibold text-gray-800">Staff meals today: ₹{mealsTotal.toFixed(0)}</p>
            {difference !== null && Math.round(difference * 100) / 100 !== 0 && (
              <div className="space-y-1 text-left">
                <label htmlFor="close-reason" className="block text-xs font-bold text-gray-800">Reason for the difference *</label>
                <select id="close-reason" value={closeReason} onChange={(e) => setCloseReason(e.target.value)} className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs font-semibold text-gray-900">
                  <option value="">Choose…</option>
                  {['Counting error', 'Customer gave wrong change', 'Petty cash not entered', 'Unknown', 'Other'].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            )}
            {voidsToday > 0 && (
              <label className="flex items-center gap-2 text-left text-xs font-bold text-gray-900">
                <input type="checkbox" checked={voidsConfirmed} onChange={(e) => setVoidsConfirmed(e.target.checked)} />
                Today&apos;s {voidsToday} void{voidsToday === 1 ? '' : 's'} are legitimate
              </label>
            )}

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setCloseShiftModalOpen(false)}
                className="flex-1 py-2 bg-gray-100 border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCloseShift}
                className="flex-1 py-2 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 cursor-pointer shadow-xs"
              >
                Close Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {mealOpen && (
        <StaffMealModal
          onClose={() => setMealOpen(false)}
          onRecorded={(message) => {
            setMealOpen(false);
            setToastMessage(`${message} ✅`);
          }}
        />
      )}

      {showOpenShift && (
        <ShiftOpenModal
          date={dateKey}
          onClose={() => setShowOpenShift(false)}
          onOpened={() => {
            setShowOpenShift(false);
            setToastMessage("Today's shift is open. 🟢");
          }}
        />
      )}

      {cashDropOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-base font-black text-[#111827]">Cash drop</h2>
            <p className="text-xs font-semibold text-gray-700">Take cash out of the drawer when it is too full. A manager counts it and approves.</p>
            <div>
              <label htmlFor="drop-amount" className="mb-1 block text-xs font-bold text-gray-800">Amount taken out (₹)</label>
              <input id="drop-amount" inputMode="decimal" value={dropAmount} onChange={(e) => setDropAmount(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900" />
            </div>
            <div>
              <label htmlFor="drop-reason" className="mb-1 block text-xs font-bold text-gray-800">Reason</label>
              <select id="drop-reason" value={dropReason} onChange={(e) => setDropReason(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900">
                <option value="">Choose…</option>
                <option value="Drawer too full">Drawer too full</option>
                <option value="Moved to safe">Moved to safe</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setCashDropOpen(false)} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Cancel</button>
              <button type="button" onClick={continueCashDrop} className="flex-1 rounded-xl bg-[#2563EB] py-2.5 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer">Continue</button>
            </div>
          </div>
        </div>
      )}

      {pendingDrop && (
        <ManagerPinModal
          title="Manager approval for cash drop"
          message={`Take ₹${pendingDrop.amount} out of the drawer (${pendingDrop.reason}). A manager or the owner must approve it.`}
          endpoint="/api/theft/cash-drop"
          payload={pendingDrop}
          submitLabel="Approve cash drop"
          onApproved={() => {
            const amt = pendingDrop.amount;
            setPendingDrop(null);
            setToastMessage(`Cash drop of ₹${amt} recorded. ✅`);
          }}
          onCancel={() => setPendingDrop(null)}
        />
      )}

      {pendingCashEntry && (
        <ManagerPinModal
          title="Manager approval for cash entry"
          message={`Record cash ${pendingCashEntry.type === 'in' ? 'in' : 'out'} of ₹${pendingCashEntry.amount}. A manager or the owner must approve it.`}
          endpoint="/api/theft/cash-entry"
          payload={pendingCashEntry}
          submitLabel="Approve and record"
          onApproved={() => {
            const p = pendingCashEntry;
            setPendingCashEntry(null);
            finishCashEntry(true, p.amount, p.type);
          }}
          onCancel={() => setPendingCashEntry(null)}
        />
      )}

      {pendingShift && (
        <ManagerPinModal
          title="Manager approval for the cash count"
          message={`The cash counted does not match the expected cash by ₹${Math.abs(pendingShift.difference)} (${pendingShift.difference < 0 ? 'short' : 'over'}). A manager or the owner must approve it before the shift closes.`}
          endpoint="/api/theft/shift-approval"
          payload={{ shift_id: pendingShift.id, difference: pendingShift.difference }}
          submitLabel="Approve and close"
          onApproved={(approvalId) => {
            const p = pendingShift;
            setPendingShift(null);
            finishCloseShift(p.id, approvalId, p.difference);
          }}
          onCancel={() => setPendingShift(null)}
        />
      )}

      {/* TOAST */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
