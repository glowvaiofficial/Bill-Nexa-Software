import { ImageResponse } from 'next/og';

// The picture shown when a link to the site is shared on WhatsApp, Facebook or X.
export const alt = 'Bill Nexa: billing, kitchen, tables, stock and cash for food outlets';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0B1026', padding: '60px 72px', color: '#FFFFFF' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <svg width="68" height="68" viewBox="0 0 48 48">
            <rect x="2" y="2" width="44" height="44" rx="12" fill="#3347FF" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M15 33V15l18 18V15" fill="none" stroke="#FFFFFF" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="33" cy="15" r="4.2" fill="#FFB81C" stroke="#0B1026" strokeWidth="2.2" />
          </svg>
          <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: -1 }}>Bill Nexa</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 120, lineHeight: 0.95, fontWeight: 800, letterSpacing: -5 }}>Bill it. Cook it.</div>
          <div style={{ fontSize: 120, lineHeight: 0.95, fontWeight: 800, letterSpacing: -5, color: '#FFB81C' }}>Count it.</div>
          <div style={{ marginTop: 28, fontSize: 30, color: '#C9CFEA' }}>Billing · KOT · Table QR · Stock · Khata · Theft Control</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          {['7 days free', '₹499 a month', 'No installation'].map((t) => (
            <div key={t} style={{ display: 'flex', padding: '12px 24px', borderRadius: 12, background: '#FFFFFF', color: '#0B1026', fontSize: 24, fontWeight: 700 }}>{t}</div>
          ))}
          <div style={{ display: 'flex', padding: '12px 24px', borderRadius: 12, background: '#3347FF', color: '#FFFFFF', fontSize: 24, fontWeight: 700 }}>bill-nexa-software.vercel.app</div>
        </div>
      </div>
    ),
    size,
  );
}
