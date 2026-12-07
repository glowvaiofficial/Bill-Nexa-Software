'use client';

import { useEffect, useRef } from 'react';

// Keeps a guest's table screen up to date by asking the server every few seconds (app/api/table/check-lock). The server hands back
// the session only to the guest whose token matches, so no one can read another table's bill by changing the address.
// This replaced a live database listener on table_sessions that anyone could attach to by guessing "<outlet id>_<table number>".
export interface TableSessionPoll {
  restaurantId: string;
  tableNumber: string | number;
  sessionToken: string;
  enabled?: boolean;
  intervalMs?: number;
  // Called with the session each time it is read.
  onSession: (session: any) => void;
  // Called when the guest's session no longer exists: the restaurant released the table, or someone else now has it.
  onEnded: () => void;
}

export function useTableSession({ restaurantId, tableNumber, sessionToken, enabled = true, intervalMs = 5000, onSession, onEnded }: TableSessionPoll) {
  // The callbacks change on every render; the timer must not restart each time.
  const latest = useRef({ onSession, onEnded });
  useEffect(() => {
    latest.current = { onSession, onEnded };
  });

  useEffect(() => {
    if (!enabled || !restaurantId || !tableNumber || !sessionToken) return;
    let stopped = false;
    let inFlight = false;

    const read = async () => {
      if (stopped || inFlight || (typeof document !== 'undefined' && document.hidden)) return;
      inFlight = true;
      try {
        const res = await fetch('/api/table/check-lock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tableNumber, restaurantId, sessionToken }),
        });
        if (!res.ok) return; // a busy moment or a dropped connection: try again next time
        const data = await res.json();
        if (stopped) return;
        if (data.status === 'your_session' && data.session) latest.current.onSession(data.session);
        else if (data.status === 'available' || data.status === 'locked') latest.current.onEnded();
      } catch {
        // offline: keep what is on screen and try again
      } finally {
        inFlight = false;
      }
    };

    read();
    const timer = setInterval(read, intervalMs);
    // Catch up straight away when the guest comes back to the tab.
    const onVisible = () => { if (!document.hidden) read(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, restaurantId, tableNumber, sessionToken, intervalMs]);
}
