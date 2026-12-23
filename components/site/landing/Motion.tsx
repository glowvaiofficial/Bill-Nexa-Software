'use client';

import { useEffect } from 'react';

// Drives the home page's motion. Marked elements (data-r) play once when they come on screen; the stacked panels
// shrink back as the next one slides over them. Without this script, or with "reduce motion" on, everything is
// simply shown in its finished state.
export function Motion({ root }: { root: string }) {
  useEffect(() => {
    const page = document.getElementById(root);
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    page.setAttribute('data-armed', '');
    const frames = new Set<number>();

    const count = (el: HTMLElement) => {
      const end = Number(el.dataset.count);
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - t0) / 1300));
        const v = p === 1 ? end : Math.round(end * (1 - Math.pow(1 - p, 4)));
        el.textContent = `₹${v.toLocaleString('en-IN')}`;
        if (p < 1) { const id = requestAnimationFrame((n) => { frames.delete(id); step(n); }); frames.add(id); }
      };
      step(t0);
    };

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        // Anything already scrolled past is finished too, so a jump down the page never leaves gaps.
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
        const el = e.target as HTMLElement;
        el.setAttribute('data-in', '');
        el.querySelectorAll<HTMLElement>('[data-count]').forEach(count);
        io.unobserve(el);
      }
    }, { threshold: 0.25, rootMargin: '0px 0px -6% 0px' });
    page.querySelectorAll('[data-r]').forEach((el) => io.observe(el));

    const panels = [...page.querySelectorAll<HTMLElement>('[data-panel]')];
    const wide = window.matchMedia('(min-width: 1024px)');
    let raf = 0;
    const stack = () => {
      raf = 0;
      if (!wide.matches) { panels.forEach((p) => p.style.removeProperty('--under')); return; }
      const tops = panels.map((p) => p.getBoundingClientRect().top);
      const h = panels[0]?.offsetHeight || 1;
      if (!panels.length || tops[0] > innerHeight || tops[tops.length - 1] < -h) return;
      panels.forEach((p, i) => {
        const under = i === panels.length - 1 ? 0 : Math.min(1, Math.max(0, 1 - (tops[i + 1] - tops[i]) / h));
        p.style.setProperty('--under', under.toFixed(3));
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(stack); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    stack();

    return () => {
      io.disconnect();
      frames.forEach(cancelAnimationFrame);
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      page.removeAttribute('data-armed');
    };
  }, [root]);
  return null;
}
