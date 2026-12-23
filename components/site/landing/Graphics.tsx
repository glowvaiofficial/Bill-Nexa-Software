import React from 'react';
import s from './landing.module.css';

// One small moving picture for each stacked panel. The figures are the ones in the screenshot beside it.
export type GraphicName = 'kitchen' | 'floor' | 'stock' | 'cash' | 'day';

const SPLIT = [['Cash', 6478.5, '#FFB81C'], ['UPI', 6336.75, '#fff'], ['Card', 4160.5, '#A9E8D3']] as const;

export function Graphic({ name }: { name: GraphicName }) {
  return (
    <div className={s.graphic} data-r aria-hidden="true">
      {name === 'kitchen' && (
        <div className={s.gRail}>
          {[['Table 9', '3 min'], ['Table 2', '6 min'], ['Table 7', '17 min']].map(([t, m], i) => (
            <div key={t} className={s.gTicket} style={{ '--d': i } as React.CSSProperties}><b>{t}</b><span data-late={i === 2 || undefined}>{m}</span><i /><i /></div>
          ))}
        </div>
      )}
      {name === 'floor' && (
        <div className={s.gFloor}>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div key={n} className={s.gTable} data-on={n === 1 ? 'blue' : n === 3 ? 'gold' : undefined} style={{ '--d': n } as React.CSSProperties}><i /><i /><b>{n + 1}</b></div>
          ))}
        </div>
      )}
      {name === 'stock' && (
        <div className={s.gStock}>
          {[['Rice', 85, 20, 100], ['Chicken', 18, 25, 60], ['Mutton', 6, 8, 20]].map(([n, v, min, max], i) => (
            <div key={n as string} style={{ '--d': i, '--v': Number(v) / Number(max), '--m': Number(min) / Number(max) } as React.CSSProperties} data-low={Number(v) < Number(min) || undefined}>
              <p><b>{n}</b><span>{v} kg</span></p><div><i /><u /></div>
            </div>
          ))}
        </div>
      )}
      {name === 'cash' && (
        <div className={s.gCash}>
          <div className={s.gNotes}><i /><i /><i /></div>
          <div className={s.gDrawer}><span>In the drawer</span><b data-count="3838.5">₹3,838.5</b></div>
        </div>
      )}
      {name === 'day' && (
        <div className={s.gDay}>
          <div>{SPLIT.map(([n, v, c], i) => <i key={n} style={{ flexGrow: v, background: c, '--d': i } as React.CSSProperties} />)}</div>
          <ul>{SPLIT.map(([n, v, c]) => <li key={n}><u style={{ background: c }} />{n}<b data-count={v}>₹{v.toLocaleString('en-IN')}</b></li>)}</ul>
        </div>
      )}
    </div>
  );
}
