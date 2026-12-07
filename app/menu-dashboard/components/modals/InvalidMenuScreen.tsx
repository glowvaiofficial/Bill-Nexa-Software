"use client";

import React from 'react';
import { ShieldAlert, RotateCcw, X } from 'lucide-react';

interface InvalidMenuScreenProps {
  isOpen: boolean;
  reason?: string;
  onRetry: () => void;
  onCancel: () => void;
}

// Shown only when the server has actually confirmed the uploaded photo is not a menu at all —
// not for a blurry or hard-to-read menu, which gets its own, different message as a toast.
export const InvalidMenuScreen: React.FC<InvalidMenuScreenProps> = ({ isOpen, reason, onRetry, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="max-w-md w-full space-y-6 animate-in fade-in duration-200">
        <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shadow-xs">
            <ShieldAlert className="w-8 h-8" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-[#111827]">This doesn&rsquo;t look like a menu</h2>
          <p className="text-xs text-[#6B7280]">
            This tool only reads food and drink menus — a menu card, a price list, or a menu board.
          </p>
        </div>

        {reason && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-left">
            <p className="text-xs font-semibold text-red-800">{reason}</p>
          </div>
        )}

        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-left space-y-1.5 text-xs text-gray-600">
          <p className="font-bold text-gray-800">For a clean read, make sure the photo is:</p>
          <p>• A photo of your own restaurant&rsquo;s menu card, price list, or menu board</p>
          <p>• Bright, straight-on, and in focus</p>
          <p>• Not a person, an unrelated object, or any other kind of document</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 h-11 bg-white border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 h-11 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
          >
            <RotateCcw className="w-4 h-4" /> Try a different photo
          </button>
        </div>
      </div>
    </div>
  );
};
