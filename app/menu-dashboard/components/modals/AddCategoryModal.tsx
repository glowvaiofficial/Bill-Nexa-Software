"use client";

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAppState } from '@/lib/store';

interface AddCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessToast: (msg: string) => void;
}

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
  isOpen,
  onClose,
  onSuccessToast,
}) => {
  const { addCategory } = useAppState();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;

    setSaving(true);
    const ok = await addCategory(name.trim());
    setSaving(false);

    if (!ok) {
      onSuccessToast('Could not save this category. Check your connection and try again.');
      return;
    }
    onSuccessToast('Category created!');
    setName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4 font-sans">
        
        {/* Title & Close */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <h3 className="font-bold text-base text-nx-ink">Create New Category</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-nx-ink">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Category Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. STARTERS, DESSERTS..."
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-sm text-nx-ink focus:outline-none focus:ring-2 focus:ring-nx-blue uppercase font-semibold"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-nx-blue text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving…' : 'Create Category'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
