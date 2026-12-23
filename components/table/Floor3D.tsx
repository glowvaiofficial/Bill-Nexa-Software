"use client";

// The outlet as a model on the counter: every table is a block. It stands low while the table is free, rises blue
// while guests order, and rises gold when they ask for the bill. Click a block to take that table's order.

import React from 'react';
import { TABLE_STATUS_LABEL, type TableStatus } from './useTableStatus';

interface Props { tables: any[]; statusOf: (t: any) => TableStatus; totalOf: (t: any) => number; onOpen: (t: any) => void; size?: number }

export const Floor3D: React.FC<Props> = ({ tables, statusOf, totalOf, onOpen, size = 300 }) => {
  const cols = Math.max(3, Math.ceil(Math.sqrt(tables.length * 1.3)));
  const rows = Math.max(2, Math.ceil(tables.length / cols));
  const cell = size / cols;
  const w = cols * cell, h = rows * cell;
  // The plate is seen from its corner, so what it takes up on screen is the turned rectangle, flattened by the camera.
  const seenW = w * 0.79 + h * 0.62, seenH = (w * 0.62 + h * 0.79) * 0.59;
  return (
    <div className="nx-floor3d mx-auto flex items-center justify-center" style={{ width: seenW + 20, maxWidth: '100%', height: seenH + 80, paddingTop: 44 }}>
      <div className="nx-plate shrink-0" style={{ width: w, height: h }}>
        {tables.map((t, i) => {
          const st = statusOf(t);
          const total = totalOf(t);
          const gap = cell * 0.2;
          return (
            <button
              key={t.id}
              type="button"
              className="nx-block"
              data-s={st}
              onClick={() => onOpen(t)}
              aria-label={`Table ${t.table_number}, ${TABLE_STATUS_LABEL[st]}${total ? `, ₹${total}` : ''}. Take an order`}
              title={`Table ${t.table_number} · ${TABLE_STATUS_LABEL[st]}${total ? ` · ₹${total}` : ''}`}
              style={{ left: (i % cols) * cell + gap, top: Math.floor(i / cols) * cell + gap, width: cell - gap * 2, height: cell - gap * 2 }}
            >
              <span className="s" /><span className="f" /><span className="t"><b>{t.table_number}</b></span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
