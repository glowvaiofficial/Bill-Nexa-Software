"use client";

import { outletName } from '@/lib/receiptOutlet';

import React, { useEffect, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, onSnapshot, query, where } from '@/lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ExternalLink } from 'lucide-react';
import { RESTAURANT } from '@/lib/constants';

export default function TableQRManagementPage() {
  const { tables, toggleTableOccupancy, currentUser, userProfile, dataOwnerId } = useAppState();
  const displayName = outletName(userProfile);
  const [sessionsMap, setSessionsMap] = useState<Record<string, any>>({});
  const [printingTable, setPrintingTable] = useState<any | null>(null);
  const restaurantId = dataOwnerId || 'hfc';

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'table_sessions'), where('restaurant_id', '==', dataOwnerId)),
      (snapshot) => {
        const map: Record<string, any> = {};
        snapshot.forEach((docSnap) => {
          map[docSnap.id] = docSnap.data();
        });
        setSessionsMap(map);
      },
      (err) => {
        console.warn('Realtime table sessions error in QR page:', err);
      }
    );

    return () => unsub();
  }, [dataOwnerId]);

  const handlePrintTableQR = (tableNum: number | string) => {
    const tbl = tables.find((t) => t.table_number === tableNum) || { table_number: tableNum };
    setPrintingTable(tbl);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div className="space-y-6 bg-white font-sans min-h-screen">
      
      {/* Header (Hidden on Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-5 no-print">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold text-[#111827]">Table QR Code Management</h1>
            <span className="bg-blue-50 text-blue-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-blue-200">
              Zero App Download • Contactless Dining
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            Generate, preview & print high-resolution QR codes for dine-in tables.
          </p>
        </div>

        <button
          onClick={() => {
            setPrintingTable(null);
            setTimeout(() => window.print(), 100);
          }}
          className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
        >
          <Printer className="w-4 h-4" />
          <span>Print All Table Cards</span>
        </button>
      </div>

      {/* Tables Grid (Hidden on Print) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 no-print">
        {tables.map((tbl) => {
          const sessionId = `${restaurantId}_${tbl.table_number}`;
          const session = sessionsMap[sessionId];
          const status = session?.status || 'available';
          const isBillRequested = status === 'payment_pending';
          const isActive = status === 'active';

          const targetUrl = `${RESTAURANT.receiptBaseUrl}/table/${tbl.table_number}?r=${encodeURIComponent(restaurantId)}`;

          return (
            <div
              key={tbl.id}
              className={`bg-white border rounded-2xl p-5 shadow-xs flex flex-col items-center text-center space-y-4 hover:border-indigo-200 transition-all ${
                isBillRequested
                  ? 'border-amber-400 bg-amber-50/50'
                  : isActive
                  ? 'border-blue-300 bg-blue-50/40'
                  : 'border-[#E5E7EB]'
              }`}
            >
              {/* Table Number & Status Badge */}
              <div className="w-full flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <span className="font-bold text-base text-[#111827]">Table #{tbl.table_number}</span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center space-x-1 border ${
                    isBillRequested
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : isActive
                      ? 'bg-blue-100 text-blue-900 border-blue-300'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isBillRequested ? 'bg-amber-500 animate-ping' : isActive ? 'bg-blue-600' : 'bg-emerald-500'
                    }`}
                  />
                  <span>{isBillRequested ? 'Bill Requested' : isActive ? 'Active' : 'Available'}</span>
                </span>
              </div>

              {/* Vector QR Code */}
              <div className="p-3 border border-[#E5E7EB] rounded-2xl bg-white shadow-2xs flex items-center justify-center">
                <QRCodeSVG
                  value={targetUrl}
                  size={140}
                  level="M"
                  fgColor="#000000"
                  bgColor="#FFFFFF"
                  includeMargin={false}
                />
              </div>

              <p className="text-[11px] text-[#9CA3AF] font-medium">Scan to open Vyapar Deepam Digital Menu & Order</p>

              {/* Actions */}
              <div className="w-full pt-2 border-t border-[#E5E7EB] grid grid-cols-2 gap-2">
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 bg-white border border-[#E5E7EB] text-[#111827] rounded-xl text-xs font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center space-x-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Test Link</span>
                </a>

                <button
                  onClick={() => handlePrintTableQR(tbl.table_number)}
                  className="py-2 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Card</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Print-Only Layout for Table QR Standees */}
      <div id="printable-table-qr" className="hidden print:block font-sans text-black">
        {(printingTable ? [printingTable] : tables).map((tbl) => {
          const targetUrl = `${RESTAURANT.receiptBaseUrl}/table/${tbl.table_number}?r=${encodeURIComponent(restaurantId)}`;

          return (
            <div
              key={tbl.id || tbl.table_number}
              className="max-w-sm mx-auto p-8 border-4 border-black rounded-3xl text-center space-y-6 bg-white page-break-always my-8"
            >
              {/* Header */}
              <div className="space-y-1 pb-4 border-b-2 border-black">
                <h1 className="text-2xl font-black uppercase tracking-tight text-black">
                  {displayName}
                </h1>
                <p className="text-xs font-bold text-black pt-1">Scan to Order & Pay from Table</p>
              </div>

              {/* Large QR */}
              <div className="flex justify-center my-4">
                <div className="p-4 border-4 border-black rounded-2xl bg-white inline-block">
                  <QRCodeSVG
                    value={targetUrl}
                    size={220}
                    level="M"
                    fgColor="#000000"
                    bgColor="#FFFFFF"
                    includeMargin={false}
                  />
                </div>
              </div>

              {/* Footer Badge */}
              <div className="space-y-2 pt-2 border-t-2 border-black">
                <p className="text-4xl font-black tracking-tight font-bebas uppercase text-black">
                  TABLE #{tbl.table_number}
                </p>
                <p className="text-xs font-bold uppercase text-black tracking-wider">
                  No App Needed • Scan with Smartphone Camera
                </p>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
