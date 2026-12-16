"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { Plus, AlertTriangle, CheckCircle2, X, Trash2 } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';

export default function RawMaterialsPage() {
  const { rawMaterials, addRawMaterial, updateRawMaterialQty, deleteRawMaterial, activeStaff } = useAppState();
  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [quantity, setQuantity] = useState('');
  const [minThreshold, setMinThreshold] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !name.trim() || quantity === '' || saving) return;
    const qty = Number(quantity);
    const min = minThreshold === '' ? 5 : Number(minThreshold);
    if (!(qty >= 0) || !(min >= 0)) {
      setToast('Quantities must be zero or above.');
      return;
    }
    setSaving(true);
    const ok = await addRawMaterial({
      name: name.trim(),
      unit,
      quantity: qty,
      min_threshold: min,
    });
    setSaving(false);
    if (!ok) {
      setToast('Could not save raw material. Check permissions or connection.');
      return;
    }
    setName('');
    setQuantity('');
    setMinThreshold('');
    setShowModal(false);
    setToast('Raw material added.');
  };

  const commitQty = async (id: string, nextQty: number) => {
    const clamped = Math.max(0, Number.isFinite(nextQty) ? nextQty : 0);
    const ok = await updateRawMaterialQty(id, clamped);
    if (!ok) {
      setToast('Could not update quantity. Check your connection.');
      return;
    }
    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleDelete = async (id: string, matName: string) => {
    if (!canManage || !confirm(`Delete ${matName}?`)) return;
    const ok = await deleteRawMaterial(id);
    setToast(ok ? `${matName} deleted.` : 'Could not delete raw material.');
  };

  return (
    <div className="space-y-6 bg-white">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl font-bold text-nx-ink">Raw Material Inventory</h1>
          <p className="text-xs text-gray-400">
            Track kitchen raw ingredients (Rice, Oil, Meat, Spices, Dairy) & receive replenishment alerts.
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-nx-blue text-white rounded-xl text-xs font-semibold hover:bg-indigo-800 transition-colors flex items-center space-x-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Raw Material</span>
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-gray-400 uppercase text-[11px]">
              <th className="p-3 font-semibold">Material Name</th>
              <th className="p-3 font-semibold">Current Quantity</th>
              <th className="p-3 font-semibold">Min Threshold</th>
              <th className="p-3 font-semibold">Stock Status</th>
              <th className="p-3 font-semibold text-right">Update Qty</th>
            </tr>
          </thead>
          <tbody>
            {rawMaterials.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-400">
                  No raw materials added yet.
                </td>
              </tr>
            ) : rawMaterials.map((rm) => {
              const isLow = rm.quantity <= rm.min_threshold;
              const draftVal = drafts[rm.id] ?? String(rm.quantity);
              return (
                <tr key={rm.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="p-3 font-semibold text-nx-ink">{rm.name}</td>
                  <td className="p-3 font-bold text-sm text-nx-ink">{rm.quantity} {rm.unit}</td>
                  <td className="p-3 text-gray-600">{rm.min_threshold} {rm.unit}</td>
                  <td className="p-3">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center w-fit space-x-1 ${
                      isLow
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {isLow ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      <span>{isLow ? 'Refill Required' : 'Adequate'}</span>
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={draftVal}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [rm.id]: e.target.value }))}
                        onBlur={() => {
                          const n = Number(draftVal);
                          if (drafts[rm.id] !== undefined && Number.isFinite(n) && n !== rm.quantity) void commitQty(rm.id, n);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void commitQty(rm.id, Number(draftVal));
                          }
                        }}
                        className="w-20 px-2 py-1 bg-white border border-gray-300 rounded-md text-xs text-right font-semibold focus:border-nx-blue focus:outline-none"
                      />
                      {drafts[rm.id] !== undefined && Number(draftVal) !== rm.quantity && (
                        <button
                          type="button"
                          onClick={() => void commitQty(rm.id, Number(draftVal))}
                          className="px-2 py-1 rounded-md bg-nx-blue text-white text-[11px] font-bold hover:bg-blue-700"
                        >
                          Save
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(rm.id, rm.name)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded-md"
                          title="Delete material"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h3 className="font-bold text-base text-nx-ink">Add Raw Material</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Material Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Basmati Biryani Rice"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                  >
                    <option value="kg">kg</option>
                    <option value="liters">liters</option>
                    <option value="packets">packets</option>
                    <option value="boxes">boxes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity</label>
                  <input
                    type="number"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="50"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Min Threshold</label>
                  <input
                    type="number"
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(e.target.value)}
                    placeholder="10"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-nx-blue focus:outline-none"
                  />
                </div>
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
                  disabled={saving}
                  className="px-4 py-2 bg-nx-blue text-white rounded-xl text-xs font-semibold hover:bg-indigo-800 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </div>
  );
}
