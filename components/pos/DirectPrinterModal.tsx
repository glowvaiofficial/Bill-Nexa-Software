"use client";

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Bluetooth, 
  Usb, 
  CheckCircle2, 
  Zap, 
  Scissors, 
  ShieldCheck, 
  RefreshCw 
} from 'lucide-react';
import { 
  connectWebBluetooth, 
  connectWebUSB, 
  tryAutoReconnectUSB,
  disconnectDirectPrinter, 
  printDirectTest, 
  subscribePrinterStatus, 
  DirectPrinterState,
  isWebBluetoothSupported,
  isWebUSBSupported
} from '@/lib/directPrinter';
import { useAppState } from '@/lib/store';
import { Toast } from '@/components/ui/Toast';

interface DirectPrinterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DirectPrinterModal: React.FC<DirectPrinterModalProps> = ({ isOpen, onClose }) => {
  const { printerWidth } = useAppState();
  const [printerState, setPrinterState] = useState<DirectPrinterState>({
    connected: false,
    type: 'none',
    name: 'No Hardware Printer',
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    tryAutoReconnectUSB();
    const unsubscribe = subscribePrinterStatus((state) => {
      setPrinterState(state);
    });
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const handleConnectBluetooth = async () => {
    setIsConnecting(true);
    try {
      const state = await connectWebBluetooth();
      setToastMessage(`Connected to ${state.name} via Web Bluetooth! ⚡`);
    } catch (err: any) {
      setToastMessage(`Bluetooth notice: ${err.message || 'Connection cancelled'}`);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleConnectUSB = async () => {
    setIsConnecting(true);
    try {
      const state = await connectWebUSB();
      setToastMessage(`Connected to ${state.name} via WebUSB! 🔌`);
    } catch (err: any) {
      setToastMessage(`USB notice: ${err.message || 'Connection cancelled'}`);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    await disconnectDirectPrinter();
    setToastMessage('Disconnected direct hardware thermal printer.');
  };

  const handleSendTestPrint = async () => {
    if (!printerState.connected) return;
    setIsTesting(true);
    try {
      await printDirectTest(printerWidth);
      setToastMessage('Test print sent to thermal hardware printer! 🖨️');
    } catch (err: any) {
      setToastMessage(`Print error: ${err.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const btSupported = isWebBluetoothSupported();
  const usbSupported = isWebUSBSupported();

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 select-none font-sans text-xs">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full p-5 shadow-2xl relative space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-bold">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#111827]">Direct Web Hardware Printer</h3>
              <p className="text-[10px] text-gray-500">Driverless • Watermark-Free • 0.05s Speed</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Printer Connection Status Card */}
        <div className={`p-4 rounded-xl border transition-all ${
          printerState.connected 
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' 
            : 'bg-gray-50 border-gray-200 text-gray-800'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <span className={`w-3 h-3 rounded-full shrink-0 ${printerState.connected ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`}></span>
              <div>
                <div className="font-bold text-xs flex items-center space-x-1">
                  <span>{printerState.connected ? 'Hardware Connected' : 'No Direct Hardware Printer'}</span>
                  {printerState.connected && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300 uppercase">
                      {printerState.type}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-600 mt-0.5 font-semibold">
                  {printerState.connected ? printerState.name : 'Connect via Bluetooth or USB for instant driverless printing.'}
                </div>
              </div>
            </div>
          </div>

          {/* Action Row when Connected */}
          {printerState.connected && (
            <div className="mt-3 pt-3 border-t border-emerald-200/80 flex items-center space-x-2">
              <button
                type="button"
                onClick={handleSendTestPrint}
                disabled={isTesting}
                className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
              >
                {isTesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                <span>Send Test Print</span>
              </button>

              <button
                type="button"
                onClick={handleDisconnect}
                className="py-2 px-3 bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold rounded-lg text-xs transition-colors cursor-pointer"
              >
                Disconnect
              </button>
            </div>
          )}
        </div>

        {/* Pairing Actions Grid */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-gray-700 uppercase tracking-wide">
            Pair Thermal Printer (1-Click)
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Bluetooth Pair Button */}
            <button
              type="button"
              onClick={handleConnectBluetooth}
              disabled={isConnecting || !btSupported}
              className={`p-3 border rounded-xl font-bold flex flex-col items-center justify-center text-center space-y-1.5 transition-all cursor-pointer ${
                btSupported 
                  ? 'bg-blue-50/60 border-blue-200 hover:bg-blue-100 text-blue-900' 
                  : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Bluetooth className="w-5 h-5 text-blue-600" />
              <span className="text-xs">Web Bluetooth</span>
              <span className="text-[9px] font-normal text-blue-700">Bluetooth LE printers</span>
            </button>

            {/* USB Pair Button */}
            <button
              type="button"
              onClick={handleConnectUSB}
              disabled={isConnecting || !usbSupported}
              className={`p-3 border rounded-xl font-bold flex flex-col items-center justify-center text-center space-y-1.5 transition-all cursor-pointer ${
                usbSupported 
                  ? 'bg-indigo-50/60 border-indigo-200 hover:bg-indigo-100 text-indigo-900' 
                  : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Usb className="w-5 h-5 text-indigo-600" />
              <span className="text-xs">WebUSB Cable</span>
              <span className="text-[9px] font-normal text-indigo-700">Direct USB Cable</span>
            </button>
          </div>
        </div>

        {/* Features Checklist */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 text-[11px] text-gray-600">
          <div className="font-bold text-gray-800 flex items-center space-x-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Direct Web ESC/POS Advantages:</span>
          </div>

          <div className="space-y-1 pl-1">
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span><strong>0% Drivers Needed</strong>: No Windows or Android driver installations</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span><strong>0% Watermarks</strong>: 100% clean receipts without RawBT banners</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span><strong>Instant 0.05s Print Speed</strong>: Direct ESC/POS hardware bytes</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Scissors className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span><strong>Hardware Auto-Cut</strong>: Automatic partial paper cutting</span>
            </div>
          </div>
        </div>

        {/* Fallback Note */}
        <div className="text-[10px] text-gray-400 text-center italic">
          If no hardware printer is paired, the system automatically uses standard browser print preview.
        </div>
      </div>

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
};
