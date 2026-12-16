"use client";

import React, { useState, useEffect } from 'react';
import { X, Upload } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { MenuItem } from '@/types';
import { filterMenuCardData } from '@/lib/menuCards';

interface AddItemModalProps {
  isOpen: boolean;
  itemToEdit?: MenuItem | null;
  onClose: () => void;
  onSuccessToast: (msg: string) => void;
}

export const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  itemToEdit,
  onClose,
  onSuccessToast,
}) => {
  const { categories, menuItems, activeMenu, addMenuItem, updateMenuItem } = useAppState();
  const { categories: activeMenuCategories } = filterMenuCardData(categories, menuItems, activeMenu);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [halfPrice, setHalfPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [station, setStation] = useState<'kitchen' | 'bar'>('kitchen');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (itemToEdit) {
      setName(itemToEdit.name);
      setCategoryId(itemToEdit.category_id);
      setPrice(String(itemToEdit.price));
      setHalfPrice(itemToEdit.half_price ? String(itemToEdit.half_price) : '');
      setImageUrl(itemToEdit.image_url || '');
      setStation(itemToEdit.station === 'bar' ? 'bar' : 'kitchen');
    } else {
      setName('');
      setCategoryId(activeMenuCategories[0]?.id || '');
      setPrice('');
      setHalfPrice('');
      setImageUrl('');
      setStation('kitchen');
    }
    // Only reset when the modal opens or target item changes; ignore background menuItems snapshots.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemToEdit?.id, isOpen]);

  if (!isOpen) return null;

  // Compress uploaded photo to a small JPEG Data URL so it persists in Firestore across devices/reloads.
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 240;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setImageUrl(canvas.toDataURL('image/jpeg', 0.75));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(price);
    const parsedHalf = halfPrice.trim() ? Number(halfPrice) : null;
    if (!name.trim() || !(parsedPrice > 0) || saving) return;
    if (parsedHalf !== null && !(parsedHalf > 0)) {
      onSuccessToast('Half price must be above zero.');
      return;
    }
    setSaving(true);

    const ok = itemToEdit
      ? await updateMenuItem(itemToEdit.id, {
          name: name.trim(),
          category_id: categoryId || activeMenuCategories[0]?.id,
          price: parsedPrice,
          half_price: parsedHalf,
          image_url: imageUrl,
          station,
        })
      : await addMenuItem({
          name: name.trim(),
          category_id: categoryId || activeMenuCategories[0]?.id || 'cat-1',
          price: parsedPrice,
          half_price: parsedHalf,
          image_url: imageUrl || '',
          is_available: true,
          stock: 50,
          station,
        });

    setSaving(false);
    if (!ok) {
      onSuccessToast('Could not save this item. Check your connection and try again.');
      return;
    }
    onSuccessToast(itemToEdit ? 'Item updated!' : 'Item added!');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <h3 className="font-bold text-base text-nx-ink">
            {itemToEdit ? 'Edit Menu Item' : 'Add Menu Item'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-nx-ink">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section — FORM FIELDS */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          
          {/* Field 1: Category */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-xs font-semibold text-nx-ink focus:outline-none focus:ring-2 focus:ring-nx-blue"
            >
              {activeMenuCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Field 2: Item Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Item Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chicken Biryani"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-xs text-nx-ink focus:outline-none focus:ring-2 focus:ring-nx-blue"
            />
          </div>

          {/* Field 3: Item Photo */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Item Photo (optional)</label>
            <label className="border-2 border-dashed border-gray-300 hover:border-nx-blue rounded-xl p-3 flex items-center justify-center space-x-2 cursor-pointer bg-gray-50/50 hover:bg-blue-50/30 transition-colors">
              {imageUrl ? (
                <div className="flex items-center space-x-3">
                  <img src={imageUrl} alt="Preview" className="w-12 h-12 object-cover rounded-lg border border-gray-200" />
                  <span className="text-xs text-nx-blue font-semibold">Change photo</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-xs text-gray-400">
                  <Upload className="w-4 h-4 text-nx-blue" />
                  <span>Tap to upload photo</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>

          {/* Field 4: Price */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Price (₹)</label>
            <input
              type="number"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 199"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-xs font-bold text-nx-ink focus:outline-none focus:ring-2 focus:ring-nx-blue"
            />
          </div>

          {/* Field 5: Half Price / Variant */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Half Price / Variant (optional)
            </label>
            <input
              type="number"
              value={halfPrice}
              onChange={(e) => setHalfPrice(e.target.value)}
              placeholder="e.g. 129 (leave blank if single price)"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-xs text-nx-ink focus:outline-none focus:ring-2 focus:ring-nx-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Prepared at</label>
            <div className="grid grid-cols-2 gap-2">
              {(['kitchen', 'bar'] as const).map((s) => (
                <button key={s} type="button" onClick={() => setStation(s)} className={`rounded-md border px-3 py-2 text-xs font-semibold ${station === s ? 'border-nx-blue bg-blue-50 text-nx-blue-dark' : 'border-gray-300 bg-white text-gray-600'}`}>
                  {s === 'kitchen' ? 'Kitchen' : 'Bar'}
                </button>
              ))}
            </div>
          </div>

          {/* Buttons */}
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
              {saving ? 'Saving…' : itemToEdit ? 'Save Changes' : 'Save Item'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
