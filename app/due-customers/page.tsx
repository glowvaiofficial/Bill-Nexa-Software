"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { 
  Search, 
  X, 
  Phone, 
  UserPlus, 
  Pencil,
  Share2, 
  Filter 
} from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { Customer } from '@/types';

export default function DueCustomersPage() {
  const { orders, customers, addCustomer, settleCustomerDue } = useAppState();

  // Top Tabs: Due Customers | All Customers
  const [activeTab, setActiveTab] = useState<'due' | 'all'>('due');

  // Search queries
  const [dueSearch, setDueSearch] = useState('');
  const [allSearch, setAllSearch] = useState('');

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [settleModalCustomer, setSettleModalCustomer] = useState<Customer | null>(null);
  const [settleAmountInput, setSettleAmountInput] = useState('');
  const [settleMethod, setSettleMethod] = useState<'cash' | 'upi' | 'card'>('cash');
  const [settling, setSettling] = useState(false);

  // Add Customer Form state
  const [formMobile, setFormMobile] = useState('');
  const [formName, setFormName] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCurrentDue, setFormCurrentDue] = useState('');
  const [formCreditLimit, setFormCreditLimit] = useState('5000');

  const [toastMessage, setToastMessage] = useState('');

  // Calculations
  const dueCustomersList = customers.filter((c) => c.total_due > 0);
  const totalOutstandingDue = customers.reduce((sum, c) => sum + c.total_due, 0);
  const todayStr = new Date().toISOString().split('T')[0];
  const todaysDueOrders = orders.filter(
    (o) => o.payment_method === 'due' && !o.is_deleted && o.created_at.startsWith(todayStr)
  );
  const todaysDueAmount = todaysDueOrders.reduce((sum, o) => sum + o.total, 0);
  const todaysDueCustomerPhones = new Set(todaysDueOrders.map((o) => o.customer_phone).filter(Boolean));
  const todaysDueCustomersCount = todaysDueCustomerPhones.size;

  // Filtered lists
  const filteredDueCustomers = dueCustomersList.filter((c) =>
    c.name.toLowerCase().includes(dueSearch.toLowerCase()) ||
    c.phone.includes(dueSearch)
  );

  const filteredAllCustomers = customers.filter((c) =>
    c.name.toLowerCase().includes(allSearch.toLowerCase()) ||
    c.phone.includes(allSearch)
  );

  // Handle Add Customer
  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMobile || !formName) return;

    const ok = await addCustomer({
      name: formName,
      phone: formMobile,
      address: formAddress,
      email: formEmail,
      total_due: parseFloat(formCurrentDue) || 0,
      credit_limit: parseFloat(formCreditLimit) || 5000,
      opening_due: parseFloat(formCurrentDue) || 0,
      visits_count: 1,
      total_spend: 0,
    });

    if (!ok) {
      setToastMessage('Could not save this customer. Check your connection and try again.');
      return;
    }

    setFormMobile('');
    setFormName('');
    setFormAddress('');
    setFormEmail('');
    setFormCurrentDue('');
    setFormCreditLimit('5000');
    setAddModalOpen(false);
    setToastMessage(`Customer "${formName}" added successfully! ✅`);
  };

  // Handle Settle Due
  const handleRecordSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleModalCustomer || !settleAmountInput) return;

    const amt = parseFloat(settleAmountInput);
    if (isNaN(amt) || amt <= 0) return;

    if (settling) return;
    setSettling(true);
    const failure = await settleCustomerDue(settleModalCustomer.id, amt, settleMethod);
    setSettling(false);
    if (failure) {
      setToastMessage(failure);
      return;
    }
    setSettleMethod('cash');
    setSettleAmountInput('');
    setSettleModalCustomer(null);
    setToastMessage(`Recorded payment of ₹${amt} for ${settleModalCustomer.name}! ✅`);
  };

  return (
    <div className="space-y-4 bg-white min-h-screen pb-16 font-sans select-none">
      
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
        <h1 className="text-xl font-bold text-[#111827]">Due & Customers</h1>
        <button
          type="button"
          onClick={() => setToastMessage('Customer ledger link copied!')}
          className="p-2 text-gray-500 hover:text-[#2563EB] transition-colors cursor-pointer"
          title="Share Ledger"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      {/* TOP TABS: Due Customers | All Customers */}
      <div className="flex border-b border-[#E5E7EB]">
        <button
          onClick={() => setActiveTab('due')}
          className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'due'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Due Customers
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'all'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          All Customers
        </button>
      </div>

      {/* TAB 1 — DUE CUSTOMERS */}
      {activeTab === 'due' && (
        <div className="space-y-4">
          
          {/* + Add Credit/Due Customer Button */}
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="w-full py-3 bg-[#2563EB] text-white rounded-2xl text-xs font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Credit/Due Customer</span>
          </button>

          {/* KPI SUMMARY CARD */}
          <div className="bg-[#EEF2FF] border border-indigo-100 rounded-2xl p-4 shadow-xs space-y-3">
            <div>
              <div className="text-xs font-medium text-gray-600">Total Outstanding Due</div>
              <div className="text-2xl font-bold text-emerald-600 mt-0.5">
                ₹{totalOutstandingDue.toFixed(2)}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                Total {dueCustomersList.length} Due Customers
              </div>
            </div>

            <hr className="border-indigo-200/60" />

            <div>
              <div className="text-xs font-medium text-gray-600">Today&apos;s Outstanding Due</div>
              <div className="text-2xl font-bold text-emerald-600 mt-0.5">
                ₹{todaysDueAmount.toFixed(2)}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                Today {todaysDueCustomersCount} Due Customers
              </div>
            </div>
          </div>

          {/* SEARCH BAR */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or mobile"
              value={dueSearch}
              onChange={(e) => setDueSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#F3F4F6] border border-transparent rounded-xl text-xs text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* DUE CUSTOMERS LIST */}
          <div className="space-y-3">
            {filteredDueCustomers.map((cust) => (
              <div key={cust.id} className="bg-white border border-[#E5E7EB] rounded-2xl p-4 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-bold text-sm text-[#111827]">{cust.name}</div>
                  <div className="text-xs text-gray-500 flex items-center space-x-1">
                    <Phone className="w-3 h-3 text-gray-400" />
                    <span>{cust.phone}</span>
                  </div>
                  {cust.credit_limit && (
                    <div className="text-[10px] text-gray-400">
                      Limit: ₹{cust.credit_limit}
                    </div>
                  )}
                </div>

                <div className="text-right space-y-1">
                  <div className="text-sm font-bold text-red-600">
                    ₹{cust.total_due.toFixed(2)}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSettleModalCustomer(cust);
                      setSettleAmountInput(cust.total_due.toString());
                    }}
                    className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    Clear Due
                  </button>
                </div>
              </div>
            ))}

            {filteredDueCustomers.length === 0 && (
              <div className="text-center py-10 px-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-500 space-y-1">
                <p className="text-xs font-semibold">No credit customers found.</p>
                <p className="text-[11px] text-gray-400">
                  Use &quot;+ Add Credit/Due Customer&quot; above, or attach one from the Place Order cart.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2 — ALL CUSTOMERS */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          
          {/* SEARCH BAR + FILTER ICON */}
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Name or mobile..."
                value={allSearch}
                onChange={(e) => setAllSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F3F4F6] border border-transparent rounded-xl text-xs text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none transition-all placeholder:text-gray-400"
              />
            </div>
            <button
              type="button"
              className="p-2.5 bg-[#F3F4F6] border border-transparent rounded-xl text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer"
              title="Filter"
            >
              <Filter className="w-4 h-4" />
            </button>
          </div>

          {/* ALL CUSTOMERS CARDS */}
          <div className="space-y-2.5">
            {filteredAllCustomers.map((cust) => (
              <div key={cust.id} className="bg-[#EEF2FF] border border-indigo-100 rounded-2xl p-4 shadow-xs space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm text-[#111827]">{cust.name}</div>
                    <div className="text-xs text-gray-600 flex items-center space-x-1 mt-0.5">
                      <Phone className="w-3.5 h-3.5 text-gray-500" />
                      <span>{cust.phone}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setToastMessage(`Editing ${cust.name}`)}
                      className="p-1.5 text-gray-600 hover:text-[#2563EB] transition-colors cursor-pointer"
                      title="Edit Customer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs pt-1 border-t border-indigo-200/60 text-gray-600 font-medium">
                  <span>Visits: <strong>{cust.visits_count || 1}</strong></span>
                  <span>Spend: <strong>₹{cust.total_spend || 0}</strong></span>
                  <span>Due: <strong className={cust.total_due > 0 ? 'text-red-600' : 'text-emerald-600'}>₹{cust.total_due}</strong></span>
                </div>
              </div>
            ))}

            {filteredAllCustomers.length === 0 && (
              <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-400 text-xs">
                No registered customers match your search.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Add Credit/Due Customer */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-[#EEF2FF] border border-indigo-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative space-y-4 font-sans text-xs">
            
            <div className="flex items-center justify-between border-b border-indigo-200/80 pb-3">
              <h3 className="font-bold text-base text-[#111827]">Add Credit/Due Customer</h3>
              <button onClick={() => setAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3">
              
              {/* Lookup Mobile Number */}
              <div>
                <label className="block text-[11px] font-bold text-[#2563EB] mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 9441782469"
                  value={formMobile}
                  onChange={(e) => setFormMobile(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#2563EB] rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="pt-2 border-t border-indigo-200/80">
                <div className="text-xs font-bold text-[#111827] flex items-center space-x-1 mb-2">
                  <UserPlus className="w-4 h-4 text-[#2563EB]" />
                  <span>New Credit Customer</span>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Customer Full Name"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-[#111827]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Address (Optional)</label>
                    <input
                      type="text"
                      placeholder="Area / Street Address"
                      value={formAddress}
                      onChange={(e) => setFormAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-[#111827]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Email (Optional)</label>
                    <input
                      type="email"
                      placeholder="customer@email.com"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-[#111827]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Current Due (Optional)</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={formCurrentDue}
                      onChange={(e) => setFormCurrentDue(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-[#111827]"
                    />
                    <span className="text-[10px] text-gray-400 block mt-0.5">
                      Old outstanding due, if any — added as Opening Due
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Credit/Due Limit *</label>
                    <input
                      type="number"
                      required
                      placeholder="5000"
                      value={formCreditLimit}
                      onChange={(e) => setFormCreditLimit(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-[#111827]"
                    />
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-3 bg-[#2563EB] text-white rounded-2xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Settle Due */}
      {settleModalCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-xs w-full p-5 shadow-2xl relative space-y-3 font-sans text-xs">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <h3 className="font-bold text-sm text-[#111827]">Settle Due for {settleModalCustomer.name}</h3>
              <button onClick={() => setSettleModalCustomer(null)} className="text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSettlement} className="space-y-3">
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-900">
                Current Due: <strong className="text-base">₹{settleModalCustomer.total_due.toFixed(2)}</strong>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Amount Received (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={settleModalCustomer.total_due}
                  value={settleAmountInput}
                  onChange={(e) => setSettleAmountInput(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold text-[#111827]"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Received by</label>
                <select
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value as 'cash' | 'upi' | 'card')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold text-[#111827] bg-white"
                >
                  <option value="cash">Cash (goes into the cash drawer)</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
              </div>

              <div className="flex space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSettleModalCustomer(null)}
                  className="flex-1 py-2 bg-gray-100 border border-gray-300 rounded-xl font-bold text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={settling}
                  className="flex-1 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 disabled:opacity-60"
                >
                  {settling ? 'Recording…' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
