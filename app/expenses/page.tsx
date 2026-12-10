"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { Plus, X } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';

export default function ExpensesPage() {
  const { expenses, addExpense } = useAppState();
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Raw Materials');
  const [toastMessage, setToastMessage] = useState('');

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    // The amount field had no `min`, unlike the matching input on the cash-drawer page — a
    // negative value could be submitted and silently reduce every expenses total shown on the
    // dashboard and here.
    if (!title || !amount || !(amt > 0)) return;

    const ok = await addExpense({ title, amount: amt, category });
    if (!ok) {
      setToastMessage('Could not save this expense. Check your connection and try again.');
      return;
    }

    setTitle('');
    setAmount('');
    setShowModal(false);
    setToastMessage(`Logged ₹${amt} expense!`);
  };

  return (
    <div className="space-y-6 bg-white">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl font-bold text-nx-ink">Business Expenses Tracker</h1>
          <p className="text-xs text-gray-400">
            Record non-billing expenses (Utilities, Gas, Vendor Payments, Maintenance).
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-nx-blue text-white rounded-xl text-xs font-semibold hover:bg-indigo-800 transition-colors flex items-center space-x-1.5 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Record Expense</span>
        </button>
      </div>

      {/* KPI Card */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs max-w-sm">
        <span className="text-xs font-medium text-gray-400 uppercase">Total Logged Expenses</span>
        <div className="text-2xl font-bold text-nx-ink mt-1">₹{totalExpenses.toLocaleString('en-IN')}</div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-gray-400 uppercase text-[11px]">
              <th className="p-3 font-semibold">Expense Title</th>
              <th className="p-3 font-semibold">Category</th>
              <th className="p-3 font-semibold">Amount</th>
              <th className="p-3 font-semibold text-right">Date</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((exp) => (
              <tr key={exp.id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="p-3 font-semibold text-nx-ink">{exp.title}</td>
                <td className="p-3">
                  <span className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-[11px] font-medium border border-gray-200">
                    {exp.category}
                  </span>
                </td>
                <td className="p-3 font-bold text-sm text-nx-ink">₹{exp.amount}</td>
                <td className="p-3 text-right text-gray-400" suppressHydrationWarning>
                  {new Date(exp.date).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h3 className="font-bold text-base text-nx-ink">Log New Expense</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Commercial Gas Refill"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1850"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                >
                  <option value="Raw Materials">Raw Materials</option>
                  <option value="Utilities">Utilities (Gas/Electricity)</option>
                  <option value="Supplies">Supplies & Packaging</option>
                  <option value="Maintenance">Maintenance & Cleaning</option>
                  <option value="Staff Expenses">Staff Expenses</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-nx-blue text-white rounded-xl text-xs font-semibold hover:bg-indigo-800"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
