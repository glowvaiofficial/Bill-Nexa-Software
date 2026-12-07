// Fallbacks used only when an outlet has not filled in its own profile yet.
// Every outlet's own name, phone, FSSAI, GSTIN and UPI ID come from its settings.
// The one address of the product. Printed table QR codes and the digital bill links sent on WhatsApp are built from it,
// so it must be the address people really use (billing, the sitemap and the public pages already are). It used to be the
// old vercel.app address here, which would have broken every printed QR the day that address was retired. The old address
// still serves the same app, so codes already printed keep working.
export const SITE_URL = 'https://vyaparadeepam.in';

export const RESTAURANT = {
  name: 'My Restaurant',
  phone: '',
  fssai: '',
  address: '',
  whatsapp: '',
  receiptBaseUrl: SITE_URL,
  upiQrPath: '',
};
