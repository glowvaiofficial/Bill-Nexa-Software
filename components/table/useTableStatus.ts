"use client";

import { useEffect, useState } from 'react';
import { db, collection, query, where, onSnapshot } from '@/lib/firebase';

export type TableStatus = 'free' | 'ordering' | 'bill';
export const TABLE_STATUS_LABEL: Record<TableStatus, string> = { free: 'Free', ordering: 'Ordering', bill: 'Bill requested' };

// Live state of every table: guests' QR sessions plus the dine-in orders the POS has taken.
export function useTableStatus(dataOwnerId: string | null) {
  const [sessions, setSessions] = useState<Record<string, any>>({});
  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'table_sessions'), where('restaurant_id', '==', dataOwnerId)),
      (snap) => {
        const map: Record<string, any> = {};
        snap.forEach((d) => { map[d.id] = d.data(); });
        setSessions(map);
      },
      (err) => console.warn('Floor sessions notice:', err)
    );
    return () => unsub();
  }, [dataOwnerId]);

  const sessionOf = (table: any) => sessions[`${dataOwnerId}_${table.table_number}`];
  const statusOf = (table: any): TableStatus => {
    const s = sessionOf(table)?.status;
    if (s === 'payment_pending') return 'bill';
    if (s === 'active') return 'ordering';
    return 'free';
  };
  const totalOf = (table: any) => {
    const sess = sessionOf(table);
    return (Number(sess?.grand_total) || 0) + (Number(sess?.pos_total) || 0);
  };
  return { statusOf, totalOf };
}
