"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { db, collection, onSnapshot, doc, getDocFromServer, setDoc, addDoc, updateDoc, deleteDoc, getDocs, query, where, increment, auth, onAuthStateChanged, signOut, User, runTransaction, writeBatch } from '@/lib/firebase';
import { logMenuChange, saveBillThroughServer, ServerRefused } from '@/lib/theftClient';
import { StaffMember } from './staff';
import { computeBill, subtotalOf } from './bill';
import { isStockTracked, sellBlockReason } from './stockRules';
import type { Coupon, Product, Batch, LoyaltyMember } from '@/types';
import { receiptOutlet } from '@/lib/receiptOutlet';
import { newReceiptId, receiptFromOrder } from '@/lib/receiptDoc';
import { DEFAULT_MENUS, DEFAULT_MENU_CARD, belongsToMenuCard, removeMenuCardData } from '@/lib/menuCards';
import { firebaseIdentityKind } from '@/lib/firebaseIdentity';
import { 
  MenuItem, 
  MenuCategory, 
  RestaurantTable, 
  Order, 
  RawMaterial, 
  CashDrawerEntry, 
  Expense, 
  Customer, 
  Employee, 
  NotificationItem,
  OrderType,
  PaymentMethod,
  StockLog,
  ShiftLog,
  PrinterWidth,
  ReceiptFont,
  ReceiptFontSize
} from '@/types';

export interface UserProfile {
  // Owner opt-in: estimate ingredient use from fixed amounts when matching dishes sell (see placeCurrentOrder). Off by default.
  ingredient_estimates?: boolean;
  uid: string;
  restaurant_name: string;
  owner_name: string;
  phone?: string;
  email: string;
  role: string;
  created_at?: string;
  plan?: 'free_trial' | 'growth_pro' | 'enterprise_unlimited';
  menu_limit?: number;
  subscription_status?: 'active' | 'expired' | 'trial' | 'past_due' | 'halted' | 'paused' | 'cancelled';
  is_super_admin?: boolean;
  trial_started_at?: string;
  trial_ends_at?: string;
  subscription_expires_at?: string;
  subscription_current_start?: string;
  subscription_current_end?: string;
  subscription_start_at?: string;
  razorpay_plan?: 'monthly' | 'yearly';
  razorpay_status?: string;
  state?: string;
  order_types?: string[];
  table_count?: number;
  default_paper_width?: string;
  void_approval?: string;
  discount_limit?: number;
  role_permissions?: Record<string, Record<string, boolean>>;
  alert_settings?: Record<string, unknown>;
  menu_seeded?: boolean;
  menu_source?: string;
  menu_cards?: string[];
  razorpay_short_url?: string;
  razorpay_subscription_id?: string;
  last_paid_at?: string;
  paid_total_paise?: number;
  trial_extended_days?: number;
  subscription_source?: 'razorpay' | 'admin';
  last_login_at?: string;
  session_count?: number;
  is_frozen?: boolean;
  last_active_at?: string;
  gst_default_rate?: number;
  loyalty_earn_per_100?: number;
  loyalty_value_per_point?: number;
  invoice_prefix?: string;
  expiry_warn_days?: number;
  max_discount_pct?: number | null;
  service_charge_pct?: number;
  receipt_footer?: string;
  show_gstin_on_bill?: boolean;
  upi_id?: string;
  pending_alert_minutes?: number;
  gstin?: string;
  address?: string;
  fssai_no?: string;
  // What kind of place this is (restaurant, cafe, cloud kitchen...), collected at onboarding.
  business_type?: string;
}

// Initial state
const INITIAL_CATEGORIES: MenuCategory[] = [
  { id: 'cat-1', name: 'FRIED RICE', sort_order: 1, menu_card: 'Main Menu' },
  { id: 'cat-2', name: 'NOODLES', sort_order: 2, menu_card: 'Main Menu' },
  { id: 'cat-3', name: 'CHINESE VEG', sort_order: 3, menu_card: 'Main Menu' },
  { id: 'cat-4', name: 'CHINESE NON VEG', sort_order: 4, menu_card: 'Main Menu' },
  { id: 'cat-5', name: 'BAGARA AND COMBOS', sort_order: 5, menu_card: 'Main Menu' },
  { id: 'cat-6', name: 'CHICKEN BIRYANI', sort_order: 6, menu_card: 'Main Menu' },
  { id: 'cat-7', name: 'BEVERAGES', sort_order: 7, menu_card: 'Beverages Menu' },
];

const INITIAL_MENU: MenuItem[] = [
  // FRIED RICE
  { id: 'm-1', category_id: 'cat-1', menu_card: 'Main Menu', name: 'Chicken Fried Rice', price: 240, half_price: 130, is_available: true, stock: 50 },
  { id: 'm-2', category_id: 'cat-1', menu_card: 'Main Menu', name: 'Egg Fried Rice', price: 200, half_price: 110, is_available: true, stock: 50 },
  { id: 'm-3', category_id: 'cat-1', menu_card: 'Main Menu', name: 'Veg Fried Rice', price: 180, half_price: 100, is_available: true, stock: 50 },
  { id: 'm-4', category_id: 'cat-1', menu_card: 'Main Menu', name: 'Schezwan Chicken Fried Rice', price: 260, half_price: 140, is_available: true, stock: 50 },
  { id: 'm-5', category_id: 'cat-1', menu_card: 'Main Menu', name: 'Paneer Fried Rice', price: 220, half_price: 120, is_available: true, stock: 50 },

  // NOODLES
  { id: 'm-6', category_id: 'cat-2', menu_card: 'Main Menu', name: 'Chicken Soft Noodles', price: 230, half_price: 125, is_available: true, stock: 50 },
  { id: 'm-7', category_id: 'cat-2', menu_card: 'Main Menu', name: 'Veg Hakka Noodles', price: 170, half_price: 95, is_available: true, stock: 50 },
  { id: 'm-8', category_id: 'cat-2', menu_card: 'Main Menu', name: 'Egg Noodles', price: 190, half_price: 105, is_available: true, stock: 50 },
  { id: 'm-9', category_id: 'cat-2', menu_card: 'Main Menu', name: 'Schezwan Chicken Noodles', price: 250, half_price: 135, is_available: true, stock: 50 },

  // CHINESE NON VEG
  { id: 'm-10', category_id: 'cat-4', menu_card: 'Main Menu', name: 'Chilli Chicken (Dry/Gravy)', price: 280, half_price: 150, is_available: true, stock: 50 },
  { id: 'm-11', category_id: 'cat-4', menu_card: 'Main Menu', name: 'Chicken 65', price: 290, half_price: 160, is_available: true, stock: 50 },
  { id: 'm-12', category_id: 'cat-4', menu_card: 'Main Menu', name: 'Chicken Manchurian', price: 270, half_price: 145, is_available: true, stock: 50 },
  { id: 'm-13', category_id: 'cat-4', menu_card: 'Main Menu', name: 'Pepper Chicken', price: 300, half_price: 165, is_available: true, stock: 50 },

  // CHICKEN BIRYANI & BAGARA
  { id: 'm-14', category_id: 'cat-6', menu_card: 'Main Menu', name: 'Special Chicken Dum Biryani', price: 290, half_price: 160, is_available: true, stock: 50 },
  { id: 'm-15', category_id: 'cat-6', menu_card: 'Main Menu', name: 'Single Chicken Biryani', price: 170, half_price: null, is_available: true, stock: 50 },
  { id: 'm-16', category_id: 'cat-5', menu_card: 'Main Menu', name: 'Bagara Rice with Chicken Curry Combo', price: 250, half_price: 135, is_available: true, stock: 50 },
  { id: 'm-17', category_id: 'cat-5', menu_card: 'Main Menu', name: 'Unlimited Bagara Rice Combo', price: 220, half_price: null, is_available: true, stock: 50 },

  // BEVERAGES
  { id: 'm-18', category_id: 'cat-7', menu_card: 'Beverages Menu', name: 'Thums Up (750ml)', price: 50, half_price: null, is_available: true, stock: 100 },
  { id: 'm-19', category_id: 'cat-7', menu_card: 'Beverages Menu', name: 'Sprite (750ml)', price: 50, half_price: null, is_available: true, stock: 100 },
  { id: 'm-20', category_id: 'cat-7', menu_card: 'Beverages Menu', name: 'Fresh Lime Soda', price: 60, half_price: null, is_available: true, stock: 100 },
];

