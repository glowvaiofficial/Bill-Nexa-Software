export interface Owner {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  restaurant_name: string;
  created_at: string;
}

export interface MenuCategory {
  id: string;
  owner_id?: string;
  name: string;
  sort_order: number;
  menu_card?: string;
}

export interface MenuItem {
  id: string;
  owner_id?: string;
  category_id: string;
  menu_card?: string;
  name: string;
  price: number;
  half_price?: number | null;
  image_url?: string;
  is_available: boolean;
  stock: number;
  track_stock?: boolean;
  // Which screen prepares this item. Defaults to the kitchen when not set.
  station?: 'kitchen' | 'bar';
}

export interface RawMaterial {
  id: string;
  owner_id?: string;
  name: string;
  unit: string;
  quantity: number;
  min_threshold: number;
}

export interface RestaurantTable {
  id: string;
  owner_id?: string;
  table_number: number;
  qr_code_url?: string;
  is_occupied: boolean;
  section?: string;
  seats?: number;
}

export type OrderType = 'dine-in' | 'takeaway' | 'delivery';
export type OrderStatus = 'pending' | 'cooking' | 'served' | 'completed' | 'cancelled';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'due';

export interface OrderItem {
  id: string;
  order_id?: string;
  menu_item_id: string;
  item_name: string;
  qty: number;
  price: number;
  variant: 'full' | 'half';
}

export interface Order {
  // The unguessable id of this bill's public receipt (receipts/{receipt_id}); see lib/receiptDoc.ts.
  receipt_id?: string;
  id: string;
  owner_id?: string;
  taken_by?: string;
  billed_by?: string;
  billed_by_name?: string;
  payments?: { method: PaymentMethod; amount: number }[];
  coupon_code?: string;
  platform?: string;
  points_redeemed?: number;
  points_earned?: number;
  external_id?: string;
  commission_pct?: number;
  invoice_no?: string;
  invoice_seq?: number;
  tax_rate?: number;
  cgst?: number;
  sgst?: number;
  table_id?: string | null;
  table_number?: number | null;
  order_number: string;
  type: OrderType;
  status: OrderStatus;
  payment_method: PaymentMethod;
  total: number;
  tax: number;
  discount: number;
  discount_approval_id?: string;
  extra_charges?: number;
  tips?: number;
  special_request?: string;
  payment_details?: string;
  is_credit?: boolean;
  is_deleted?: boolean;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  print_count?: number;
  source?: string;
  session_id?: string;
  created_at: string;
  items: OrderItem[];
}

export interface CashDrawerEntry {
  id: string;
  owner_id?: string;
  type: 'in' | 'out';
  amount: number;
  category?: string;
  note: string;
  date: string;
  source?: 'auto' | 'manual';
  // The bill an automatic entry belongs to (cash sales, and the offset when that bill is voided).
  order_id?: string;
}

export interface StockLogItem {
  name: string;
  menu_item_id?: string;
  change: number;
}

export interface StockLog {
  id: string;
  owner_id?: string;
  logged_by: string;
  source: string;
  date: string;
  items: StockLogItem[];
}

export interface ShiftLog {
  id: string;
  owner_id?: string;
  date: string;
  opening: number;
  cash_in: number;
  cash_out: number;
  closing: number;
  actual_cash?: number | null;
  difference?: number | null;
  closed_by?: string;
  approval_id?: string | null;
  difference_reason?: string | null;
  void_review_confirmed?: boolean;
  closed_at: string;
}

export interface Expense {
  id: string;
  owner_id?: string;
  title: string;
  amount: number;
  category: string;
  date: string;
}

export interface Customer {
  id: string;
  owner_id?: string;
  name: string;
  phone: string;
  total_due: number;
  address?: string;
  email?: string;
  credit_limit?: number;
  opening_due?: number;
  visits_count?: number;
  total_spend?: number;
}

export interface Employee {
  id: string;
  owner_id?: string;
  name: string;
  role: string;
  phone: string;
  salary: number;
  joined_at: string;
}

export type PrinterWidth = 'retsol-rtp80' | 'auto-fit' | '58mm' | '72mm' | '80mm';
export type ReceiptFont = 'clean-sans' | 'compact-sans' | 'mono';
export type ReceiptFontSize = 'normal' | 'large' | 'compact';
export interface PrintStyle { font: ReceiptFont; size: ReceiptFontSize }

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'order' | 'inventory' | 'cash' | 'system';
}


export interface Product {
  id: string;
  owner_id: string;
  barcode: string;
  name: string;
  category: string;
  price: number;
  cost?: number;
  gst_rate?: number;
  stock: number;
  low_stock_at: number;
  active: boolean;
  created_at: string;
}

export interface Supplier {
  id: string;
  owner_id: string;
  name: string;
  phone?: string;
  gstin?: string;
  created_at: string;
}

export interface PurchaseLine {
  product_id: string;
  name: string;
  qty: number;
  unit_cost: number;
  expiry_date?: string;
}

export interface Purchase {
  id: string;
  owner_id: string;
  supplier_id: string;
  supplier_name: string;
  invoice_no: string;
  purchase_date: string;
  lines: PurchaseLine[];
  total: number;
  paid: number;
  created_at: string;
}

export interface Batch {
  id: string;
  owner_id: string;
  product_id: string;
  product_name: string;
  lot_no: string;
  qty_remaining: number;
  expiry_date: string;
  unit_cost: number;
  received_at: string;
}

export interface LoyaltyMember {
  id: string;
  owner_id: string;
  phone: string;
  name: string;
  points: number;
  visits: number;
  lifetime_spend: number;
  updated_at: string;
}

export interface Campaign {
  id: string;
  owner_id: string;
  title: string;
  message: string;
  audience: string;
  recipients: { phone: string; name: string; sent_at: string | null }[];
  created_at: string;
}

export interface KitchenTicket {
  id: string;
  owner_id: string;
  order_id: string;
  order_number: string;
  table_number: number | null;
  order_type: string;
  items: { name: string; qty: number; variant?: string; station?: 'kitchen' | 'bar' }[];
  notes?: string;
  status: 'new' | 'cooking' | 'ready';
  source: 'pos' | 'qr_order' | 'online' | 'aggregator';
  created_at: string;
  started_at?: string | null;
  ready_at?: string | null;
}

export interface Coupon {
  id: string;
  owner_id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  min_order: number;
  valid_until: string;
  max_uses: number | null;
  uses: number;
  active: boolean;
  created_at: string;
}

export interface ExtractedItem {
  name: string;
  price: number;
  half_price: number | null;
  full_price: number | null;
  notes?: string;
}

export interface ExtractedCategory {
  name: string;
  items: ExtractedItem[];
}

export interface ExtractedMenuData {
  categories: ExtractedCategory[];
}
