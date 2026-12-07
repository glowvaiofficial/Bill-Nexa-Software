import { ImageResponse } from 'next/og';

// The picture shown when a link to the site is shared on WhatsApp, Facebook or X.
export const alt = 'Bill Nexa: billing, kitchen, tables, stock and cash for food outlets';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#F3EEE4', padding: '64px 72px', color: '#17130F' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, background: '#C8102E', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700 }}>BN</div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>Bill Nexa</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 78, lineHeight: 1.02, fontWeight: 700, letterSpacing: -2 }}>The counter, the kitchen</div>
          <div style={{ fontSize: 78, lineHeight: 1.02, fontWeight: 700, letterSpacing: -2, color: '#C8102E' }}>and the ledger.</div>
          <div style={{ marginTop: 28, fontSize: 30, color: '#17130F', opacity: 0.7 }}>Billing · KOT · Table QR · Stock · Khata · Theft Control</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          {['7 days free', '₹499 a month', 'No installation', 'bill-nexa-software.vercel.app'].map((t) => (
            <div key={t} style={{ display: 'flex', padding: '12px 24px', borderRadius: 40, background: t === 'bill-nexa-software.vercel.app' ? '#C8102E' : 'white', color: t === 'bill-nexa-software.vercel.app' ? 'white' : '#17130F', fontSize: 24 }}>{t}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