const INITIAL_TABLES: RestaurantTable[] = Array.from({ length: 10 }, (_, i) => ({
  id: `tbl-${i + 1}`,
  table_number: i + 1,
  qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=VD_TABLE_${i + 1}`,
  is_occupied: false,
}));

const INITIAL_ORDERS: Order[] = [];
const INITIAL_RAW_MATERIALS: RawMaterial[] = [
  { id: 'rm-1', name: 'Basmati Biryani Rice', unit: 'kg', quantity: 85, min_threshold: 20 },
  { id: 'rm-2', name: 'Fresh Chicken', unit: 'kg', quantity: 18, min_threshold: 25 },
  { id: 'rm-3', name: 'Sunflower Cooking Oil', unit: 'liters', quantity: 40, min_threshold: 15 },
  { id: 'rm-4', name: 'Garam Masala & Spices', unit: 'kg', quantity: 6.5, min_threshold: 2 },
  { id: 'rm-5', name: 'Amul Butter & Cream', unit: 'kg', quantity: 12, min_threshold: 5 },
];

const INITIAL_CASH_DRAWER: CashDrawerEntry[] = [];

const INITIAL_EXPENSES: Expense[] = [
  { id: 'exp-1', title: 'Commercial Gas Cylinder Refill', amount: 1850, category: 'Utilities', date: '2026-09-15T10:00:00.000Z' },
];

const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'cust-1', name: 'Suresh Menon', phone: '+91 97654 32109', total_due: 0 },
];

const INITIAL_EMPLOYEES: Employee[] = [
  { id: 'emp-1', name: 'Master Chef Rahmatullah', role: 'Head Biryani Chef', phone: '+91 98711 00112', salary: 35000, joined_at: '2023-04-15' },
];

interface AppStateContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  isAuthLoading: boolean;
  logoutUser: () => Promise<void>;

  menus: string[];
  activeMenu: string;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: RestaurantTable[];
  orders: Order[];
  rawMaterials: RawMaterial[];
  cashDrawer: CashDrawerEntry[];
  expenses: Expense[];
  customers: Customer[];
  employees: Employee[];
  notifications: NotificationItem[];
  cart: { item: MenuItem; qty: number; variant: 'full' | 'half'; variantLabel?: string }[];
  cartOrderType: OrderType;
  cartTableId: string | null;
  cartCustomerName: string;
  cartCustomerPhone: string;
  cartDiscount: number;
  stockLogs: StockLog[];
  shiftLogs: ShiftLog[];
  openingBalances: Record<string, number>;
  cartTaxPercent: number;
  printerWidth: PrinterWidth;
  setPrinterWidth: (width: PrinterWidth) => void;
  printCopies: number;
  setPrintCopies: (copies: number) => void;
  receiptFont: ReceiptFont;
  setReceiptFont: (font: ReceiptFont) => void;
  receiptFontSize: ReceiptFontSize;
  setReceiptFontSize: (size: ReceiptFontSize) => void;
  masterResetSystem: () => Promise<void>;
  loadSampleDemoData: () => void;

  setActiveMenu: (menuName: string) => void;

  addMenuCard: (menuName: string) => void;
  // Both return the reason an item could not be added (unavailable, out of stock), or null when it was.
  addToCart: (item: MenuItem, variant?: 'full' | 'half', variantLabel?: string) => string | null;
  updateCartQty: (itemId: string, variant: 'full' | 'half', delta: number) => string | null;
  removeFromCart: (itemId: string, variant: 'full' | 'half') => void;
  clearCart: () => void;
  setCartOrderType: (type: OrderType) => void;
  setCartTableId: (tableId: string | null) => void;
  setCartCustomerName: (name: string) => void;
  setCartCustomerPhone: (phone: string) => void;
  setCartDiscount: (amount: number) => void;
  placeCurrentOrder: (
    paymentMethod: PaymentMethod,
    overrides?: {
      discount?: number;
      extraCharges?: number;
      tips?: number;
      specialRequest?: string;
      paymentDetails?: string;
      isCredit?: boolean;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      customerAddress?: string;
      printCount?: number;
      payments?: { method: PaymentMethod; amount: number }[];
      couponId?: string;
      couponCode?: string;
      pointsRedeemed?: number;
      discountApprovalId?: string;
      orderId?: string;
    }
  ) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  deleteOrder: (orderId: string) => void;
  resetDashboardData: () => Promise<void>;
  resetCashDrawerData: () => Promise<void>;
  resetMenuData: () => Promise<void>;
  resetStockData: () => Promise<void>;
  resetCustomerData: () => Promise<void>;
  addStockLog: (log: Omit<StockLog, 'id' | 'date'>) => Promise<boolean>;
  closeShift: (shift: Omit<ShiftLog, 'closed_at' | 'id'> & { id?: string }) => Promise<boolean>;
  staffList: StaffMember[];
  coupons: Coupon[];
  products: Product[];
  batches: Batch[];
  loyalty: LoyaltyMember[];
  addProductByBarcode: (code: string) => { ok: boolean; message: string };
  activeStaff: StaffMember | null;
  dataOwnerId: string | null;
  signInStaff: (staffId: string, pin: string) => Promise<boolean>;
  signOutStaff: () => void;
  setOpeningBalanceForDate: (dateKey: string, amount: number) => Promise<boolean>;
  // Each of these returns whether it actually reached the cloud. The screen is rolled back to
  // what was really saved when it did not, instead of showing a change that never persisted.
  addMenuItem: (item: Omit<MenuItem, 'id'>) => Promise<boolean>;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => Promise<boolean>;
  deleteMenuItem: (id: string) => Promise<boolean>;
  addCategory: (name: string) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  bulkSaveExtractedItems: (
    extractedCategories: { name: string; items: { name: string; price: number; half_price?: number | null; full_price?: number | null }[] }[],
    mode?: 'append' | 'replace',
    menuCard?: string
  ) => Promise<boolean>;
  toggleTableOccupancy: (tableId: string) => void;
  addRawMaterial: (material: Omit<RawMaterial, 'id'>) => Promise<boolean>;
  updateRawMaterialQty: (id: string, qty: number) => Promise<boolean>;
  deleteRawMaterial: (id: string) => Promise<boolean>;
  addCashEntry: (entry: Omit<CashDrawerEntry, 'id' | 'date'> & { date?: string }) => Promise<boolean>;
  addExpense: (expense: Omit<Expense, 'id' | 'date'>) => Promise<boolean>;
  addCustomer: (customer: Omit<Customer, 'id'>) => Promise<boolean>;
  settleCustomerDue: (customerId: string, amount: number, method?: 'cash' | 'upi' | 'card') => Promise<string | null>;
  addEmployee: (employee: Omit<Employee, 'id'>) => Promise<boolean>;
  markNotificationsAsRead: () => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [dataOwnerId, setDataOwnerId] = useState<string | null>(null);
  const [staffClaim, setStaffClaim] = useState<{ id: string; name: string; role: any } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  // Firebase Auth (Google) is the ONLY source of identity. Firestore security rules key off
  // request.auth.uid, so userProfile must always mirror the signed-in Firebase user — never a
  // locally-fabricated session — or reads/writes scoped by owner_id will simply be denied.
  useEffect(() => {
    let profileUnsubscribe: (() => void) | null = null;
    let authGeneration = 0;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const generation = ++authGeneration;
      profileUnsubscribe?.();
      profileUnsubscribe = null;
      setIsAuthLoading(true);

      if (!user) {
        setCurrentUser(null);
        setDataOwnerId(null);
        setStaffClaim(null);
        setUserProfile(null);
        setMenuItems([]);
        setCategories([]);
        setRawMaterials([]);
        setProducts([]);
        setBatches([]);
        setStockLogs([]);
        setOrders([]);
        setCoupons([]);
        setLoyalty([]);
        setStaffList([]);
        setIsAuthLoading(false);
        return;
      }

      let tokenResult;
      try {
        tokenResult = await user.getIdTokenResult();
      } catch (error) {
        console.warn('Firebase identity check failed:', error);
        if (auth.currentUser?.uid === user.uid) await signOut(auth).catch(() => undefined);
        setCurrentUser(null);
        setDataOwnerId(null);
        setStaffClaim(null);
        setUserProfile(null);
        setIsAuthLoading(false);
        return;
      }

      if (generation !== authGeneration) return;
      const claims = tokenResult.claims;
      const identity = firebaseIdentityKind({
        email_verified: claims.email_verified,
        firebase: { sign_in_provider: tokenResult.signInProvider },
        owner_id: claims.owner_id,
        staff_id: claims.staff_id,
      });
      if (identity === 'denied') {
        console.warn('Rejected session: verified Google sign-in or a valid staff session is required.');
        if (auth.currentUser?.uid === user.uid) await signOut(auth).catch(() => undefined);
        setCurrentUser(null);
        setDataOwnerId(null);
        setStaffClaim(null);
        setUserProfile(null);
        setIsAuthLoading(false);
        return;
      }

      setCurrentUser(user);
      const ownerId = claims.owner_id ? String(claims.owner_id) : user.uid;
      const claim = claims.role
        ? { id: String(claims.staff_id || ''), name: String(claims.name || ''), role: claims.role }
        : null;

      if (identity === 'google_owner') {
        setDoc(doc(db, 'users', user.uid), { last_login_at: new Date().toISOString(), session_count: increment(1) }, { merge: true }).catch((err) => console.warn('Login record notice:', err));
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        setDoc(doc(db, 'activity_days', `${user.uid}_${today}`), { owner_id: user.uid, date: today, last_seen_at: new Date().toISOString() }, { merge: true }).catch((err) => console.warn('Activity record notice:', err));
      }

      setDataOwnerId(ownerId);
      setStaffClaim(claim);
      const userDocRef = doc(db, 'users', ownerId);
      profileUnsubscribe = onSnapshot(userDocRef, (docSnap) => {
        if (generation !== authGeneration || docSnap.metadata.fromCache) return;
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          if (!data.uid && ownerId === user.uid) {
            setDoc(userDocRef, { uid: ownerId }, { merge: true }).catch((err) => console.warn('Profile uid notice:', err));
          }
          setUserProfile({ ...data, uid: ownerId });
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            restaurant_name: '',
            owner_name: user.displayName || 'Owner',
            email: user.email || '',
            role: 'owner',
            created_at: new Date().toISOString(),
          };
          setDoc(userDocRef, newProfile).catch((err) => console.warn('Failed to create user profile:', err));
          setUserProfile(newProfile);
        }
        setIsAuthLoading(false);
      }, (err) => {
        console.warn('User profile sync notice:', err);
        if (generation === authGeneration) setIsAuthLoading(false);
      });

      getDocFromServer(userDocRef)
        .then((serverSnap) => {
          if (generation !== authGeneration) return;
          if (serverSnap.exists()) {
            setUserProfile({ ...(serverSnap.data() as UserProfile), uid: ownerId });
          } else if (identity === 'google_owner') {
            const newProfile: UserProfile = {
              uid: user.uid,
              restaurant_name: '',
              owner_name: user.displayName || 'Owner',
              email: user.email || '',
              role: 'owner',
              created_at: new Date().toISOString(),
            };
            setDoc(userDocRef, newProfile).catch((err) => console.warn('Failed to create user profile:', err));
            setUserProfile(newProfile);
          }
          setIsAuthLoading(false);
        })
        .catch((err) => {
          console.warn('Profile check notice:', err);
          if (generation === authGeneration) setIsAuthLoading(false);
        });
    });

    return () => {
      authGeneration += 1;
      profileUnsubscribe?.();
      unsubscribe();
    };
  }, []);

  const logoutUser = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Logout error:", e);
    }
    setCurrentUser(null);
    setUserProfile(null);
    try {
      localStorage.removeItem('hfc_user_session');
      sessionStorage.clear();
    } catch (e) {
      console.error(e);
    }
  };


  const [menus, setMenus] = useState<string[]>([...DEFAULT_MENUS]);
  const [activeMenu, setActiveMenu] = useState<string>(DEFAULT_MENU_CARD);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>(INITIAL_TABLES);

  // The outlet's floor plan. When the owner has laid out tables, they replace the starter tables.
  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, "floor_tables"), where("owner_id", "==", dataOwnerId)),
      (snapshot) => {
        if (snapshot.empty) return;
        const list: RestaurantTable[] = [];
        snapshot.forEach((d) => {
          const v = d.data();
          list.push({
            id: d.id,
            owner_id: v.owner_id,
            table_number: v.table_number,
            section: v.section || 'Main Hall',
            seats: v.seats || 4,
            qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=VD_TABLE_${v.table_number}`,
            is_occupied: false,
          });
        });
        list.sort((a, b) => a.table_number - b.table_number);
        setTables(list);
      },
      (err) => console.warn("Floor plan sync notice:", err)
    );
    return () => unsub();
  }, [dataOwnerId]);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  // Lists start empty and fill from the outlet's own records. The sample records only appear through "load sample data".
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [cashDrawer, setCashDrawer] = useState<CashDrawerEntry[]>(INITIAL_CASH_DRAWER);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [shiftLogs, setShiftLogs] = useState<ShiftLog[]>([]);
  const [openingBalances, setOpeningBalances] = useState<Record<string, number>>({});

  // Sync this outlet's own menu (owner_id-scoped) with Firestore. The cloud is the only
  // source: an empty collection means an empty menu. Nothing is seeded automatically; the
  // starter menu only comes in through the explicit "load sample data" action.
  useEffect(() => {
    if (!dataOwnerId) return;
    const uid = dataOwnerId;

    const unsubItems = onSnapshot(
      query(collection(db, 'menu_items'), where('owner_id', '==', uid)),
      (snapshot) => {
        const cloudItems: MenuItem[] = [];
        snapshot.forEach((d) => cloudItems.push({ id: d.id, ...d.data() } as MenuItem));
        setMenuItems(cloudItems);
        // A new outlet with no menu gets the sample once. Checked on the server first, so a menu the owner already
        // has or has deleted is never replaced by the sample.
        if (cloudItems.length === 0 && !snapshot.metadata.fromCache) {
          getDocFromServer(doc(db, 'users', uid)).then((u) => {
            if (u.data()?.menu_seeded !== true) seedSampleMenu(uid);
          }).catch(() => undefined);
        }
      },
      (err) => console.warn('Menu items sync notice:', err)
    );

    const unsubCats = onSnapshot(
      query(collection(db, 'menu_categories'), where('owner_id', '==', uid)),
      (snapshot) => {
        const cloudCats: MenuCategory[] = [];
        snapshot.forEach((d) => cloudCats.push({ id: d.id, ...d.data() } as MenuCategory));
        cloudCats.sort((a, b) => a.sort_order - b.sort_order);
        setCategories(cloudCats);
      },
      (err) => console.warn('Menu categories sync notice:', err)
    );

    return () => {
      unsubItems();
      unsubCats();
    };
  }, [dataOwnerId]);

  const [cart, setCart] = useState<{ item: MenuItem; qty: number; variant: 'full' | 'half'; variantLabel?: string }[]>([]);
  const [cartOrderType, setCartOrderType] = useState<OrderType>('dine-in');
  const [cartTableId, setCartTableId] = useState<string | null>('tbl-1');
  const [cartCustomerName, setCartCustomerName] = useState('');
  const [cartCustomerPhone, setCartCustomerPhone] = useState('');
  const [cartDiscount, setCartDiscount] = useState(0);
  const cartTaxPercent = userProfile?.gst_default_rate ?? 0;

  const [printerWidth, setPrinterWidthState] = useState<PrinterWidth>('80mm');
  const [printCopies, setPrintCopiesState] = useState<number>(1);
  const [receiptFont, setReceiptFontState] = useState<ReceiptFont>('clean-sans');
  const [receiptFontSize, setReceiptFontSizeState] = useState<ReceiptFontSize>('large');

  // A device with no saved printer width uses the outlet's paper width from onboarding.
  useEffect(() => {
    const w = userProfile?.default_paper_width;
    if (!w) return;
    try {
      if (!localStorage.getItem('hfc_printer_width')) setPrinterWidthState(w as PrinterWidth);
    } catch {
      // Storage can be blocked; the default stays.
    }
  }, [userProfile?.default_paper_width]);

  const setPrinterWidth = (w: PrinterWidth) => {
    setPrinterWidthState(w);
    try {
      localStorage.setItem('hfc_printer_width', JSON.stringify(w));
    } catch (e) {
      console.error(e);
    }
  };

  const setPrintCopies = (c: number) => {
    const valid = Math.max(1, Math.min(4, c));
    setPrintCopiesState(valid);
    try {
      localStorage.setItem('hfc_print_copies', JSON.stringify(valid));
    } catch (e) {
      console.error(e);
    }
  };

  const setReceiptFont = (f: ReceiptFont) => {
    setReceiptFontState(f);
    try {
      localStorage.setItem('hfc_receipt_font', JSON.stringify(f));
    } catch (e) {
      console.error(e);
    }
  };

  const setReceiptFontSize = (s: ReceiptFontSize) => {
    setReceiptFontSizeState(s);
    try {
      localStorage.setItem('hfc_receipt_font_size', JSON.stringify(s));
    } catch (e) {
      console.error(e);
    }
  };

  // The sample menu is written to the database in one batch; the live listener then shows it. It is never put on
  // screen directly, because the listener would replace it with the database's state and the menu would flicker.
  const menuSeededRef = useRef<boolean | undefined>(undefined);
  const seedingRef = useRef(false);
  const seedFailedRef = useRef(false);
  useEffect(() => { menuSeededRef.current = userProfile?.menu_seeded; }, [userProfile?.menu_seeded]);

  const seedSampleMenu = async (uid: string) => {
    // Only the owner's own sign-in may write the sample menu (a staff PIN sign-in cannot, and would just fail again and again).
    if (seedingRef.current || seedFailedRef.current || auth.currentUser?.uid !== uid) return;
    seedingRef.current = true;
    try {
      // Already has the sample (from an earlier load)? Then nothing to add.
      const existing = await getDocs(query(collection(db, 'menu_items'), where('owner_id', '==', uid)));
      if (existing.docs.some((d) => /^(m-\d+|s.{1,10}-m-\d+)$/.test(d.id))) return;
      // The sample's ids are shared by every outlet, and a database record belongs to the outlet that wrote it. So each
      // outlet gets its own copies, with ids that start with its own uid.
      const prefix = `s${uid.slice(0, 10)}-`;
      const batch = writeBatch(db);
      INITIAL_CATEGORIES.forEach((c) => batch.set(doc(db, 'menu_categories', prefix + c.id), { ...c, id: prefix + c.id, owner_id: uid }));
      INITIAL_MENU.forEach((item) => batch.set(doc(db, 'menu_items', prefix + item.id), { ...item, id: prefix + item.id, category_id: prefix + item.category_id, owner_id: uid }));
      batch.set(doc(db, 'users', uid), { menu_seeded: true, menu_source: 'sample' }, { merge: true });
      await batch.commit();
      menuSeededRef.current = true;
    } catch (err) {
      console.warn('Sample menu sync notice:', err);
      seedFailedRef.current = true;
    } finally {
      seedingRef.current = false;
    }
  };

  // The owner has started their own menu (added, uploaded, deleted or reset it): the sample must not come back by itself.
  const markMenuOwned = () => {
    if (!dataOwnerId || menuSeededRef.current === true) return;
    menuSeededRef.current = true;
    setDoc(doc(db, 'users', dataOwnerId), { menu_seeded: true, menu_source: 'owner' }, { merge: true }).catch((err) => console.warn('Menu flag notice:', err));
  };

  const loadSampleDemoData = () => {
    if (dataOwnerId) {
      seedSampleMenu(dataOwnerId);
      return;
    }
    setCategories(INITIAL_CATEGORIES);
    setMenuItems(INITIAL_MENU);
    setRawMaterials(INITIAL_RAW_MATERIALS);
    setExpenses(INITIAL_EXPENSES);
    setCustomers(INITIAL_CUSTOMERS);
    setEmployees(INITIAL_EMPLOYEES);
  };

  const [isHydrated, setIsHydrated] = useState(false);

  // Load state from localStorage on mount & userProfile change (account isolated)
  useEffect(() => {
    const accountUid = userProfile?.uid || 'guest';
    try {
      // menuItems/categories are intentionally NOT loaded from localStorage here — they're
      // owned by the Firestore-backed sync effect above (owner_id-scoped), which is the only
      // way the public QR table-ordering flow (a different device entirely) can see this
      // outlet's real menu. Loading them from localStorage here would race with and
      // periodically clobber that cloud state.
      let availableMenus: string[] = [...DEFAULT_MENUS];
      const savedMenus = localStorage.getItem(`hfc_menus_${accountUid}`);
      if (savedMenus) {
        const parsed = JSON.parse(savedMenus);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((menu) => typeof menu === 'string')) {
          availableMenus = parsed;
          setMenus(parsed);
        } else {
          setMenus([...DEFAULT_MENUS]);
        }
      } else {
        setMenus([...DEFAULT_MENUS]);
      }
      const savedActiveMenu = localStorage.getItem(`hfc_active_menu_${accountUid}`);
      const parsedActiveMenu = savedActiveMenu ? JSON.parse(savedActiveMenu) : null;
      setActiveMenu(
        typeof parsedActiveMenu === 'string' && availableMenus.includes(parsedActiveMenu)
          ? parsedActiveMenu
          : availableMenus[0] || DEFAULT_MENU_CARD
      );

      const savedOrders = localStorage.getItem(`hfc_orders_${accountUid}`);
      if (savedOrders) {
        setOrders(JSON.parse(savedOrders));
      } else if (accountUid !== 'guest') {
        setOrders([]);
      }

      const savedTables = localStorage.getItem('hfc_tables');
      if (savedTables) setTables(JSON.parse(savedTables));

      // Every print setting is written to localStorage by its setter, so each one must also be read
      // back here — otherwise a reload silently resets copies, font and size to their defaults.
      const savedPrinterWidth = localStorage.getItem('hfc_printer_width');
      if (savedPrinterWidth) setPrinterWidthState(JSON.parse(savedPrinterWidth));
      const savedCopies = localStorage.getItem('hfc_print_copies');
      if (savedCopies) setPrintCopiesState(Math.max(1, Math.min(4, Number(JSON.parse(savedCopies)) || 1)));
      const savedFont = localStorage.getItem('hfc_receipt_font');
      if (savedFont) setReceiptFontState(JSON.parse(savedFont));
      const savedFontSize = localStorage.getItem('hfc_receipt_font_size');
      if (savedFontSize) setReceiptFontSizeState(JSON.parse(savedFontSize));
    } catch (e) {
      console.error('Failed to load state from localStorage:', e);
      setMenus([...DEFAULT_MENUS]);
      setActiveMenu(DEFAULT_MENU_CARD);
    } finally {
      setIsHydrated(true);
    }
  }, [userProfile?.uid]);

  // Shift history (closed cash drawers) synced per outlet.
  useEffect(() => {
    if (!userProfile?.uid) return;
    const unsub = onSnapshot(
      query(collection(db, "shifts"), where("owner_id", "==", userProfile.uid)),
      (snapshot) => {
        const list: ShiftLog[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as ShiftLog));
        list.sort((a, b) => new Date(b.closed_at).getTime() - new Date(a.closed_at).getTime());
        setShiftLogs(list);
      },
      (err) => console.warn("Shift sync notice:", err)
    );
    return () => unsub();
  }, [userProfile?.uid]);

  // Real-time Cloud Firestore Synchronization scoped per account. Reads the same top-level
  // `orders` collection that placeCurrentOrder/deleteOrder write to (previously this read a
  // `users/{uid}/orders` subcollection that nothing ever wrote to, so it never synced anything).
  useEffect(() => {
    if (!userProfile?.uid) return;
    try {
      const unsubOrders = onSnapshot(
        query(collection(db, 'orders'), where('owner_id', '==', userProfile.uid)),
        (snapshot) => {
          const cloudOrders: Order[] = [];
          snapshot.forEach((docSnap) => {
            const ord = docSnap.data() as Order;
            if (!ord.is_deleted) {
              cloudOrders.push(ord);
            }
          });
          cloudOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          // An empty answer is trusted once the server has confirmed it. Only a cache-only "empty" (the first, local
          // answer on a fresh load) is ignored. Before, an empty answer was always ignored, so voiding or deleting the
          // last bill left it on screen and in the totals.
          if (cloudOrders.length > 0 || !snapshot.metadata.fromCache) {
            setOrders(cloudOrders);
          }
        },
        (err) => {
          console.warn("Firestore user orders onSnapshot notice:", err);
        }
      );

      return () => {
        unsubOrders();
      };
    } catch (e) {
      console.warn("Firestore connection notice:", e);
    }
  }, [userProfile?.uid]);

  // Save state to localStorage scoped by user account UID
  useEffect(() => {
    if (!isHydrated) return;
    const accountUid = userProfile?.uid || 'guest';
    try {
      localStorage.setItem(`hfc_menus_${accountUid}`, JSON.stringify(menus));
      localStorage.setItem(`hfc_active_menu_${accountUid}`, JSON.stringify(activeMenu));
      // categories/menuItems deliberately excluded — Firestore (owner_id-scoped) is now
      // their source of truth, see the sync effect above.
      localStorage.setItem(`hfc_tables_${accountUid}`, JSON.stringify(tables));
      localStorage.setItem(`hfc_orders_${accountUid}`, JSON.stringify(orders));
      localStorage.setItem(`hfc_raw_materials_${accountUid}`, JSON.stringify(rawMaterials));
      localStorage.setItem(`hfc_cash_drawer_${accountUid}`, JSON.stringify(cashDrawer));
      localStorage.setItem(`hfc_expenses_${accountUid}`, JSON.stringify(expenses));
      localStorage.setItem(`hfc_customers_${accountUid}`, JSON.stringify(customers));
      localStorage.setItem(`hfc_employees_${accountUid}`, JSON.stringify(employees));
    } catch (e) {
      console.error('Failed to save state to localStorage:', e);
    }
  }, [
    isHydrated,
    userProfile?.uid,
    menus,
    activeMenu,
    tables,
    orders,
    rawMaterials,
    cashDrawer,
    expenses,
    customers,
    employees,
  ]);

  // Keep menu cards in sync across devices via userProfile.menu_cards + existing categories/items.
  useEffect(() => {
    if (!dataOwnerId) return;
    const discovered = new Set<string>([...DEFAULT_MENUS]);
    (userProfile?.menu_cards || []).forEach((m) => { if (typeof m === 'string' && m.trim()) discovered.add(m.trim()); });
    categories.forEach((c) => { if (c.menu_card && c.menu_card.trim()) discovered.add(c.menu_card.trim()); });
    menuItems.forEach((i) => { if (i.menu_card && i.menu_card.trim()) discovered.add(i.menu_card.trim()); });
    setMenus((prev) => {
      const merged = Array.from(new Set([...prev, ...discovered]));
      return merged.length === prev.length && merged.every((m, idx) => m === prev[idx]) ? prev : merged;
    });
  }, [dataOwnerId, userProfile?.menu_cards, categories, menuItems]);

  const addMenuCard = (menuName: string) => {
    const formatted = menuName.trim();
    if (!formatted) return;
    const existing = menus.find((menu) => menu.toLowerCase() === formatted.toLowerCase());
    if (existing) {
      setActiveMenu(existing);
      return;
    }
    const next = [...menus, formatted];
    setMenus(next);
    setActiveMenu(formatted);
    if (dataOwnerId) {
      setDoc(doc(db, 'users', dataOwnerId), { menu_cards: next }, { merge: true }).catch((err) => console.warn('Menu card sync notice:', err));
    }
  };

  // How many of an item (all portions together) are on the bill now.
  const inCartOf = (itemId: string) => cart.filter((c) => c.item.id === itemId).reduce((n, c) => n + c.qty, 0);

  const addToCart = (item: MenuItem, variant: 'full' | 'half' = 'full', variantLabel?: string): string | null => {
    // An item the owner switched off, or that has run out, cannot go on a bill. The stock shown is the live one from the
    // menu, not the copy the cart was built from.
    const live = menuItems.find((m) => m.id === item.id) ?? item;
    const blocked = sellBlockReason(live, inCartOf(item.id), 1);
    if (blocked) return blocked;
    setCart((prev) => {
      const existingIndex = prev.findIndex((i) => i.item.id === item.id && i.variant === variant);
      if (existingIndex > -1) {
        const next = [...prev];
        next[existingIndex].qty += 1;
        return next;
      }
      return [...prev, { item, qty: 1, variant, variantLabel }];
    });
    return null;
  };

  const updateCartQty = (itemId: string, variant: 'full' | 'half', delta: number): string | null => {
    if (delta > 0) {
      const line = cart.find((c) => c.item.id === itemId && c.variant === variant);
      if (line) {
        const live = menuItems.find((m) => m.id === itemId) ?? line.item;
        const blocked = sellBlockReason(live, inCartOf(itemId), delta);
        if (blocked) return blocked;
      }
    }
    setCart((prev) => {
      return prev
        .map((c) => {
          if (c.item.id === itemId && c.variant === variant) {
            const newQty = c.qty + delta;
            return newQty > 0 ? { ...c, qty: newQty } : null;
          }
          return c;
        })
        .filter(Boolean) as { item: MenuItem; qty: number; variant: 'full' | 'half'; variantLabel?: string }[];
    });
    return null;
  };

  const removeFromCart = (itemId: string, variant: 'full' | 'half') => {
    setCart((prev) => prev.filter((c) => !(c.item.id === itemId && c.variant === variant)));
  };

  const clearCart = () => {
    setCart([]);
    setCartCustomerName('');
    setCartCustomerPhone('');
    setCartDiscount(0);
  };

  // Counts invoices in one shared counter per outlet, so two tills never print the same number.
  // If the cloud cannot answer within 5 seconds (for example offline), it falls back to the
  // local count, which is the old behaviour.
  // The transaction itself is safe across devices — Firestore serializes conflicting writes on
  // the server, so two tills racing for the counter can never both get the same number from it.
  // The risk was only ever the fallback: if the transaction times out or fails (a dropped
  // connection, not a real conflict), this used to silently hand back a number computed from
  // this device's own locally cached orders — uncoordinated with any other till. Two devices
  // losing connectivity at the same moment could land on the identical "next" number, and GST
  // invoice numbers must never repeat. This now retries the transaction a few times first (most
  // failures are a transient blip, not a real outage), and only when every attempt is exhausted
  // does it fall back — flagged as unconfirmed, so the caller can make the invoice_no distinct
  // even if another offline device fell back to the same seq at the same time.
  // Single transaction with native maxAttempts: 3 (never racing overlapping transactions on timeout,
  // which caused 400 failed-precondition errors when a cold connection took >5s).
  const allocateInvoiceSeq = async (
    ownerId: string | null | undefined,
    fallback: number
  ): Promise<{ seq: number; confirmed: boolean }> => {
    if (!ownerId) return { seq: fallback, confirmed: false };
    const ref = doc(db, 'counters', `${ownerId}_invoice`);
    try {
      const next = runTransaction(
        db,
        async (tx) => {
          const snap = await tx.get(ref);
          const last = snap.exists() ? Number(snap.data().seq) || 0 : fallback - 1;
          const seq = Math.max(last, fallback - 1) + 1;
          tx.set(ref, { seq, owner_id: ownerId }, { merge: true });
          return seq;
        },
        { maxAttempts: 3 }
      );
      const timeout = new Promise<number>((_, reject) => setTimeout(() => reject(new Error('Invoice counter timed out')), 2500));
      const seq = await Promise.race([next, timeout]);
      return { seq, confirmed: true };
    } catch (err) {
      console.warn('Invoice counter notice:', err);
      return { seq: fallback, confirmed: false };
    }
  };

  // Takes up to `want` from one stock field inside a transaction and returns how much was taken.
  const takeStock = async (col: string, id: string, field: string, want: number): Promise<number> => {
    const ref = doc(db, col, id);
    try {
      return await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return 0;
        const current = Number(snap.data()[field]) || 0;
        const take = Math.min(want, current);
        if (take <= 0) return 0;
        tx.update(ref, { [field]: Number((current - take).toFixed(2)) });
        return take;
      });
    } catch (err) {
      console.warn('Stock notice:', err);
      return 0;
    }
  };

  const placeCurrentOrder = async (
    paymentMethod: PaymentMethod,
    overrides?: {
      discount?: number;
      extraCharges?: number;
      tips?: number;
      specialRequest?: string;
      paymentDetails?: string;
      isCredit?: boolean;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      customerAddress?: string;
      printCount?: number;
      payments?: { method: PaymentMethod; amount: number }[];
      couponId?: string;
      couponCode?: string;
      pointsRedeemed?: number;
      discountApprovalId?: string;
      orderId?: string;
    }
  ): Promise<Order> => {
    const discount = overrides?.discount !== undefined ? overrides.discount : cartDiscount;
    const extra_charges = overrides?.extraCharges || 0;
    const tips = overrides?.tips || 0;
    const customer_name = overrides?.customerName !== undefined ? overrides.customerName : (cartCustomerName || 'Walk-in Guest');
    const customer_phone = overrides?.customerPhone !== undefined ? overrides.customerPhone : (cartCustomerPhone || 'N/A');

    const subtotal = subtotalOf(cart.map((c) => ({
      price: c.variant === 'half' && c.item.half_price != null ? c.item.half_price : c.item.price,
      qty: c.qty,
    })));
    // The whole bill is worked out in one place (lib/bill.ts): GST on the price after discount, in whole paise, with
    // the discount held to the subtotal and no negative charges. The server checks the same sums before it saves.
    const bill = computeBill({ subtotal, discount, taxPercent: cartTaxPercent, extraCharges: extra_charges, tips });
    const { tax, cgst, sgst, total } = bill;
    const { seq: invoiceSeq, confirmed: invoiceSeqConfirmed } = await allocateInvoiceSeq(
      dataOwnerId,
      orders.reduce((m, o) => Math.max(m, o.invoice_seq || 0), 0) + 1
    );
    // The common case prints a clean sequential number. Only when the server-side counter was
    // unreachable (see allocateInvoiceSeq) does this append a short, device-specific suffix, so
    // an unconfirmed number can never collide with another till's unconfirmed number from the
    // same moment — at the cost of looking slightly different on the printed bill, which is far
    // better than two customers receiving an identical invoice number.
    const invoiceNo = invoiceSeqConfirmed
      ? `${userProfile?.invoice_prefix || 'INV'}-${String(invoiceSeq).padStart(5, '0')}`
      : `${userProfile?.invoice_prefix || 'INV'}-${String(invoiceSeq).padStart(5, '0')}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

    // Loyalty points are worked out before the bill is saved, so they are part of the saved bill (a later void needs them
    // to take the right points back). A credit sale earns nothing until it is paid: it is not a payment yet.
    const earnPhone = (customer_phone || '').replace(/\D/g, '').slice(-10);
    const pointsEarned = dataOwnerId && paymentMethod !== 'due' && /^[6-9]\d{9}$/.test(earnPhone)
      ? Math.floor((total * (userProfile?.loyalty_earn_per_100 ?? 1)) / 100)
      : 0;

    const receiptId = newReceiptId();
    const selectedTable = tables.find((t) => t.id === cartTableId);
    const uniqueSeq = Math.floor(100 + Math.random() * 900);
    const order_number = `#${Date.now().toString().slice(-4)}${uniqueSeq}`;

    const newOrder: Order = {
      id: overrides?.orderId || `ord-${Date.now()}-${uniqueSeq}`,
      owner_id: dataOwnerId ?? undefined,
      taken_by: activeStaff?.name || undefined,
      ...(activeStaff ? { billed_by: activeStaff.id, billed_by_name: activeStaff.name } : {}),
      payments: overrides?.payments,
      coupon_code: overrides?.couponCode,
      points_redeemed: overrides?.pointsRedeemed || 0,
      ...(pointsEarned > 0 ? { points_earned: pointsEarned } : {}),
      receipt_id: receiptId,
      invoice_seq: invoiceSeq,
      invoice_no: invoiceNo,
      tax_rate: cartTaxPercent,
      cgst,
      sgst,
      table_id: cartOrderType === 'dine-in' ? cartTableId : null,
      table_number: cartOrderType === 'dine-in' && selectedTable ? selectedTable.table_number : null,
      order_number,
      type: cartOrderType,
      status: 'pending',
      payment_method: paymentMethod,
      total,
      tax,
      discount: bill.discount,
      ...(overrides?.discountApprovalId ? { discount_approval_id: overrides.discountApprovalId } : {}),
      extra_charges: bill.extraCharges,
      tips: bill.tips,
      special_request: overrides?.specialRequest,
      payment_details: overrides?.paymentDetails,
      is_credit: overrides?.isCredit,
      customer_name,
      customer_phone,
      customer_email: overrides?.customerEmail,
      customer_address: overrides?.customerAddress,
      print_count: overrides?.printCount,
      created_at: new Date().toISOString(),
      items: cart.map((c, idx) => ({
        id: `oi-${Date.now()}-${idx}`,
        menu_item_id: c.item.id,
        item_name: `${c.item.name} ${c.variantLabel ? `(${c.variantLabel})` : ''}`,
        qty: c.qty,
        price: c.variant === 'half' && c.item.half_price != null ? c.item.half_price : c.item.price,
        variant: c.variant,
      }))
    };

    // The order record itself must actually reach Firestore before anything else happens — a
    // receipt gets printed and shown as "placed" right after this resolves, and every side effect
    // below (kitchen ticket, stock/loyalty, cash drawer, table occupation) only makes sense for an
    // order that really exists. A flaky connection used to leave all of that running against an
    // order that silently never saved, so this is awaited first and rolled back on failure.
    setOrders((prev) => [newOrder, ...prev]);
    if (dataOwnerId) {
      try {
        await saveBillThroughServer(newOrder);
      } catch (err) {
        console.warn("Firestore order sync notice:", err);
        setOrders((prev) => prev.filter((o) => o.id !== newOrder.id));
        if (err instanceof ServerRefused) throw err;
        throw new Error("Could not save this order. Please check your connection and try again.");
      }
    }
    if (dataOwnerId && newOrder.items.length > 0) {
      const ticketId = `kt-${newOrder.id}`;
      setDoc(doc(db, "kitchen_tickets", ticketId), {
        owner_id: dataOwnerId,
        order_id: newOrder.id,
        order_number: newOrder.order_number,
        table_number: newOrder.table_number ?? null,
        order_type: newOrder.type,
        items: newOrder.items.map((i) => ({ name: i.item_name, qty: i.qty, variant: i.variant, station: menuItems.find((m) => m.id === i.menu_item_id)?.station ?? 'kitchen' })),
        notes: newOrder.special_request || '',
        status: 'new',
        source: 'pos',
        created_at: newOrder.created_at,
      }).catch((err) => console.warn("Kitchen ticket notice:", err));
    }
    // Dishes the owner tracks lose the quantity sold (never below zero). Retail products are handled just below.
    if (dataOwnerId) {
      const soldByItem = new Map<string, number>();
      for (const i of newOrder.items) soldByItem.set(i.menu_item_id, (soldByItem.get(i.menu_item_id) || 0) + i.qty);
      for (const [itemId, qty] of soldByItem) {
        const dish = menuItems.find((m) => m.id === itemId);
        if (dish && !itemId.startsWith('prod-') && isStockTracked(dish)) await takeStock('menu_items', itemId, 'stock', qty);
      }
    }
    for (const i of newOrder.items) {
      if (i.menu_item_id.startsWith('prod-')) {
        const productId = i.menu_item_id.slice(5);
        await takeStock('products', productId, 'stock', i.qty);
        // Use up the batch that expires soonest first, so stock sells before it spoils.
        // Each batch is taken inside a transaction so two tills cannot sell the same units.
        let left = i.qty;
        const candidates = batches
          .filter((b) => b.product_id === productId && b.qty_remaining > 0)
          .sort((a, b) => (a.expiry_date || '9999').localeCompare(b.expiry_date || '9999'));
        for (const b of candidates) {
          if (left <= 0) break;
          left -= await takeStock('batches', b.id, 'qty_remaining', left);
        }
      }
    }
    // Loyalty points and the coupon's use count are saved by the server together with the bill (app/api/pos/order).

    // The public receipt behind the customer's bill link. One document, under the bill's random receipt id.
    try {
      setDoc(doc(db, "receipts", receiptId), receiptFromOrder(newOrder, receiptOutlet(userProfile), dataOwnerId ?? null)).catch((err) => console.warn("Receipt notice:", err));
    } catch (e) {
      console.warn("Firestore save notice:", e);
    }

    // Optional, OFF by default: a standard-amount estimate of ingredients used when matching dishes sell. It is a fixed guess for
    // a biryani kitchen (rice 0.2, chicken 0.25, oil 0.05, masala 0.02 per dish, matched on words in the names), not a recipe,
    // so it was wrong for every other kind of outlet. An owner who wants it turns it on in Settings > Business Preferences.
    if (userProfile?.ingredient_estimates === true && dataOwnerId) {
      const ingredientUse = (rm: RawMaterial) => {
        const rmLower = rm.name.toLowerCase();
        let used = 0;
        cart.forEach((c) => {
          const itemNameLower = c.item.name.toLowerCase();
          const qty = c.qty;
          if ((rmLower.includes('rice') || rmLower.includes('biryani')) && (itemNameLower.includes('rice') || itemNameLower.includes('biryani'))) used += 0.20 * qty;
          if (rmLower.includes('chicken') && itemNameLower.includes('chicken')) used += 0.25 * qty;
          if (rmLower.includes('oil') && (itemNameLower.includes('fried') || itemNameLower.includes('noodles') || itemNameLower.includes('chilli'))) used += 0.05 * qty;
          if ((rmLower.includes('spices') || rmLower.includes('masala')) && (itemNameLower.includes('biryani') || itemNameLower.includes('curry') || itemNameLower.includes('chilli'))) used += 0.02 * qty;
        });
        return used;
      };
      for (const rm of rawMaterials) {
        const used = ingredientUse(rm);
        if (used > 0 && dataOwnerId) {
          await takeStock('raw_materials', rm.id, 'quantity', used);
        }
      }
    }

    const cashPortion = overrides?.payments
      ? overrides.payments.filter((p) => p.method === 'cash').reduce((s, p) => s + p.amount, 0)
      : (paymentMethod === 'cash' ? total : 0);
    if (cashPortion > 0) {
      const cashEntry: CashDrawerEntry = {
        id: `cd-${Date.now()}`,
        owner_id: dataOwnerId ?? undefined,
        type: 'in',
        amount: cashPortion,
        note: `Order #${newOrder.order_number} (Cash)`,
        date: new Date().toISOString(),
        source: 'auto',
        category: 'Cash Sales',
        order_id: newOrder.id,
      };
      setCashDrawer((prev) => [cashEntry, ...prev]);
      try {
        setDoc(doc(db, "cash_drawer", cashEntry.id), cashEntry).catch((err) => {
          console.warn("Firestore cash entry notice:", err);
        });
      } catch (e) {
        console.warn("Firestore cash entry notice:", e);
      }
    }

    if (paymentMethod === 'due') {
      // The customer is the one on THIS bill (the cart overlay passes its own name and phone), not whatever happens to be
      // in the sidebar fields. They are matched by mobile number first, so two people with the same name stay separate.
      const phoneDigits = (customer_phone || '').replace(/\D/g, '').slice(-10);
      const hasName = !!customer_name && customer_name !== 'Walk-in Guest';
      const targetCustomerName = hasName ? customer_name : (phoneDigits ? 'Customer (' + phoneDigits + ')' : '');
      if ((targetCustomerName || phoneDigits) && dataOwnerId) {
        const existing = customers.find((c) =>
          phoneDigits ? (c.phone || '').replace(/\D/g, '').slice(-10) === phoneDigits : c.name.toLowerCase() === targetCustomerName.toLowerCase()
        );
        if (existing) {
          updateDoc(doc(db, 'customers', existing.id), { total_due: increment(total) }).catch((err) => console.warn('Khata notice:', err));
        } else {
          setDoc(doc(db, 'customers', `cust-${Date.now()}-${Math.floor(Math.random() * 1e6)}`), {
            owner_id: dataOwnerId,
            name: targetCustomerName,
            phone: phoneDigits || 'N/A',
            total_due: total,
          }).catch((err) => console.warn('Khata notice:', err));
        }
      }
    }

    // A dine-in order occupies its table in the shared table record. The floor plan reads this record,
    // so the table shows as occupied on every device until it is released.
    if (cartOrderType === 'dine-in' && selectedTable && dataOwnerId) {
      const sessionRef = doc(db, 'table_sessions', `${dataOwnerId}_${selectedTable.table_number}`);
      runTransaction(db, async (tx) => {
        const snap = await tx.get(sessionRef);
        const cur: any = snap.exists() ? snap.data() : {};
        tx.set(sessionRef, {
          id: sessionRef.id,
          restaurant_id: dataOwnerId,
          table_number: selectedTable.table_number,
          status: cur.status === 'payment_pending' ? 'payment_pending' : 'active',
          session_token: cur.session_token || '',
          pos_total: (Number(cur.pos_total) || 0) + newOrder.total,
          pos_order_numbers: [...(cur.pos_order_numbers || []), newOrder.order_number],
          last_activity: new Date().toISOString(),
        }, { merge: true });
      }).catch((err) => {
        if (err?.code !== 'permission-denied') return console.warn('Table record notice:', err);
        // A table that has never been used has no record yet, and the rules refuse to read a missing one.
        // Creating it is allowed, so its first order writes the record directly.
        return setDoc(sessionRef, {
          id: sessionRef.id,
          restaurant_id: dataOwnerId,
          table_number: selectedTable.table_number,
          status: 'active',
          session_token: '',
          pos_total: newOrder.total,
          pos_order_numbers: [newOrder.order_number],
          last_activity: new Date().toISOString(),
        }, { merge: true }).catch((e) => console.warn('Table record notice:', e));
      });
    }

    return newOrder;
  };

  // Saves the status to the order and to its kitchen ticket, so every device sees the same status.
  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status } : o));
    const stamp = new Date().toISOString();
    updateDoc(doc(db, 'orders', orderId), { status }).catch((err) => console.warn('Order status notice:', err));
    const ticketStatus = status === 'pending' ? 'new' : status === 'cooking' ? 'cooking' : status === 'served' || status === 'completed' ? 'ready' : null;
    if (ticketStatus) {
      const ticketChange: Record<string, unknown> = { status: ticketStatus };
      if (ticketStatus === 'cooking') ticketChange.started_at = stamp;
      if (ticketStatus === 'ready') ticketChange.ready_at = stamp;
      updateDoc(doc(db, 'kitchen_tickets', `kt-${orderId}`), ticketChange).catch(() => {});
    }
  };

  // Scoped to this outlet's own docs only — an unfiltered collection-wide query/delete
  // would both be rejected by Firestore rules (owner_id-scoped) and, if it somehow weren't,
  // would wipe every other tenant's data sharing this collection.
  const clearFirestoreCollection = async (collName: string) => {
    if (!dataOwnerId) return;
    try {
      const snap = await getDocs(query(collection(db, collName), where('owner_id', '==', dataOwnerId)));
      const promises: Promise<void>[] = [];
      snap.forEach((docSnap) => {
        promises.push(deleteDoc(doc(db, collName, docSnap.id)));
      });
      await Promise.all(promises);
    } catch (err) {
      console.warn(`Firestore clear collection notice (${collName}):`, err);
    }
  };

  const deleteOrder = (orderId: string) => {
    const voided = orders.find((o) => o.id === orderId);
    if (voided && dataOwnerId) {
      addDoc(collection(db, "voids"), {
        owner_id: dataOwnerId ?? undefined,
        order_id: orderId,
        order_number: voided.order_number,
        total: voided.total,
        payment_method: voided.payment_method,
        created_at: voided.created_at,
        voided_at: new Date().toISOString(),
      }).catch((err) => console.warn("Void log notice:", err));
    }
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, is_deleted: true } : o));
    try {
      deleteDoc(doc(db, "orders", orderId)).catch((err) => console.warn(err));
    } catch (e) {
      console.warn(e);
    }
  };

  const resetDashboardData = async () => {
    setOrders([]);
    setCashDrawer([]);
    setExpenses([]);
    try {
      localStorage.removeItem('hfc_orders');
      localStorage.removeItem('hfc_cash_drawer');
      localStorage.removeItem('hfc_expenses');
    } catch (e) {
      console.error(e);
    }
    await Promise.all([
      clearFirestoreCollection('orders'),
      clearFirestoreCollection('cash_drawer'),
      clearFirestoreCollection('expenses')
    ]);
  };

  const resetCashDrawerData = async () => {
    setCashDrawer([]);
    setExpenses([]);
    setShiftLogs([]);
    setOpeningBalances({});
    try {
      localStorage.removeItem('hfc_cash_drawer');
      localStorage.removeItem('hfc_expenses');
      localStorage.removeItem('hfc_shift_logs');
      localStorage.removeItem('hfc_opening_balances');
    } catch (e) {
      console.error(e);
    }
    await Promise.all([
      clearFirestoreCollection('cash_drawer'),
      clearFirestoreCollection('expenses')
    ]);
  };

  const resetMenuData = async () => {
    markMenuOwned();
    setCategories([]);
    setMenuItems([]);
    setMenus(['Main Menu', 'Combos Menu', 'Beverages Menu']);
    setActiveMenu('Main Menu');
    try {
      localStorage.removeItem('hfc_categories');
      localStorage.removeItem('hfc_menu_items');
      localStorage.removeItem('hfc_menus');
      localStorage.removeItem('hfc_active_menu');
    } catch (e) {
      console.error(e);
    }
    // Clearing the cloud menu leaves the outlet with an empty menu, which the sync effect shows.
    await Promise.all([
      clearFirestoreCollection('menu_items'),
      clearFirestoreCollection('menu_categories'),
    ]);
  };

  const resetStockData = async () => {
    setStockLogs([]);
    await clearFirestoreCollection('stock_logs');
    try {
      localStorage.removeItem('hfc_stock_logs');
    } catch (e) {
      console.error(e);
    }
  };

  const resetCustomerData = async () => {
    setCustomers([]);
    try {
      localStorage.removeItem('hfc_customers');
    } catch (e) {
      console.error(e);
    }
    await clearFirestoreCollection('customers');
  };

  const masterResetSystem = async () => {
    setOrders([]);
    setCashDrawer([]);
    setExpenses([]);
    setCustomers([]);
    setStockLogs([]);
    setShiftLogs([]);
    setOpeningBalances({});
    setMenuItems((prev) => prev.map(m => ({ ...m, stock: 0 })));
    setRawMaterials((prev) => prev.map(r => ({ ...r, quantity: 0 })));
    try {
      localStorage.clear();
    } catch (e) {
      console.error(e);
    }
    await Promise.all([
      clearFirestoreCollection('orders'),
      clearFirestoreCollection('cash_drawer'),
      clearFirestoreCollection('customers'),
      clearFirestoreCollection('expenses')
    ]);
    // Menu items live in Firestore now too — zero stock there as well, or the next
    // snapshot from the sync effect reinstates the old stock numbers.
    if (dataOwnerId) {
      await Promise.all(
        menuItems.map((m) => updateDoc(doc(db, 'menu_items', m.id), { stock: 0 }).catch(() => {}))
      );
    }
  };

  // A stock change is saved to the database as well as shown, so the Stock Report is still there after a reload and on every device.
  const addStockLog = async (log: Omit<StockLog, 'id' | 'date'>): Promise<boolean> => {
    const entry: StockLog = { ...log, id: `sl-${Date.now()}-${Math.floor(Math.random() * 1e6)}`, date: new Date().toISOString(), owner_id: dataOwnerId ?? undefined };
    setStockLogs((prev) => [entry, ...prev]);
    if (!dataOwnerId) return true;
    try {
      await setDoc(doc(db, 'stock_logs', entry.id), { ...entry, owner_id: dataOwnerId });
      return true;
    } catch (err) {
      console.warn('Stock log notice:', err);
      setStockLogs((prev) => prev.filter((s) => s.id !== entry.id));
      return false;
    }
  };

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'stock_logs'), where('owner_id', '==', dataOwnerId)),
      (snapshot) => {
        const list: StockLog[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as StockLog));
        list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        setStockLogs(list.slice(0, 500));
      },
      (err) => console.warn('Stock log sync notice:', err),
    );
    return () => unsub();
  }, [dataOwnerId]);

  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyMember[]>([]);

  useEffect(() => {
    if (!dataOwnerId) return;
    const listen = (name: string, set: (list: any[]) => void, sort?: (a: any, b: any) => number) =>
      onSnapshot(
        query(collection(db, name), where("owner_id", "==", dataOwnerId)),
        (snap) => {
          const list: any[] = [];
          snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
          if (sort) list.sort(sort);
          set(list);
        },
        (err) => console.warn(name + " sync notice:", err)
      );
    // Each day's opening cash float used to live only in React state (setOpeningBalances), never
    // written to Firestore at all — set it, then refresh or navigate away before closing the
    // shift, and it silently reset to 0, corrupting that day's cash-drawer short/over math. This
    // listener keeps it in sync with a real per-date doc the same way everything else here is.
    const unsubOpeningBalances = onSnapshot(
      query(collection(db, 'opening_balances'), where('owner_id', '==', dataOwnerId)),
      (snap) => {
        const map: Record<string, number> = {};
        snap.forEach((d) => {
          const data = d.data() as any;
          if (data.date) map[data.date] = Number(data.amount) || 0;
        });
        setOpeningBalances(map);
      },
      (err) => console.warn('opening_balances sync notice:', err)
    );
    const unsubs = [
      listen("raw_materials", setRawMaterials, (a, b) => String(a.name).localeCompare(String(b.name))),
      listen("expenses", setExpenses, (a, b) => String(b.date).localeCompare(String(a.date))),
      listen("employees", setEmployees, (a, b) => String(a.name).localeCompare(String(b.name))),
      listen("customers", setCustomers, (a, b) => String(a.name).localeCompare(String(b.name))),
      listen("cash_drawer", setCashDrawer, (a, b) => String(b.date).localeCompare(String(a.date))),
    ];
    return () => { unsubs.forEach((u) => u()); unsubOpeningBalances(); };
  }, [dataOwnerId]);

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, "loyalty"), where("owner_id", "==", dataOwnerId)),
      (snapshot) => {
        const list: LoyaltyMember[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as LoyaltyMember));
        setLoyalty(list);
      },
      (err) => console.warn("Loyalty sync notice:", err)
    );
    return () => unsub();
  }, [dataOwnerId]);

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, "batches"), where("owner_id", "==", dataOwnerId)),
      (snapshot) => {
        const list: Batch[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as Batch));
        setBatches(list);
      },
      (err) => console.warn("Batch sync notice:", err)
    );
    return () => unsub();
  }, [dataOwnerId]);

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, "products"), where("owner_id", "==", dataOwnerId)),
      (snapshot) => {
        const list: Product[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as Product));
        setProducts(list.sort((a, b) => a.name.localeCompare(b.name)));
      },
      (err) => console.warn("Product sync notice:", err)
    );
    return () => unsub();
  }, [dataOwnerId]);

  const addProductByBarcode = (raw: string): { ok: boolean; message: string } => {
    const code = raw.trim();
    if (!code) return { ok: false, message: 'Scan or type a barcode.' };
    const p = products.find((x) => x.barcode === code && x.active);
    if (!p) return { ok: false, message: `No product with barcode ${code}.` };
    const inCart = cart.filter((c) => c.item.id === `prod-${p.id}`).reduce((s, c) => s + c.qty, 0);
    if (p.stock - inCart <= 0) return { ok: false, message: `${p.name} is out of stock.` };
    const asItem: MenuItem = {
      id: `prod-${p.id}`,
      category_id: 'retail',
      menu_card: 'Retail',
      name: p.name,
      price: p.price,
      half_price: null,
      is_available: true,
      stock: p.stock,
    };
    const why = addToCart(asItem, 'full', p.category || undefined);
    if (why) return { ok: false, message: why };
    return { ok: true, message: `Added ${p.name}`};
  };

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, "coupons"), where("owner_id", "==", dataOwnerId)),
      (snapshot) => {
        const list: Coupon[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as Coupon));
        setCoupons(list.sort((a, b) => a.code.localeCompare(b.code)));
      },
      (err) => console.warn("Coupon sync notice:", err)
    );
    return () => unsub();
  }, [dataOwnerId]);
  const [activeStaffOnDevice, setActiveStaffState] = useState<StaffMember | null>(null);
  const activeStaff: StaffMember | null = staffClaim
    ? ({ id: staffClaim.id, owner_id: dataOwnerId || '', name: staffClaim.name, role: staffClaim.role, active: true, created_at: '' } as StaffMember)
    : activeStaffOnDevice;

  useEffect(() => {
    if (!userProfile?.uid) return;
    const unsub = onSnapshot(
      query(collection(db, "staff"), where("owner_id", "==", userProfile.uid)),
      (snapshot) => {
        const list: StaffMember[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as StaffMember));
        setStaffList(list.filter((m) => m.active).sort((a, b) => a.name.localeCompare(b.name)));
      },
      (err) => console.warn("Staff sync notice:", err)
    );
    return () => unsub();
  }, [userProfile?.uid]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("hfc_active_staff");
      if (raw) setActiveStaffState(JSON.parse(raw));
    } catch {}
  }, []);

  // The PIN is checked by the server (with a lockout); no PIN hash is ever sent to the browser.
  const signInStaff = async (staffId: string, pin: string): Promise<boolean> => {
    const member = staffList.find((m) => m.id === staffId);
    if (!member || !userProfile?.uid) return false;
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/staff/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ staff_id: staffId, pin }),
      });
      if (!res.ok) return false;
    } catch {
      return false;
    }
    setActiveStaffState(member);
    try { sessionStorage.setItem("hfc_active_staff", JSON.stringify(member)); } catch {}
    return true;
  };

  const signOutStaff = () => {
    setActiveStaffState(null);
    try { sessionStorage.removeItem("hfc_active_staff"); } catch {}
  };

  // Saves the close of the cash drawer. Resolves to false, and removes it from the screen, if the save is refused
  // (for example a cash difference without a manager's approval).
  const closeShift = async (shift: Omit<ShiftLog, 'closed_at' | 'id'> & { id?: string }): Promise<boolean> => {
    const newShiftLog: ShiftLog = {
      ...shift,
      id: shift.id || `shift-${Date.now()}`,
      owner_id: dataOwnerId ?? undefined,
      closed_at: new Date().toISOString(),
    };
    setShiftLogs((prev) => [newShiftLog, ...prev]);
    if (!dataOwnerId) return true;
    try {
      await setDoc(doc(db, "shifts", newShiftLog.id), newShiftLog);
      return true;
    } catch (err) {
      console.warn("Shift sync notice:", err);
      setShiftLogs((prev) => prev.filter((s) => s.id !== newShiftLog.id));
      return false;
    }
  };

  const setOpeningBalanceForDate = async (dateKey: string, amount: number): Promise<boolean> => {
    setOpeningBalances((prev) => ({ ...prev, [dateKey]: amount }));
    if (!dataOwnerId) return true;
    try {
      await setDoc(doc(db, 'opening_balances', `${dataOwnerId}_${dateKey}`), {
        owner_id: dataOwnerId,
        date: dateKey,
        amount,
        updated_at: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.warn('Opening balance notice:', err);
      // The realtime listener above will correct this back to whatever Firestore actually has
      // moments later; no manual rollback needed here, same as the other collections.
      return false;
    }
  };

  // Every function below applies the change to the screen first, for a fast UI, then tries to
  // save it. If the save fails, the change is undone on screen and the caller is told, instead
  // of leaving the owner looking at a menu that only exists on this one device.
  const addMenuItem = async (item: Omit<MenuItem, 'id'>): Promise<boolean> => {
    const newItem = { ...item, id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, menu_card: item.menu_card || activeMenu };
    setMenuItems((prev) => [...prev, newItem]);
    if (!dataOwnerId) return true;
    try {
      markMenuOwned();
      await setDoc(doc(db, 'menu_items', newItem.id), { ...newItem, owner_id: dataOwnerId });
      void logMenuChange('menu_item_added', newItem.name, null, { price: newItem.price });
      return true;
    } catch (err) {
      console.warn('Menu item sync notice:', err);
      setMenuItems((prev) => prev.filter((i) => i.id !== newItem.id));
      return false;
    }
  };

  const updateMenuItem = async (id: string, updates: Partial<MenuItem>): Promise<boolean> => {
    const prevItem = menuItems.find((item) => item.id === id);
    let previous: MenuItem | undefined;
    setMenuItems((prev) => prev.map((item) => {
      if (item.id !== id) return item;
      previous = item;
      return { ...item, ...updates };
    }));
    if (!dataOwnerId) return true;
    try {
      await updateDoc(doc(db, 'menu_items', id), updates as any);
      const priceChanged = prevItem && ((updates.price !== undefined && updates.price !== prevItem.price) || (updates.half_price !== undefined && updates.half_price !== prevItem.half_price));
      if (prevItem && priceChanged) {
        void logMenuChange('price_changed', prevItem.name, { price: prevItem.price, half_price: prevItem.half_price ?? null }, { price: updates.price ?? prevItem.price, half_price: updates.half_price ?? prevItem.half_price ?? null });
      }
      return true;
    } catch (err) {
      console.warn('Menu item update sync notice:', err);
      if (previous) {
        const restored = previous;
        setMenuItems((prev) => prev.map((item) => item.id === id ? restored : item));
      }
      return false;
    }
  };

  const deleteMenuItem = async (id: string): Promise<boolean> => {
    const gone = menuItems.find((item) => item.id === id);
    setMenuItems((prev) => prev.filter((item) => item.id !== id));
    if (!dataOwnerId) return true;
    try {
      markMenuOwned();
      await deleteDoc(doc(db, 'menu_items', id));
      if (gone) void logMenuChange('menu_item_deleted', gone.name, { price: gone.price }, null);
      return true;
    } catch (err) {
      console.warn('Menu item delete sync notice:', err);
      if (gone) setMenuItems((prev) => [...prev, gone]);
      return false;
    }
  };

  const addCategory = async (name: string): Promise<boolean> => {
    const formattedName = name.toUpperCase();
    const newCat = { id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: formattedName, sort_order: categories.length + 1, menu_card: activeMenu };
    setCategories((prev) => [...prev, newCat]);
    if (!dataOwnerId) return true;
    try {
      await setDoc(doc(db, 'menu_categories', newCat.id), { ...newCat, owner_id: dataOwnerId });
      return true;
    } catch (err) {
      console.warn('Category sync notice:', err);
      setCategories((prev) => prev.filter((c) => c.id !== newCat.id));
      return false;
    }
  };

  const deleteCategory = async (id: string): Promise<boolean> => {
    const targetMenuCard = activeMenu || DEFAULT_MENU_CARD;
    const removedCategory = categories.find((c) => c.id === id);
    const removedItems = menuItems.filter(
      (item) => item.category_id === id && belongsToMenuCard(item.menu_card, targetMenuCard)
    );
    const categoryUsedByOtherMenu = menuItems.some(
      (item) => item.category_id === id && !belongsToMenuCard(item.menu_card, targetMenuCard)
    );
    setCategories((prev) => categoryUsedByOtherMenu ? prev : prev.filter((c) => c.id !== id));
    setMenuItems((prev) => prev.filter(
      (item) => item.category_id !== id || !belongsToMenuCard(item.menu_card, targetMenuCard)
    ));
    if (!dataOwnerId) return true;
    try {
      if (!categoryUsedByOtherMenu) await deleteDoc(doc(db, 'menu_categories', id));
      await Promise.all(removedItems.map((item) => deleteDoc(doc(db, 'menu_items', item.id))));
      return true;
    } catch (err) {
      console.warn('Category delete sync notice:', err);
      if (removedCategory && !categoryUsedByOtherMenu) {
        const restoredCategory = removedCategory;
        setCategories((prev) => [...prev, restoredCategory]);
      }
      setMenuItems((prev) => [...prev, ...removedItems]);
      return false;
    }
  };

  const bulkSaveExtractedItems = async (
    extractedCategories: { name: string; items: { name: string; price: number; half_price?: number | null; full_price?: number | null }[] }[],
    mode: 'append' | 'replace' = 'append',
    selectedMenuCard: string = activeMenu
  ): Promise<boolean> => {
    const targetMenuCard = selectedMenuCard.trim() || DEFAULT_MENU_CARD;
    // Kept so the screen can be put back exactly as it was if the save fails.
    const previousCategories = categories;
    const previousMenuItems = menuItems;
    markMenuOwned();

    const retainedMenuData = mode === 'replace'
      ? removeMenuCardData(categories, menuItems, targetMenuCard)
      : { categories: [...categories], menuItems: [...menuItems] };
    const updatedCategories = retainedMenuData.categories;
    const migratedItems = new Map<string, MenuItem>();
    const newItemsList: MenuItem[] = [];

    extractedCategories.forEach((cat, catIdx) => {
      const upperCatName = cat.name.toUpperCase();
      let existingCat = updatedCategories.find((c) =>
        c.name.toUpperCase() === upperCatName &&
        belongsToMenuCard(c.menu_card, targetMenuCard) &&
        !menuItems.some((item) => item.category_id === c.id && !belongsToMenuCard(item.menu_card, targetMenuCard))
      );

      if (!existingCat) {
        existingCat = {
          id: `cat-${Date.now()}-${catIdx}-${Math.random().toString(36).substring(2, 6)}`,
          name: upperCatName,
          sort_order: updatedCategories.length + 1,
          menu_card: targetMenuCard,
        };
        updatedCategories.push(existingCat);
      }

      if (mode === 'append') {
        const legacyCategoryIds = new Set(categories
          .filter((category) => category.id !== existingCat!.id && category.name.toUpperCase() === upperCatName)
          .filter((category) =>
            !belongsToMenuCard(category.menu_card, targetMenuCard) ||
            menuItems.some((item) => item.category_id === category.id && !belongsToMenuCard(item.menu_card, targetMenuCard))
          )
          .map((category) => category.id));
        menuItems.forEach((item) => {
          if (belongsToMenuCard(item.menu_card, targetMenuCard) && legacyCategoryIds.has(item.category_id)) {
            migratedItems.set(item.id, { ...item, category_id: existingCat!.id });
          }
        });
      }

      cat.items.forEach((item, itemIdx) => {
        const fullPrice = item.full_price || item.price;
        const halfPrice = item.half_price && item.half_price !== fullPrice ? item.half_price : null;

        newItemsList.push({
          id: `m-${Date.now()}-${catIdx}-${itemIdx}-${Math.random().toString(36).substring(2, 6)}`,
          category_id: existingCat!.id,
          menu_card: targetMenuCard,
          name: item.name,
          price: fullPrice,
          half_price: halfPrice,
          image_url: '',
          is_available: true,
          stock: 50,
        });
      });
    });

    setCategories(updatedCategories);
    const retainedItems = mode === 'replace'
      ? retainedMenuData.menuItems
      : menuItems.map((item) => migratedItems.get(item.id) || item);
    setMenuItems([...retainedItems, ...newItemsList]);

    if (!dataOwnerId) return true;
    const uid = dataOwnerId;
    try {
      // Every write below goes through writeBatch, not one setDoc per dish. A bulk upload
      // used to write one document at a time, and the live menu listener re-rendered the
      // whole list after each one landed — so the screen flickered between partial states,
      // and on a slow connection or a big menu the page could settle on an incomplete list.
      // A batch commits atomically: the listener only ever sees "before" or "fully after".
      const ops: { ref: ReturnType<typeof doc>; data?: any; delete?: boolean }[] = [];

      if (mode === 'replace') {
        const oldItems = await getDocs(query(collection(db, 'menu_items'), where('owner_id', '==', uid)));
        const otherMenuCategoryIds = new Set(oldItems.docs
          .filter((d) => !belongsToMenuCard(d.data().menu_card, targetMenuCard))
          .map((d) => String(d.data().category_id || '')));
        oldItems.docs
          .filter((d) => belongsToMenuCard(d.data().menu_card, targetMenuCard))
          .forEach((d) => ops.push({ ref: d.ref, delete: true }));
        const oldCats = await getDocs(query(collection(db, 'menu_categories'), where('owner_id', '==', uid)));
        oldCats.docs
          .filter((d) => belongsToMenuCard(d.data().menu_card, targetMenuCard) && !otherMenuCategoryIds.has(d.id))
          .forEach((d) => ops.push({ ref: d.ref, delete: true }));
      }
      const newCatsOnly = updatedCategories.filter((c) => !categories.some((existing) => existing.id === c.id));
      newCatsOnly.forEach((c) => ops.push({ ref: doc(db, 'menu_categories', c.id), data: { ...c, owner_id: uid } }));
      migratedItems.forEach((item) => ops.push({ ref: doc(db, 'menu_items', item.id), data: { ...item, owner_id: uid } }));
      newItemsList.forEach((item) => ops.push({ ref: doc(db, 'menu_items', item.id), data: { ...item, owner_id: uid } }));

      // Stay well under Firestore's 500-operation-per-batch limit.
      const CHUNK = 450;
      for (let i = 0; i < ops.length; i += CHUNK) {
        const batch = writeBatch(db);
        for (const op of ops.slice(i, i + CHUNK)) {
          if (op.delete) batch.delete(op.ref);
          else batch.set(op.ref, op.data);
        }
        await batch.commit();
      }
      return true;
    } catch (err) {
      // The cloud refused the change (for example, a rules permission error), so the batch did
      // not apply. Put the screen back to what is actually saved, rather than showing a menu
      // that only exists in this tab.
      console.warn('Bulk menu sync notice:', err);
      setCategories(previousCategories);
      setMenuItems(previousMenuItems);
      return false;
    }
  };

  const toggleTableOccupancy = (tableId: string) => {
    setTables((prev) => prev.map((t) => t.id === tableId ? { ...t, is_occupied: !t.is_occupied } : t));
  };

  // This used to fire-and-forget with only a console.warn on failure — the cash_drawer/expenses/
  // customers/employees collections are all realtime-subscribed (see `listen(...)` calls below),
  // so a successful write already updates local state on its own; these just needed to actually
  // report failure back to the caller instead of letting every caller show a success toast
  // unconditionally regardless of whether the entry was ever really saved.
  const addCashEntry = async (entry: Omit<CashDrawerEntry, 'id' | 'date'> & { date?: string }): Promise<boolean> => {
    if (!dataOwnerId) return false;
    const id = 'cd-' + Date.now();
    try {
      await setDoc(doc(db, 'cash_drawer', id), { ...entry, id, owner_id: dataOwnerId, date: entry.date || new Date().toISOString() });
      return true;
    } catch (err) {
      console.warn('Cash entry notice:', err);
      return false;
    }
  };

  const addRawMaterial = async (material: Omit<RawMaterial, 'id'>): Promise<boolean> => {
    if (!dataOwnerId) return false;
    const id = `rm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const qty = Math.max(0, Number(material.quantity) || 0);
    const min = Math.max(0, Number(material.min_threshold) || 0);
    try {
      await setDoc(doc(db, 'raw_materials', id), { ...material, quantity: qty, min_threshold: min, id, owner_id: dataOwnerId });
      return true;
    } catch (err) {
      console.warn('Raw material notice:', err);
      return false;
    }
  };

  const updateRawMaterialQty = async (id: string, qty: number): Promise<boolean> => {
    if (!dataOwnerId) return false;
    const valid = Math.max(0, Number.isFinite(qty) ? qty : 0);
    try {
      await updateDoc(doc(db, 'raw_materials', id), { quantity: valid });
      return true;
    } catch (err) {
      console.warn('Raw material notice:', err);
      return false;
    }
  };

  const deleteRawMaterial = async (id: string): Promise<boolean> => {
    if (!dataOwnerId) return false;
    try {
      await deleteDoc(doc(db, 'raw_materials', id));
      return true;
    } catch (err) {
      console.warn('Raw material delete notice:', err);
      return false;
    }
  };

  const addExpense = async (expense: Omit<Expense, 'id' | 'date'>): Promise<boolean> => {
    if (!dataOwnerId) return false;
    const id = 'exp-' + Date.now();
    try {
      await setDoc(doc(db, 'expenses', id), { ...expense, id, owner_id: dataOwnerId, date: new Date().toISOString() });
      return true;
    } catch (err) {
      console.warn('Expense notice:', err);
      return false;
    }
  };

  const addCustomer = async (customer: Omit<Customer, 'id'>): Promise<boolean> => {
    if (!dataOwnerId) return false;
    const id = 'cust-' + Date.now();
    try {
      await setDoc(doc(db, 'customers', id), { ...customer, id, owner_id: dataOwnerId });
      return true;
    } catch (err) {
      console.warn('Customer notice:', err);
      return false;
    }
  };

  // Money received from a customer who owes. The server lowers the balance, writes a payment record and (for cash) puts the money in the
  // drawer in one transaction, so two tills settling at once cannot lose an update. Resolves to an error message, or null on success.
  const settleCustomerDue = async (customerId: string, amount: number, method: 'cash' | 'upi' | 'card' = 'cash'): Promise<string | null> => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/dues/settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ customer_id: customerId, amount, method }),
      });
      if (res.ok) return null;
      const data = await res.json().catch(() => ({}));
      return data.error || 'Could not record this payment. Try again.';
    } catch (err) {
      console.warn('Settle notice:', err);
      return 'Could not reach the server. Check your connection and try again.';
    }
  };

  const addEmployee = async (employee: Omit<Employee, 'id'>): Promise<boolean> => {
    if (!dataOwnerId) return false;
    const id = 'emp-' + Date.now();
    try {
      await setDoc(doc(db, 'employees', id), { ...employee, id, owner_id: dataOwnerId });
      return true;
    } catch (err) {
      console.warn('Employee notice:', err);
      return false;
    }
  };

  const markNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <AppStateContext.Provider
      value={{
        currentUser,
        userProfile,
        isAuthLoading,
        logoutUser,
        menus,
        activeMenu,
        categories,
        menuItems,
        tables,
        orders,
        rawMaterials,
        cashDrawer,
        expenses,
        customers,
        employees,
        notifications,
        stockLogs,
        shiftLogs,
        openingBalances,
        cart,
        cartOrderType,
        cartTableId,
        cartCustomerName,
        cartCustomerPhone,
        cartDiscount,
        cartTaxPercent,
        printerWidth,
        setPrinterWidth,
        printCopies,
        setPrintCopies,
        receiptFont,
        setReceiptFont,
        receiptFontSize,
        setReceiptFontSize,
        masterResetSystem,
        loadSampleDemoData,
        setActiveMenu,

        addMenuCard,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        setCartOrderType,
        setCartTableId,
        setCartCustomerName,
        setCartCustomerPhone,
        setCartDiscount,
        placeCurrentOrder,
        updateOrderStatus,
        deleteOrder,
        resetDashboardData,
        resetCashDrawerData,
        resetMenuData,
        resetStockData,
        resetCustomerData,
        addStockLog,
        closeShift,
        staffList,
        coupons,
        products,
        batches,
        loyalty,
        addProductByBarcode,
        activeStaff,
        dataOwnerId,
        signInStaff,
        signOutStaff,
        setOpeningBalanceForDate,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addCategory,
        deleteCategory,
        bulkSaveExtractedItems,
        toggleTableOccupancy,
        addRawMaterial,
        updateRawMaterialQty,
        deleteRawMaterial,
        addCashEntry,
        addExpense,
        addCustomer,
        settleCustomerDue,
        addEmployee,
        markNotificationsAsRead,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
};
