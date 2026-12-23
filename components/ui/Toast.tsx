"use client";

import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  if (!message) return null;

  return (
    <div className="nx-dockpop-d no-print fixed left-4 right-4 sm:left-1/2 sm:right-auto sm:w-max sm:-ml-[190px] sm:min-w-[380px] top-[84px] z-[60] flex items-center space-x-2.5 bg-nx-ink text-white px-4 py-3 rounded-xl shadow-[0_5px_0_#3A4478] text-[13px] font-semibold max-w-sm sm:max-w-[380px]">
      {type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
      {type === 'error' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
      {type === 'info' && <Info className="w-4 h-4 text-blue-400 shrink-0" />}
      
      <span className="flex-1 truncate">{message}</span>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="p-1 text-white/70 hover:text-white rounded-md transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default Toast;
