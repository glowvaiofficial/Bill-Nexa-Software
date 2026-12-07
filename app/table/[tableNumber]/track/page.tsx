"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { BillTracker } from '@/components/table/BillTracker';

export default function CustomerTrackBillPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTableNumber = (params.tableNumber as string) || '1';
  const tableNumber = rawTableNumber.replace(/^table-?/i, '');
  const restaurantId = searchParams.get('r') || '';
  const backLinkSuffix = `?r=${encodeURIComponent(restaurantId)}`;

  const [sessionToken, setSessionToken] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem(`hfc_table_token_${tableNumber}`) || '';
      setSessionToken(stored);
    }
  }, [tableNumber]);

  if (!restaurantId) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8 text-center font-sans">
        <p className="text-sm text-gray-600">This link is missing or outdated. Please ask the staff for a new one, or scan the table&apos;s QR code again.</p>
      </div>
    );
  }

  const handleRequestBill = async () => {
    try {
      await fetch('/api/table/request-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          restaurantId,
          sessionToken,
        }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <BillTracker
      tableNumber={tableNumber}
      restaurantId={restaurantId}
      sessionToken={sessionToken}
      onBackToMenu={() => router.push(`/table/${tableNumber}${backLinkSuffix}`)}
      onRequestBill={handleRequestBill}
    />
  );
}
