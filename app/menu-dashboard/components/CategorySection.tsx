"use client";

import React, { useState } from 'react';
import { MenuCategory, MenuItem } from '@/types';
import { ItemRow } from './ItemRow';
import { Trash2 } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { ConfirmDeleteModal } from '@/components/ui/ConfirmDeleteModal';

interface CategorySectionProps {
  category: MenuCategory;
  items: MenuItem[];
  onEditItem: (item: MenuItem) => void;
  onError: (msg: string) => void;
}

export const CategorySection: React.FC<CategorySectionProps> = ({
  category,
  items,
  onEditItem,
  onError,
}) => {
  const { deleteCategory } = useAppState();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  return (
    <div className="bg-white border border-gray-200 rounded-xl mb-4 p-4 shadow-xs space-y-3 font-sans">
      {/* Category Header Row */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <h3 className="font-bold text-lg text-nx-blue uppercase tracking-wide">
          {category.name}
        </h3>
        
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="p-1 rounded-md text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
            title="Delete Category"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Items List */}
      <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <ItemRow key={item.id} item={item} onEdit={onEditItem} onError={onError} />
        ))}

        {items.length === 0 && (
          <div className="text-center py-4 text-xs text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            No items in this category yet. Tap &quot;+ Add Item&quot; below to create one.
          </div>
        )}
      </div>

      {/* Professional Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        title="Delete Category"
        message={`Are you sure you want to delete "${category.name}" and all its ${items.length} items? This action will remove them from your menu.`}
        onConfirm={async () => {
          const ok = await deleteCategory(category.id);
          if (!ok) onError('Could not delete this category. Check your permissions or connection.');
        }}
        onClose={() => setShowDeleteModal(false)}
      />
    </div>
  );
};
