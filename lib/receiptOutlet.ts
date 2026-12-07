// The outlet details printed on every digital bill, WhatsApp bill and receipt. They come from
// the owner's own profile (Restaurant Profile and System Settings), so each outlet's bill
// shows its own name, address, phone and identifiers. Nothing here falls back to another outlet.

export interface OutletProfile {
  restaurant_name?: string;
  phone?: string;
  address?: string;
  fssai_no?: string;
  gstin?: string;
  show_gstin_on_bill?: boolean;
  upi_id?: string;
  receipt_footer?: string;
}

export interface ReceiptOutlet {
  restaurant_name: string;
  restaurant_phone: string;
  restaurant_address: string;
  restaurant_fssai: string;
  restaurant_gstin: string;
  restaurant_upi: string;
  restaurant_footer: string;
}

export function receiptOutlet(profile: OutletProfile | null | undefined): ReceiptOutlet {
  return {
    restaurant_name: (profile?.restaurant_name || '').trim() || '',
    restaurant_phone: profile?.phone || '',
    restaurant_address: profile?.address || '',
    restaurant_fssai: profile?.fssai_no || '',
    restaurant_gstin: profile?.show_gstin_on_bill === false ? '' : (profile?.gstin || ''),
    restaurant_upi: profile?.upi_id || '',
    restaurant_footer: profile?.receipt_footer || '',
  };
}

// The single name used everywhere the outlet's name is shown: POS, bills, KOTs, sidebar and guest pages.
export function outletName(profile: OutletProfile | null | undefined): string {
  return (profile?.restaurant_name || '').trim() || '';
}
