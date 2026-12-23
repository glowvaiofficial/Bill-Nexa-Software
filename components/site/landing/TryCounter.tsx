'use client';

import React, { useState } from 'react';
import { RotateCcw, Printer } from 'lucide-react';
import s from './landing.module.css';

// A small working counter for the home page: tap dishes, the bill feeds out of the printer, then the kitchen ticket.
// It lives only in this component. Nothing is sent or saved anywhere.
const DISHES = [
  { name: 'Masala Dosa', price: 70, tone: 'gold' },
  { name: 'Idli Vada', price: 60, tone: 'gold' },
  { name: 'Filter Coffee', price: 30, tone: 'gold' },
  { name: 'Chicken Biryani', price: 260, tone: 'blue' },
  { name: 'Veg Meals', price: 160, tone: 'blue' },
  { name: 'Paneer Masala', price: 230, tone: 'blue' },
  { name: 'Butter Naan', price: 45, tone: 'white' },
  { name: 'Chicken 65', price: 220, tone: 'white' },
  { name: 'Mango Lassi', price: 90, tone: 'white' },
] as const;

const START: Record<string, number> = { 'Chicken Biryani': 1, 'Butter Naan': 2 };
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function TryCounter() {
  const [cart, setCart] = useState<Record<string, number>>(START);
  const [feed, setFeed] = useState(0);
  const [printed, setPrinted] = useState(false);

  const lines = Object.entries(cart).map(([name, qty]) => ({ name, qty, amount: qty * DISHES.find((d) => d.name === name)!.price }));
  const subtotal = lines.reduce((t, l) => t + l.amount, 0);
  const half = Math.round(subtotal * 2.5) / 100;
  const total = subtotal + half * 2;

  const add = (name: string) => {
    // After a printed bill, the next tap opens a new one.
    setCart((c) => (printed ? { [name]: 1 } : { ...c, [name]: Math.min(99, (c[name] || 0) + 1) }));
    setPrinted(false);
    setFeed((f) => f + 1);
  };
  const clear = () => { setCart({}); setPrinted(false); setFeed((f) => f + 1); };

  return (
    <div className={s.counter} role="group" aria-label="Try the counter: tap dishes to build a bill">
      <div className={s.pad}>
        <div className={s.keys}>
          {DISHES.map((d) => (
            <button key={d.name} type="button" onClick={() => add(d.name)} className={s.key} data-tone={d.tone} aria-label={`Add ${d.name}, ₹${d.price}`}>
              <span>{d.name}</span>
              <b>₹{d.price}</b>
              {!printed && cart[d.name] ? <i key={cart[d.name]}>{cart[d.name]}</i> : null}
            </button>
          ))}
        </div>
        <div className={s.actions}>
          <button type="button" onClick={clear} className={s.clear} aria-label="Clear the bill"><RotateCcw className="h-5 w-5" /></button>
          <button type="button" onClick={() => setPrinted(true)} disabled={!lines.length || printed} className={s.pay}>
            <Printer className="h-5 w-5" />{printed ? 'Bill and ticket printed' : 'Print bill and ticket'}
          </button>
        </div>
      </div>

      <div className={s.printer}>
        <div className={s.air}>
          <div key={feed} className={s.paper} data-torn={printed || undefined}>
            <p className={s.shop}>Your Outlet</p>
            <p className={s.meta}>Table 4 · Dine-in</p>
            <ul>
              {lines.map((l) => <li key={l.name}><span>{l.qty} × {l.name}</span><span>{money(l.amount)}</span></li>)}
              {!lines.length && <li><span>Tap a dish to start</span></li>}
            </ul>
            <dl>
              <div><dt>CGST 2.5%</dt><dd>{money(half)}</dd></div>
              <div><dt>SGST 2.5%</dt><dd>{money(half)}</dd></div>
              <div className={s.total}><dt>Total</dt><dd>₹{money(total)}</dd></div>
            </dl>
          </div>
          {printed && (
            <div className={s.kot}>
              <p>Kitchen · Table 4</p>
              <ul>{lines.map((l) => <li key={l.name}><b>{l.qty}</b>{l.name}</li>)}</ul>
            </div>
          )}
        </div>
        <div className={s.machine} aria-hidden="true"><span /></div>
      </div>
      <p className="sr-only" aria-live="polite">{printed ? 'Bill and kitchen ticket printed. ' : ''}Total ₹{money(total)}</p>
    </div>
  );
}
