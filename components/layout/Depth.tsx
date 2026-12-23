"use client";

// The workspace's 3D pieces: the direction a screen turns in from, cards that lean toward the pointer, figures that
// roll to their new value, and the dish that flies into the order. Each stands still when "reduce motion" is on.

import React, { useEffect, useState } from 'react';

// Left to right, as the screens sit in the dock. Moving right turns the next screen in from the right.
const ORDER = ['/dashboard', '/place-order', '/floor', '/kitchen', '/ongoing-orders', '/table-qr', '/menu-dashboard', '/items-stock', '/raw-materials',
  '/products', '/purchases', '/expiry', '/returns', '/cash-drawer', '/expenses', '/due-customers', '/employees', '/staff-access', '/sales-reports',
  '/order-history', '/z-report', '/marketing', '/aggregators', '/loyalty', '/campaigns', '/branches', '/theft-control', '/notifications', '/settings', '/billing'];
const rank = (p: string) => { const i = ORDER.indexOf(p); return i < 0 ? ORDER.length : i; };

export function useTurn(path: string): 'fwd' | 'back' {
  const [at, setAt] = useState<{ path: string; turn: 'fwd' | 'back' }>({ path, turn: 'fwd' });
  if (at.path === path) return at.turn;
  const turn = rank(path) >= rank(at.path) ? 'fwd' : 'back';
  setAt({ path, turn });
  return turn;
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Leans the element marked data-tilt that is under the mouse. One listener for the whole workspace.
export const Depth: React.FC = () => {
  useEffect(() => {
    if (still() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let active: HTMLElement | null = null;
    let raf = 0;
    let x = 0, y = 0;
    let target: EventTarget | null = null;
    const release = () => { active?.classList.remove('nx-tilt'); active = null; };
    const frame = () => {
      raf = 0;
      const t = target instanceof Element ? target.closest<HTMLElement>('[data-tilt]') : null;
      if (t !== active) { release(); active = t; t?.classList.add('nx-tilt'); }
      if (!t) return;
      const r = t.getBoundingClientRect();
      const at = (v: number) => Math.max(-1, Math.min(1, v * 2 - 1)).toFixed(2);
      t.style.setProperty('--tx', at((x - r.left) / r.width));
      t.style.setProperty('--ty', at((y - r.top) / r.height));
    };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; target = e.target; if (!raf) raf = requestAnimationFrame(frame); };
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    return () => {
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', release);
      cancelAnimationFrame(raf);
      release();
    };
  }, []);
  return null;
};

// A figure whose digits roll like a meter when it changes. Read out as one number.
export const Roll: React.FC<{ value: string; className?: string }> = ({ value, className = '' }) => {
  const [up, setUp] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setUp(true)); return () => cancelAnimationFrame(id); }, []);
  const chars = value.split('');
  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <span className="nx-roll" aria-hidden="true">
        {chars.map((c, i) => (/\d/.test(c) ? (
          // Counted from the right, so the units stay the units when the number grows a digit.
          <span key={`d${chars.length - i}`} className="block h-[1em] overflow-hidden">
            <span className="d" style={{ transform: `translateY(${up ? -Number(c) : 0}em)` }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <i key={n}>{n}</i>)}
            </span>
          </span>
        ) : <i key={`s${chars.length - i}`}>{c}</i>))}
      </span>
    </span>
  );
};

// Tosses a small ticket from the tapped button into the order panel (the element marked data-order).
export function tossToOrder(from: Element | null, label: string) {
  if (!from || still() || typeof from.animate !== 'function') return;
  const a = from.getBoundingClientRect();
  const goal = document.querySelector('[data-order]')?.getBoundingClientRect();
  if (!goal) return;
  const tx = goal.left + goal.width / 2 - (a.left + a.width / 2);
  const ty = Math.min(goal.top + 150, window.innerHeight - 40) - a.top;
  const chip = document.createElement('span');
  chip.textContent = label;
  chip.setAttribute('aria-hidden', 'true');
  chip.className = 'no-print';
  chip.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;z-index:60;pointer-events:none;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#FFB81C;color:#0B1026;font:700 12px var(--font-body),sans-serif;padding:7px 11px;border-radius:9px;box-shadow:0 4px 0 #B77F00`;
  document.body.appendChild(chip);
  chip.animate([
    { transform: 'perspective(700px) translate(0,0) rotateX(0) rotateY(0)', opacity: 1 },
    { transform: `perspective(700px) translate(${tx * 0.5}px, ${ty * 0.5 - 110}px) rotateX(200deg) rotateY(20deg) scale(1.15)`, opacity: 1, offset: 0.5 },
    { transform: `perspective(700px) translate(${tx}px, ${ty}px) rotateX(360deg) rotateY(0) scale(.6)`, opacity: 0.2 },
  ], { duration: 480, easing: 'cubic-bezier(.3,.6,.4,1)' }).finished.finally(() => chip.remove());
}
