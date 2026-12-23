'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Printer } from 'lucide-react';
import s from './landing.module.css';

// A small working counter for the home page: tap dishes, the bill feeds out of the printer, then the kitchen ticket.
// It plays itself through once after the page loads, and stops the moment the visitor touches it.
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

  const [pressed, setPressed] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const mine = useRef(false);
  const stop = () => { if (mine.current) return; mine.current = true; setTouched(true); setPressed(null); };

  // The dish leaves its key and drops into the printer.
  const toss = useCallback((name: string) => {
    const root = box.current, to = slot.current, from = root?.querySelector(`[data-dish="${name}"]`);
    if (!root || !to || !from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = root.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const chip = document.createElement('span');
    chip.className = s.chip;
    chip.textContent = name;
    chip.setAttribute('aria-hidden', 'true');
    chip.style.left = `${a.left - r.left + a.width / 2}px`;
    chip.style.top = `${a.top - r.top + a.height / 2}px`;
    root.appendChild(chip);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top - a.top - a.height / 2;
    chip.animate([
      { transform: 'translate(-50%, -50%) scale(1)', easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${Math.min(0, dy) - 70}px)) rotate(8deg) scale(1.08)`, easing: 'cubic-bezier(.6,0,.9,.5)', offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(0deg) scale(.5)`, opacity: 0.6 },
    ], { duration: 520, fill: 'forwards' }).finished.catch(() => undefined).then(() => chip.remove());
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, run: () => void) => timers.push(setTimeout(() => { if (!mine.current) run(); }, ms));
    const play = () => {
      ['Masala Dosa', 'Filter Coffee', 'Mango Lassi'].forEach((name, i) => {
        at(1900 + i * 1050, () => { setPressed(name); toss(name); });
        at(2080 + i * 1050, () => setPressed(null));
        at(2350 + i * 1050, () => { setCart((c) => ({ ...c, [name]: (c[name] || 0) + 1 })); setFeed((f) => f + 1); });
      });
      at(5500, () => setPressed('print'));
      at(5700, () => { setPressed(null); setPrinted(true); });
    };
    // On a phone the counter is below the first screen, so wait until it can be seen.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.45 });
    if (box.current) io.observe(box.current);
    return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, [toss]);

  const lines = Object.entries(cart).map(([name, qty]) => ({ name, qty, amount: qty * DISHES.find((d) => d.name === name)!.price }));
  const subtotal = lines.reduce((t, l) => t + l.amount, 0);
  const half = Math.round(subtotal * 2.5) / 100;
  const total = subtotal + half * 2;

  const add = (name: string) => {
    stop();
    toss(name);
    // After a printed bill, the next tap opens a new one.
    setCart((c) => (printed ? { [name]: 1 } : { ...c, [name]: Math.min(99, (c[name] || 0) + 1) }));
    setPrinted(false);
    setFeed((f) => f + 1);
  };
  const clear = () => { stop(); setCart({}); setPrinted(false); setFeed((f) => f + 1); };

  return (
    <div ref={box} onPointerDown={stop} className={s.counter} role="group" aria-label="Try the counter: tap dishes to build a bill">
      <div className={s.pad}>
        <div className={s.keys}>
          {DISHES.map((d, i) => (
            <button key={d.name} data-dish={d.name} data-pressed={pressed === d.name || undefined} style={{ '--d': i } as React.CSSProperties} type="button" onClick={() => add(d.name)} className={s.key} data-tone={d.tone} aria-label={`Add ${d.name}, ₹${d.price}`}>
              <span>{d.name}</span>
              <b>₹{d.price}</b>
              {!printed && cart[d.name] ? <i key={cart[d.name]}>{cart[d.name]}</i> : null}
            </button>
          ))}
        </div>
        <div className={s.actions}>
          <button type="button" onClick={clear} className={s.clear} aria-label="Clear the bill"><RotateCcw className="h-5 w-5" /></button>
          <button type="button" data-pressed={pressed === 'print' || undefined} onClick={() => { stop(); setPrinted(true); }} disabled={!lines.length || printed} className={s.pay}>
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
              {lines.map((l, i) => <li key={l.name} style={{ '--d': i } as React.CSSProperties}><span>{l.qty} × {l.name}</span><span>{money(l.amount)}</span></li>)}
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
        <div ref={slot} className={s.machine} aria-hidden="true"><span key={`${feed}${printed}`} /></div>
      </div>
      <p className="sr-only" aria-live="polite">{touched && `${printed ? 'Bill and kitchen ticket printed. ' : ''}Total ₹${money(total)}`}</p>
    </div>
  );
}
