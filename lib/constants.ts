// Fallbacks used only when an outlet has not filled in its own profile yet.
// Every outlet's own name, phone, FSSAI, GSTIN and UPI ID come from its settings.
// The one address of the product. Printed table QR codes and the digital bill links sent on WhatsApp are built from it.
// Uses NEXT_PUBLIC_SITE_URL (when a custom domain is set) or Vercel's deployment URL, with a Vercel fallback.
const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
// In the browser only NEXT_PUBLIC_SITE_URL exists, so this fallback is what QR codes and bill links use until it is set.
// It must be the address that really serves the app.
export const SITE_URL = (rawSiteUrl || 'https://bill-nexa-software-five.vercel.app').replace(/\/+$/, '');

export const RESTAURANT = {
  name: 'My Restaurant',
  phone: '',
  fssai: '',
  address: '',
  whatsapp: '',
  receiptBaseUrl: SITE_URL,
  upiQrPath: '',
};
