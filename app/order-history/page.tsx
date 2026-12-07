"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { roleCan } from '@/lib/staffPermissions';
import { Printer, ChevronDown, ChevronUp, Search, Trash2, RotateCcw } from 'lucide-react';
import { ReceiptModal } from '@/components/pos/ReceiptModal';
import { VoidOrderModal } from '@/components/theft/VoidOrderModal';
import { Order } from '@/types';
import { Toast } from '@/components/ui/Toast';

export default function OrderHistoryPage() {
  const { orders, deleteOrder, activeStaff, userProfile } = useAppState();
  // A staff member sees the void button only if their role may void (see Roles & Permissions).
  const canVoid = !activeStaff || roleCan(userProfile?.role_permissions, activeStaff.role, 'void_orders');

  // Filters
  const [modeFilter, setModeFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [byFilter, setByFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [customerSearch, setCustomerSearch] = useState<string>('');

  // Expanded card state & selected receipt for print modal
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);

  // Delete modal state
  const [deleteModalOrder, setDeleteModalOrder] = useState<Order | null>(null);

  // Pagination state
  const [pageLimit, setPageLimit] = useState(20);

  const [toastMessage, setToastMessage] = useState('');

  // Filter Orders
  const filteredOrders = orders.filter((ord) => {
    // Mode Filter
    if (modeFilter !== 'all') {
      if (modeFilter === 'table' && ord.type !== 'dine-in') return false;
      if (modeFilter === 'pickup' && ord.type !== 'takeaway') return false;
      if (modeFilter === 'delivery' && ord.type !== 'delivery') return false;
    }

    // Payment Filter
    if (paymentFilter !== 'all') {
      if (ord.payment_method !== paymentFilter) return false;
    }

    // Status Filter (Deleted vs Active)
    if (statusFilter === 'deleted') {
      if (!ord.is_deleted) return false;
    } else {
      if (ord.is_deleted) return false;
    }

    // Customer / Search Filter
    if (byFilter === 'customer' && customerSearch) {
      const nameMatch = ord.customer_name?.toLowerCase().includes(customerSearch.toLowerCase());
      const phoneMatch = ord.customer_phone?.includes(customerSearch);
      const orderNumMatch = ord.order_number.toLowerCase().includes(customerSearch.toLowerCase());
      if (!nameMatch && !phoneMatch && !orderNumMatch) return false;
    }

    return true;
  });

  const visibleOrders = filteredOrders.slice(0, pageLimit);

  // Calculate Group Totals for summary headers
  const totalAmount = filteredOrders.reduce((sum, o) => sum + o.total, 0);

  // Handle Order Deletion
  const confirmDelete = () => {
    if (deleteModalOrder) {
      deleteOrder(deleteModalOrder.id);
      setToastMessage(`Order #${deleteModalOrder.order_number} marked as deleted! 🗑️`);
      setDeleteModalOrder(null);
    }
  };

  return (
    <div className="space-y-4 bg-white min-h-screen pb-16 font-sans select-none">
      
      {/* HEADER */}
      <div className="flex items-center space-x-3 border-b border-[#E5E7EB] pb-3">
        <h1 className="text-xl font-bold text-[#111827]">Order History</h1>
      </div>

      {/* 4 FILTER DROPDOWNS ROW */}
      <div className="flex flex-wrap items-center gap-2">
        
        {/* Dropdown 1 — MODE */}
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="bg-white border border-[#D1D5DB] text-[#111827] px-3 py-1.5 rounded-full text-xs font-semibold focus:outline-none cursor-pointer shadow-xs"
        >
          <option value="all">Mo... (All Modes) ▼</option>
          <option value="table">● Table</option>
          <option value="pickup">● Pick Up</option>
          <option value="delivery">● Delivery</option>
        </select>

        {/* Dropdown 2 — PAYMENT */}
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="bg-white border border-[#D1D5DB] text-[#111827] px-3 py-1.5 rounded-full text-xs font-semibold focus:outline-none cursor-pointer shadow-xs"
        >
          <option value="all">Pa... (All Payments) ▼</option>
          <option value="cash">● Cash</option>
          <option value="upi">● UPI</option>
          <option value="card">● Card</option>
          <option value="due">● Credit / Due</option>
        </select>

        {/* Dropdown 3 — BY */}
        <select
          value={byFilter}
          onChange={(e) => setByFilter(e.target.value)}
          className="bg-white border border-[#D1D5DB] text-[#111827] px-3 py-1.5 rounded-full text-xs font-semibold focus:outline-none cursor-pointer shadow-xs"
        >
          <option value="all">By... (All Orders) ▼</option>
          <option value="customer">● Per Customer</option>
        </select>

        {/* Dropdown 4 — STATUS */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border border-[#D1D5DB] text-[#111827] px-3 py-1.5 rounded-full text-xs font-semibold focus:outline-none cursor-pointer shadow-xs"
        >
          <option value="all">St... (All Status) ▼</option>
          <option value="deleted">● Only Deleted</option>
        </select>

        {/* Live Search if Per Customer selected */}
        {byFilter === 'customer' && (
          <div className="relative w-full sm:w-56 mt-1 sm:mt-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search customer name or phone..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1 bg-gray-50 border border-gray-300 rounded-full text-xs text-[#111827] focus:bg-white focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        )}
      </div>

      {/* SUMMARY HEADER */}
      <div className="bg-blue-50/90 border border-blue-100 rounded-xl p-3 flex justify-between items-center text-sm font-bold text-[#2563EB]">
        <span>{new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        <span>Amount: ₹{totalAmount.toLocaleString('en-IN')}</span>
        <span>Orders: {filteredOrders.length}</span>
      </div>

      {/* ORDER CARDS LIST */}
      <div className="space-y-2.5">
        {visibleOrders.map((ord) => {
          const isExpanded = expandedOrderId === ord.id;
          const cleanOrdNum = ord.order_number.replace('HFC-', '');
          const tokenNum = `Token ${cleanOrdNum}`;
          const isDeleted = ord.is_deleted;

          return (
            <div
              key={ord.id}
              className={`bg-gray-100 rounded-xl p-4 shadow-xs transition-all ${
                isDeleted ? 'opacity-70 border border-red-200 bg-red-50/40' : ''
              }`}
            >
              {/* Card Header Row */}
              <div className="flex items-start justify-between gap-3">
                
                {/* Left Column: Order Type & Token */}
                <div className="w-28 shrink-0">
                  <div className={`font-bold text-sm ${isDeleted ? 'line-through text-red-600' : 'text-[#2563EB]'}`}>
                    {ord.type === 'dine-in' ? `Table: ${ord.table_number || 'N/A'}` :
                     ord.type === 'takeaway' ? 'Pick Up:' : 'Delivery:'}
                  </div>
                  <div className="text-xs text-gray-500 font-medium">{tokenNum}</div>
                  {isDeleted && (
                    <span className="inline-block mt-1 px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-[10px] font-bold">
                      Deleted
                    </span>
                  )}
                </div>

                {/* Middle Column: Items list preview */}
                <div className="flex-1 min-w-0">
                  <div className="space-y-0.5 text-xs text-[#111827]">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className={`truncate font-medium ${isDeleted ? 'line-through text-gray-400' : ''}`}>
                        {it.qty}x {it.item_name}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Column: Action icons */}
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedReceiptOrder(ord)}
                    className="p-2 bg-blue-50 text-[#2563EB] rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                    title="Print Receipt"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                    className="p-2 bg-white border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    title="Expand details"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* EXPANDED STATE */}
              {isExpanded && (
                <div className="mt-4 pt-3 border-t border-[#E5E7EB] space-y-3 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-gray-600">
                    <div>
                      <span className="block text-[10px] text-gray-400 font-semibold">ORDER ID</span>
                      <span className="font-bold text-[#111827]">{ord.order_number}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-gray-400 font-semibold">TIME PLACED</span>
                      <span className="font-medium text-[#111827]">
                        {new Date(ord.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-gray-400 font-semibold">PAYMENT MODE</span>
                      <span className="font-bold uppercase text-[#2563EB]">{ord.payment_method}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-gray-400 font-semibold">TOTAL AMOUNT</span>
                      <span className="font-bold text-sm text-[#2563EB]">₹{(Number(ord.total) || 0).toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Customer Info */}
                  {(ord.customer_name || ord.customer_phone) && (
                    <div className="bg-white p-2.5 rounded-lg border border-gray-200 flex justify-between">
                      <div>
                        <span className="text-gray-500 font-medium">Customer: </span>
                        <span className="font-bold text-[#111827]">{ord.customer_name || 'Walk-in Guest'}</span>
                      </div>
                      {ord.customer_phone && (
                        <div className="text-gray-500">
                          Ph: <span className="font-semibold text-gray-800">{ord.customer_phone}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Special instructions */}
                  {ord.special_request && (
                    <div className="bg-amber-50 p-2 rounded-lg border border-amber-200 text-amber-900 text-[11px]">
                      <strong>Special Request:</strong> &quot;{ord.special_request}&quot;
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedReceiptOrder(ord)}
                      className="px-3 py-1.5 bg-[#2563EB] text-white rounded-lg font-bold text-xs hover:bg-blue-700 transition-colors flex items-center space-x-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reprint Bill</span>
                    </button>

                    {!ord.is_deleted && canVoid && (
                      <button
                        type="button"
                        onClick={() => setDeleteModalOrder(ord)}
                        className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-bold text-xs hover:bg-red-700 transition-colors flex items-center space-x-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Order</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {visibleOrders.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-400">
            No orders match your selected filter options.
          </div>
        )}
      </div>

      {/* PAGINATION LOAD MORE */}
      {filteredOrders.length > visibleOrders.length && (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => setPageLimit((prev) => prev + 20)}
            className="px-6 py-2.5 border border-[#2563EB] text-[#2563EB] bg-white rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors shadow-2xs cursor-pointer"
          >
            Load More Orders ({filteredOrders.length - visibleOrders.length} remaining)
          </button>
        </div>
      )}

      {/* RECEIPT MODAL */}
      <ReceiptModal order={selectedReceiptOrder} onClose={() => setSelectedReceiptOrder(null)} />

      {/* CONFIRM DELETE MODAL */}
      {deleteModalOrder && (
        <VoidOrderModal
          order={deleteModalOrder}
          onClose={() => setDeleteModalOrder(null)}
          onDone={() => {
            setToastMessage(`Bill #${deleteModalOrder.order_number} voided and logged.`);
            setDeleteModalOrder(null);
          }}
        />
      )}

      {/* TOAST */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
