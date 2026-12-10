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

// Every slug gets one of these colour pairs, so a picture, an icon tile and a menu row for the same thing match.
const TONES = [
  { bg: '#E6E9FF', fg: '#3347FF', soft: '#CDD3FF' },
  { bg: '#FFF0C7', fg: '#9A6300', soft: '#FFE39A' },
  { bg: '#D5F5EA', fg: '#07775B', soft: '#A9EAD3' },
  { bg: '#FFE1E1', fg: '#C23030', soft: '#FFC4C4' },
  { bg: '#EBDDFF', fg: '#6A33C9', soft: '#D8C0FF' },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function iconFor(slug: string): React.ComponentType<{ className?: string }> {
  return ICONS[slug] || Receipt;
}

export function toneFor(slug: string) {
  return TONES[hash(slug) % TONES.length];
}

// A drawn picture for each industry and feature when no screenshot exists: a tinted panel, a grid, a mock screen and an icon tile.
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
    return <img src={photo} alt={label || ''} className={`h-full w-full rounded-[18px] border-[1.5px] border-nx-ink object-cover ${className}`} />;
  }
  const h = hash(slug);
  const tone = toneFor(slug);
  const Icon = iconFor(slug);
  const bars = [78, 52, 90, 44].map((w, i) => 30 + ((w + ((h >> i) % 30)) % 60));

  return (
    <div
      role="img"
      aria-label={label || slug}
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-[18px] border-[1.5px] border-nx-ink ${className}`}
      style={{ background: tone.bg }}
    >
      <div className="nx-gridbg absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full" style={{ background: tone.soft }} aria-hidden="true" />

      {/* a small mock screen */}
      <div className="absolute left-[8%] top-[16%] w-[52%] rounded-xl border-[1.5px] border-nx-ink bg-white p-3 shadow-[4px_4px_0_#0B1026]" style={{ transform: `rotate(${(h % 5) - 2}deg)` }}>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-nx-ink/80" /><span className="h-2 w-2 rounded-full bg-nx-ink/30" /><span className="h-2 w-2 rounded-full bg-nx-ink/30" />
        </div>
        <div className="mt-3 space-y-2">
          {bars.map((w, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="h-2 rounded-full" style={{ width: `${w}%`, background: i === 0 ? tone.fg : 'rgba(11,16,38,.16)' }} />
              <div className="h-2 w-[16%] rounded-full bg-nx-ink/10" />
            </div>
          ))}
        </div>
      </div>

      {/* the icon tile */}
      <div
        className="absolute bottom-[12%] right-[9%] grid h-[36%] w-[27%] place-items-center rounded-2xl border-[1.5px] border-nx-ink bg-white shadow-[4px_4px_0_#0B1026]"
        style={{ transform: `rotate(${2 - (h % 5)}deg)`, color: tone.fg }}
      >
        <Icon className="h-[48%] w-[48%]" />
      </div>
    </div>
  );
}
