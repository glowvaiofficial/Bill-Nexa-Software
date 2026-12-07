import React from 'react';
import {
  UtensilsCrossed, Coffee, Cloud, Wine, Cake, Candy, Citrus, Truck, ChefHat, ShoppingBasket,
  Receipt, Printer, QrCode, Globe, BookOpen, Boxes, Wallet, BarChart3, ShieldCheck, Gift, MessageCircle, ClipboardList, LogIn, CreditCard,
  Bike, Percent, MonitorSmartphone, LayoutGrid, Camera, ScanBarcode, CalendarClock, CalendarCheck, TicketPercent, Megaphone,
  Building2, ShieldAlert, ConciergeBell, Sandwich, Soup, IceCreamCone, Smartphone, Laptop,
} from 'lucide-react';

// A drawn picture for each industry and feature, in the site's own colours. These are illustrations, not photographs;
// a real photo can replace any of them by passing `photo` (an image path under /public).

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  // industries
  restaurant: UtensilsCrossed,
  cafe: Coffee,
  'cloud-kitchen': Cloud,
  'bar-and-pub': Wine,
  bakery: Cake,
  'sweet-shop': Candy,
  'juice-and-snack-bar': Citrus,
  'food-truck-and-stall': Truck,
  caterer: ChefHat,
  'kirana-and-grocery': ShoppingBasket,
  // features
  'counter-billing': Receipt,
  'kitchen-tickets': ClipboardList,
  'table-ordering': QrCode,
  'online-ordering': Globe,
  'menu-management': BookOpen,
  inventory: Boxes,
  'cash-and-khata': Wallet,
  'reports-and-exports': BarChart3,
  printing: Printer,
  'staff-and-security': ShieldCheck,
  loyalty: Gift,
  'whatsapp-bills': MessageCircle,
  'google-sign-in': LogIn,
  razorpay: CreditCard,
  'upi-qr': QrCode,
  'fine-dining': ConciergeBell,
  qsr: Sandwich,
  'tiffin-centre': Soup,
  'ice-cream-and-desserts': IceCreamCone,
  'aggregator-orders': Bike,
  'gst-billing': Percent,
  'kitchen-display': MonitorSmartphone,
  'floor-plan': LayoutGrid,
  'menu-from-photo': Camera,
  'retail-barcode': ScanBarcode,
  'purchases-and-expiry': CalendarClock,
  'day-end-report': CalendarCheck,
  'offers-and-coupons': TicketPercent,
  'whatsapp-campaigns': Megaphone,
  'multi-branch': Building2,
  'theft-control': ShieldAlert,
  phone: Smartphone,
  laptop: Laptop,
};

const TONES = [
  { bg: '#F8D9D2', fg: '#C8102E', soft: '#FBE9E5' },
  { bg: '#F1E3C2', fg: '#8A5A00', soft: '#F8EFD9' },
  { bg: '#D9E6D2', fg: '#2F6B3A', soft: '#E9F1E4' },
  { bg: '#D6E2F0', fg: '#1F4E8C', soft: '#E7EFF8' },
  { bg: '#E5DAF0', fg: '#5B3A8C', soft: '#F0E9F7' },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function Art({
  slug,
  label,
  photo,
  className = '',
}: {
  slug: string;
  label?: string;
  photo?: string;
  className?: string;
}) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={label || ''} className={`h-full w-full rounded-3xl object-cover ${className}`} />;
  }
  const h = hash(slug);
  const tone = TONES[h % TONES.length];
  const Icon = ICONS[slug] || Receipt;
  // A few "receipt" lines of different lengths, so every picture looks a little different.
  const lines = [72, 54, 88, 40, 64].map((w, i) => ((w + ((h >> i) % 24)) % 60) + 40);

  return (
    <div
      role="img"
      aria-label={label || slug}
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-3xl ${className}`}
      style={{ background: tone.bg }}
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id={`dots-${slug}`} width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill={tone.fg} opacity="0.18" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#dots-${slug})`} />
        <circle cx={330 - (h % 40)} cy={50 + (h % 30)} r="90" fill={tone.soft} opacity="0.9" />
        <circle cx={60 + (h % 50)} cy="270" r="70" fill={tone.fg} opacity="0.12" />
      </svg>

      {/* the receipt */}
      <div
        className="absolute left-[9%] top-[14%] w-[44%] rounded-[6px] bg-[#FBF8F2] px-4 pb-6 pt-4 shadow-[0_18px_30px_-18px_rgba(23,19,15,0.45)]"
        style={{ transform: `rotate(${(h % 5) - 2}deg)` }}
      >
        <div className="mx-auto h-2 w-1/2 rounded-full" style={{ background: tone.fg, opacity: 0.85 }} />
        <div className="mt-3 space-y-2">
          {lines.map((w, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <div className="h-1.5 rounded-full bg-[#17130F]/25" style={{ width: `${w}%` }} />
              <div className="h-1.5 w-[14%] rounded-full bg-[#17130F]/15" />
            </div>
          ))}
        </div>
        <div className="mt-4 border-t border-dashed border-[#17130F]/30 pt-3">
          <div className="ml-auto h-2.5 w-[38%] rounded-full" style={{ background: tone.fg, opacity: 0.8 }} />
        </div>
      </div>

      {/* the icon tile */}
      <div
        className="absolute bottom-[12%] right-[9%] grid h-[38%] w-[30%] place-items-center rounded-[28px] bg-white shadow-[0_22px_36px_-20px_rgba(23,19,15,0.5)]"
        style={{ transform: `rotate(${2 - (h % 5)}deg)`, color: tone.fg }}
      >
        <Icon className="h-[46%] w-[46%]" />
      </div>
    </div>
  );
}
