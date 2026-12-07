"use client";

import { accessFor, fmt as fmtDate, paymentStatusFor, PAYMENT_LABEL } from '@/lib/billingAccess';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { profileCompletion } from '@/lib/outletProfile';
import { BrandMark } from '@/components/site/Site';
import { 
  ShieldAlert,    
  Building, 
  TrendingUp, 
  ShoppingBag, 
  Search,  
  RefreshCw, 
  Download, 
  Eye, 
  CheckCircle2, 
  AlertCircle, 
  Mail,     
  Key, 
  LogOut, 
  Send, 
  Radio,
  FileSpreadsheet,
  X,
  Megaphone,
  Menu,
  Printer,
  Trash2,
  FileJson,
  Award,
  Clock,
} from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { db, collection, onSnapshot, getDocs, doc, getDoc, setDoc, updateDoc, query, orderBy, limit, where, writeBatch, getAggregateFromServer, getCountFromServer, count, sum, auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged, User } from '@/lib/firebase';
import { logAdminAction } from '@/lib/platform';
import { ActivityCalendar } from '@/components/admin/ActivityCalendar';
import { csvLine } from '@/lib/salesReport';
import { firebaseIdentityKind } from '@/lib/firebaseIdentity';

// Subscription values for one outlet at one moment. Used by the memo below.
function computeSub(acc: OutletAccount, now: Date) {
  const view = accessFor(acc, now);
  const plan = view.state === 'active' || view.state === 'grace' ? 'paid' : 'free_trial';
  const status = view.state === 'locked' ? 'expired' : view.state === 'trial' ? 'trial' : 'active';
  return { plan, status, daysLeft: view.daysLeft ?? 0, expiresAt: view.periodEnd || view.trialEnd, view, payment: paymentStatusFor(acc) };
}

// The price of the plan an outlet is on, as shown to the admin. Manual plans have no price.
function planPrice(plan?: string | null, source?: string | null, status?: string | null): string {
  if (plan === 'monthly') return '₹499 / month';
  if (plan === 'yearly') return '₹4,999 / year';
  if (source === 'admin' || status === 'active') return 'Set by admin, no price';
  return '—';
}

// Any value from the outlet document, shown as text.
function formatRaw(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

// When an owner last opened the app, in Indian time. "Never" until the first signed-in session is recorded.
function formatSignIn(iso?: string) {
  if (!iso) return 'Never';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'Never' : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
}

interface OutletAccount {
  uid: string;
  restaurant_name: string;
  owner_name: string;
  email: string;
  phone?: string;
  role?: string;
  created_at?: string;
  last_active_at?: string;
  plan?: 'free_trial' | 'growth_pro' | 'enterprise_unlimited';
  subscription_status?: 'active' | 'expired' | 'trial';
  subscription_expires_at?: string;
  menu_limit?: number;
  is_online?: boolean;
  is_frozen?: boolean;
  account_status?: string;
  orders_count?: number;
  total_revenue?: number;
  menu_items_count?: number;
  due_customers_count?: number;
  last_login_at?: string;
  session_count?: number;
  trial_ends_at?: string;
  trial_started_at?: string;
  subscription_current_start?: string;
  subscription_current_end?: string;
  subscription_start_at?: string;
  razorpay_plan?: string;
  razorpay_subscription_id?: string;
  trial_extended_days?: number;
  subscription_source?: string;
  last_paid_at?: string;
  raw?: Record<string, any>;
  paid_total_paise?: number;
  razorpay_status?: string;
  razorpay_short_url?: string;
  profile_complete?: boolean;
  profile_percent?: number;
  auth_provider?: string;
  is_google_verified?: boolean;
  image?: string;
}

export default function Admin2006Page() {
  // Real auth gate: a signed-in Firebase user whose own Firestore doc has is_super_admin
  // == true. There is no client-side passcode anymore — Firestore rules reject a
  // non-admin's attempt to list the `users` collection regardless of what this UI does,
  // so this check is a UX convenience on top of a server-enforced rule, not the boundary.
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [signInError, setSignInError] = useState('');
  const isUnlocked = isSuperAdmin;

  // Active Admin Sidebar Tab State
  const [activeTab, setActiveTab] = useState<'outlets' | 'analytics' | 'broadcast' | 'terminals' | 'export' | 'audit' | 'subscriptions' | 'payments' | 'security'>('outlets');
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [mobileAdminSidebarOpen, setMobileAdminSidebarOpen] = useState(false);

  // Accounts & Metrics State
  const [accounts, setAccounts] = useState<OutletAccount[]>([]);
  const [nowTick, setNowTick] = useState(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'google' | 'online' | 'paid' | 'expired' | 'trial' | 'frozen'>('all');

  // Network Financial & Subscription Metrics
  const [networkSalesTotal, setNetworkSalesTotal] = useState<number>(0);
  const [networkOrdersTotal, setNetworkOrdersTotal] = useState<number>(0);
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [paidCount, setPaidCount] = useState<number>(0);
  const [expiredCount, setExpiredCount] = useState<number>(0);
  const [trialCount, setTrialCount] = useState<number>(0);
  const [frozenCount, setFrozenCount] = useState<number>(0);

  // Selected Outlet Modal State for Inspection
  const [inspectOutlet, setInspectOutlet] = useState<OutletAccount | null>(null);

  // System Broadcast Message State
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastSent, setBroadcastSent] = useState(false);
  const [broadcastPublishing, setBroadcastPublishing] = useState(false);
  const [currentBroadcast, setCurrentBroadcast] = useState<{ message: string; at: string; by: string } | null>(null);

  const [toastMessage, setToastMessage] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const lastAccountIdsRef = useRef<string | null>(null);

  // Resolve real Firebase Auth state + the signed-in user's own is_super_admin flag.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const tokenResult = await user.getIdTokenResult();
          const identity = firebaseIdentityKind({
            email_verified: tokenResult.claims.email_verified,
            firebase: { sign_in_provider: tokenResult.signInProvider },
          });
          if (identity !== 'google_owner') {
            setIsSuperAdmin(false);
            setSignInError('Use a verified Google account to access the admin panel.');
            setCheckingAuth(false);
            return;
          }

          const userDocRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userDocRef);
          
          const isOwnerEmail = user.email && [
            'sathveek12345@gmail.com', 
            'signalglowtrader@gmail.com'
          ].includes(user.email.toLowerCase());

          if (isOwnerEmail && (!snap.exists() || !snap.data()?.is_super_admin)) {
            await setDoc(userDocRef, { 
              uid: user.uid,
              email: user.email,
              owner_name: user.displayName || 'Super Admin',
              restaurant_name: 'Vyapar Deepam Headquarters',
              is_super_admin: true,
              role: 'super_admin'
            }, { merge: true });
            setIsSuperAdmin(true);
          } else {
            setIsSuperAdmin(snap.exists() && snap.data()?.is_super_admin === true);
          }
        } catch (e) {
          console.error('Super admin check error:', e);
          setIsSuperAdmin(false);
        }
      } else {
        setIsSuperAdmin(false);
      }
      setCheckingAuth(false);
    });
    return () => unsub();
  }, []);

  // Helper: Detailed Real-time Heartbeat & Online Status Detector
  const getOnlineStatusDetails = (uid: string, lastActive?: string) => {
    try {
      const heartbeat = lastActive;
      if (!heartbeat) {
        return { isOnline: false, status: 'OFFLINE', label: 'Offline', color: 'gray', timeAgo: 'Never active' };
      }

      const heartbeatTime = new Date(heartbeat).getTime();
      const diffMs = Date.now() - heartbeatTime;
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHours = Math.floor(diffMin / 60);

      let timeAgoStr = 'Just now';
      if (diffSec < 60) {
        timeAgoStr = `${Math.max(1, diffSec)}s ago`;
      } else if (diffMin < 60) {
        timeAgoStr = `${diffMin}m ago`;
      } else if (diffHours < 24) {
        timeAgoStr = `${diffHours}h ago`;
      } else {
        const days = Math.floor(diffHours / 24);
        timeAgoStr = `${days}d ago`;
      }

      if (diffSec < 180) {
        return { isOnline: true, status: 'ONLINE', label: 'Online', color: 'emerald', timeAgo: `Active ${timeAgoStr}` };
      } else if (diffSec < 300) {
        return { isOnline: true, status: 'IDLE', label: 'Idle', color: 'amber', timeAgo: `Idle ${timeAgoStr}` };
      } else {
        return { isOnline: false, status: 'OFFLINE', label: 'Offline', color: 'gray', timeAgo: `Last seen ${timeAgoStr}` };
      }
    } catch {
      return { isOnline: false, status: 'OFFLINE', label: 'Offline', color: 'gray', timeAgo: 'Unknown' };
    }
  };

  // Subscription view for one outlet, from the same rules the outlet's own app uses (lib/billingAccess).
  // One value per outlet, recomputed only when the outlet list or the clock changes.
  const subByUid = useMemo(() => {
    const now = new Date();
    const map: Record<string, ReturnType<typeof computeSub>> = {};
    accounts.forEach((a) => { map[a.uid] = computeSub(a, now); });
    return map;
  }, [accounts, nowTick]);
  const getSubDetails = (acc: OutletAccount) => subByUid[acc.uid] ?? computeSub(acc, new Date());

  // Escape closes the outlet panel.
  useEffect(() => {
    if (!inspectOutlet) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setInspectOutlet(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectOutlet]);



  // Per-outlet totals come from Firestore's server-side aggregation: the count and sum are computed
  // on Google's side and only the results are returned, so opening this panel never downloads every
  // order just to add them up. Nothing polls — the panel loads when it opens and again on Refresh.
  const getWorkspaceStats = async (uid: string) => {
    try {
      const [orderAgg, menuCount, customersSnap] = await Promise.all([
        getAggregateFromServer(query(collection(db, 'orders'), where('owner_id', '==', uid)), {
          orders_count: count(),
          total_revenue: sum('total'),
        }),
        getCountFromServer(query(collection(db, 'menu_items'), where('owner_id', '==', uid))),
        getDocs(query(collection(db, 'customers'), where('owner_id', '==', uid))),
      ]);
      const agg = orderAgg.data();
      return {
        orders_count: Number(agg.orders_count) || 0,
        total_revenue: Number(agg.total_revenue) || 0,
        menu_items_count: menuCount.data().count,
        due_customers_count: customersSnap.docs.filter((d) => Number(d.data().total_due) > 0).length,
      };
    } catch (e) {
      console.warn('Outlet stats notice:', e);
      return { orders_count: 0, total_revenue: 0, menu_items_count: 0, due_customers_count: 0 };
    }
  };

  // Loads every owner account and their totals. Accounts without an email are included — an
  // owner whose sign-in carried no email used to disappear from this panel entirely.
  const fetchAdminAccountsData = async () => {
    setIsLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const rows = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const data = docSnap.data();
          const uid = docSnap.id;
          if (data.is_super_admin === true) return null;
          const stats = await getWorkspaceStats(uid);
          const email: string = data.email || '';
          const isGoogle = data.auth_provider === 'google' || !!data.is_google_verified || email.endsWith('@gmail.com') || email.endsWith('@googlemail.com');
          const account: OutletAccount = {
            uid,
            restaurant_name: data.restaurant_name || 'Outlet Account (no name yet)',
            owner_name: data.owner_name || 'Owner',
            email,
            phone: data.phone || 'N/A',
            role: data.role || 'owner',
            created_at: data.created_at || '',
            last_active_at: data.last_active_at,
            last_login_at: data.last_login_at,
            session_count: Number(data.session_count) || 0,
            plan: data.plan || 'free_trial',
            subscription_status: data.subscription_status || 'trial',
            subscription_expires_at: data.subscription_expires_at,
            trial_ends_at: data.trial_ends_at,
            trial_started_at: data.trial_started_at,
            subscription_current_start: data.subscription_current_start,
            subscription_current_end: data.subscription_current_end,
            subscription_start_at: data.subscription_start_at,
            razorpay_plan: data.razorpay_plan,
            razorpay_subscription_id: data.razorpay_subscription_id,
            trial_extended_days: data.trial_extended_days,
            subscription_source: data.subscription_source,
            raw: data,
            last_paid_at: data.last_paid_at,
            paid_total_paise: data.paid_total_paise,
            razorpay_status: data.razorpay_status,
            razorpay_short_url: data.razorpay_short_url,
            menu_limit: data.menu_limit || 15,
            is_online: false,
            is_frozen: data.is_frozen || false,
            account_status: data.account_status || 'active',
            auth_provider: isGoogle ? 'google' : 'email',
            is_google_verified: isGoogle,
            image: data.image || '',
            profile_complete: !!(data.restaurant_name && data.phone && data.address && data.owner_name),
            profile_percent: profileCompletion(data).percent,
            ...stats,
          };
          return account;
        })
      );
      const list = rows.filter((r): r is OutletAccount => r !== null);
      setAccounts(list);

      setNetworkSalesTotal(list.reduce((sum, a) => sum + (a.total_revenue || 0), 0));
      setNetworkOrdersTotal(list.reduce((sum, a) => sum + (a.orders_count || 0), 0));
      setOnlineCount(list.filter((a) => getOnlineStatusDetails(a.uid, a.last_active_at).isOnline).length);
      setPaidCount(list.filter((a) => paymentStatusFor(a) === 'paid').length);
      setExpiredCount(list.filter((a) => getSubDetails(a).status === 'expired').length);
      setTrialCount(list.filter((a) => { const s = getSubDetails(a); return s.status === 'trial' || s.plan === 'free_trial'; }).length);
      setFrozenCount(list.filter((a) => a.is_frozen).length);
      setLastSyncTime(new Date().toLocaleTimeString());
    } catch (e) {
      console.warn('Admin accounts load notice:', e);
      setToastMessage('Could not load outlet data. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Loads when the panel opens. Online/offline labels are recalculated locally every 30 seconds
  // from each outlet's last heartbeat — that costs nothing on the network.
  useEffect(() => {
    if (!isUnlocked) return;
    fetchAdminAccountsData();
    const tick = setInterval(() => setNowTick((n) => n + 1), 30_000);
    return () => clearInterval(tick);
  }, [isUnlocked]);

  useEffect(() => {
    if (!isUnlocked) {
      lastAccountIdsRef.current = null;
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const outletDocs = snapshot.docs.filter((docSnap) => docSnap.data().is_super_admin !== true);
        const accountIds = outletDocs.map((docSnap) => docSnap.id).sort().join('|');
        const isFirstSnapshot = lastAccountIdsRef.current === null;
        if (lastAccountIdsRef.current !== accountIds) {
          lastAccountIdsRef.current = accountIds;
          if (!isFirstSnapshot) void fetchAdminAccountsData();
        }

        const liveOutlets = new Map(outletDocs.map((docSnap) => [docSnap.id, docSnap.data()]));
        setAccounts((previous) => previous.map((account) => {
          const data = liveOutlets.get(account.uid);
          if (!data) return account;
          return {
            ...account,
            restaurant_name: data.restaurant_name || account.restaurant_name,
            owner_name: data.owner_name || account.owner_name,
            email: data.email || account.email,
            phone: data.phone || account.phone,
            last_active_at: data.last_active_at,
            last_login_at: data.last_login_at,
            session_count: Number(data.session_count) || 0,
            plan: data.plan || 'free_trial',
            subscription_status: data.subscription_status || 'trial',
            subscription_expires_at: data.subscription_expires_at,
            trial_ends_at: data.trial_ends_at,
            is_frozen: data.is_frozen === true,
            account_status: data.account_status || 'active',
            menu_limit: Number(data.menu_limit) || 15,
            raw: data,
            profile_complete: !!(data.restaurant_name && data.phone && data.address && data.owner_name),
            profile_percent: profileCompletion(data).percent,
          };
        }));

        setOnlineCount(outletDocs.filter((docSnap) =>
          getOnlineStatusDetails(docSnap.id, docSnap.data().last_active_at).isOnline
        ).length);
        setLastSyncTime(new Date().toLocaleTimeString());
      },
      (err) => {
        console.warn('Admin live outlet sync notice:', err);
        setToastMessage('Live outlet updates disconnected. Use Refresh to reload the directory.');
      }
    );

    return () => {
      unsubscribe();
      lastAccountIdsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUnlocked]);

  // Billing overrides. Every change goes through /api/admin/billing, which checks the super admin, needs a
  // reason, and writes the before and after values to the audit log.
  // Payment attempts and sync status, live from Firestore.
  const [payments, setPayments] = useState<any[]>([]);
  const [sweepInfo, setSweepInfo] = useState<any>(null);
  const [payFilter, setPayFilter] = useState<'all' | 'created' | 'paid' | 'expired' | 'cancelled' | 'partial'>('all');
  const [sweeping, setSweeping] = useState(false);
  const DEFAULT_LIMITS: Record<string, { max: number; windowMinutes: number }> = { pay: { max: 20, windowMinutes: 10 }, sync: { max: 200, windowMinutes: 10 }, payment_return: { max: 30, windowMinutes: 10 }, admin_billing: { max: 60, windowMinutes: 10 } };
  const [rateLimits, setRateLimits] = useState<Record<string, { max: number; windowMinutes: number }>>(DEFAULT_LIMITS);
  const [idleMinutes, setIdleMinutes] = useState(30);

  useEffect(() => {
    if (!isSuperAdmin) return;
    const u1 = onSnapshot(query(collection(db, 'billing_payments'), orderBy('created_at', 'desc'), limit(300)), (snap) => setPayments(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (err) => console.warn('Payments listener:', err));
    const u2 = onSnapshot(doc(db, 'system', 'payments_sweep'), (s) => setSweepInfo(s.data() || null), (err) => console.warn('Sweep listener:', err));
    const u3 = onSnapshot(doc(db, 'system', 'security'), (s) => { const m = Number(s.data()?.admin_idle_minutes); if (m >= 5 && m <= 480) setIdleMinutes(m); }, () => {});
    const u4 = onSnapshot(doc(db, 'system', 'broadcast'), (snap) => {
      const data = snap.data();
      if (snap.exists() && typeof data?.message === 'string' && data.message.trim()) {
        setCurrentBroadcast({ message: data.message, at: data.at || '', by: data.by || '' });
      } else {
        setCurrentBroadcast(null);
      }
    }, (err) => console.warn('Broadcast listener:', err));
    getDoc(doc(db, 'system', 'rate_limits')).then((s) => { const saved = (s.data() as any) || {}; setRateLimits({ ...DEFAULT_LIMITS, ...saved }); }).catch(() => {});
    return () => { u1(); u2(); u3(); u4(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin]);

  // Automatic sync: checks every open payment with Razorpay now, then every minute while the panel is open.
  // The scheduled job does the same every five minutes when the panel is closed.
  const runSweep = async () => {
    setSweeping(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      await fetch('/api/admin/payments/sweep', { method: 'POST', headers: { Authorization: 'Bearer ' + (token || '') } });
    } catch {
      // The sweep status below shows the last run and any failure.
    } finally {
      setSweeping(false);
    }
  };
  useEffect(() => {
    if (!isSuperAdmin) return;
    runSweep();
    const id = setInterval(runSweep, 60_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin]);

  // Idle sign-out: the panel signs out after the configured time without any activity.
  useEffect(() => {
    if (!isSuperAdmin) return;
    let last = Date.now();
    const bump = () => { last = Date.now(); };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const id = setInterval(() => {
      if (Date.now() - last > idleMinutes * 60_000) {
        clearInterval(id);
        signOut(auth).finally(() => setToastMessage('Signed out after ' + idleMinutes + ' minutes without activity.'));
      }
    }, 30_000);
    return () => { events.forEach((e) => window.removeEventListener(e, bump)); clearInterval(id); };
  }, [isSuperAdmin, idleMinutes]);

  const [subFilter, setSubFilter] = useState<'all' | 'paid' | 'pending' | 'manual' | 'none' | 'trial' | 'locked'>('all');
  const [subSearch, setSubSearch] = useState('');
  const [syncingUid, setSyncingUid] = useState<string | null>(null);

  // Pulls one outlet's subscription and paid invoices from Razorpay, and records it in the audit log.
  const syncFromRazorpay = async (uid: string) => {
    setSyncingUid(uid);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/admin/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
        body: JSON.stringify({ uid, op: { action: 'sync' }, reason: 'Sync from Razorpay (admin)' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sync failed.');
      const paid = Number(data.result?.paid_invoices) || 0;
      setToastMessage(paid > 0 ? 'Synced: ' + paid + ' paid invoice(s) found.' : 'Synced: no successful payment yet (Razorpay status: ' + (data.result?.status || 'none') + ').');
      await fetchAdminAccountsData();
      await loadInvoices();
    } catch (e) {
      setToastMessage(e instanceof Error ? e.message : 'Sync failed.');
    } finally {
      setSyncingUid(null);
    }
  };

  const [billingDays, setBillingDays] = useState(7);

  const [billingReason, setBillingReason] = useState('');
  const [billingBusy, setBillingBusy] = useState(false);
  const runBilling = async (op: Record<string, unknown>) => {
    if (!inspectOutlet) return;
    if (billingReason.trim().length < 3) {
      setToastMessage('Write a short reason first (at least 3 characters). It is saved in the audit log.');
      return;
    }
    setBillingBusy(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/admin/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ uid: inspectOutlet.uid, op, reason: billingReason.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not apply the change.');
      setInspectOutlet({ ...inspectOutlet, ...(data.after || {}) });
      setBillingReason('');
      setToastMessage('Billing updated and recorded in the audit log.');
      fetchAdminAccountsData();
    } catch (e) {
      setToastMessage(e instanceof Error ? e.message : 'Could not apply the change.');
    } finally {
      setBillingBusy(false);
    }
  };

  // Account controls: kick, pause, ban, lock or restore an outlet. Each one needs a reason and is written to admin_audit.
  const [accountReason, setAccountReason] = useState('');
  const [accountBusy, setAccountBusy] = useState(false);
  // Account control: the admin picks an action, confirms it in an in-app dialog, and the server applies it.
  const [accountDialog, setAccountDialog] = useState<{ action: 'kick' | 'pause' | 'ban' | 'lock' | 'restore'; typed: string } | null>(null);
  const requestAccountControl = (action: 'kick' | 'pause' | 'ban' | 'lock' | 'restore') => {
    if (!inspectOutlet) return;
    if (accountReason.trim().length < 3) {
      setToastMessage('Write a short reason first (at least 3 characters). It is saved in the audit log.');
      return;
    }
    setAccountDialog({ action, typed: '' });
  };
  const runAccountControl = async (action: 'kick' | 'pause' | 'ban' | 'lock' | 'restore', confirmName = '') => {
    if (!inspectOutlet) return;
    if (accountReason.trim().length < 3) {
      setToastMessage('Write a short reason first (at least 3 characters). It is saved in the audit log.');
      return;
    }
    setAccountBusy(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/admin/account-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
        body: JSON.stringify({ uid: inspectOutlet.uid, action, reason: accountReason.trim(), confirm_name: confirmName }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'The change could not be applied.');
      if (action === 'kick') {
        // Deleted: it leaves the list and the panel at once.
        const removedUid = inspectOutlet.uid;
        setAccounts((prev) => prev.filter((a) => a.uid !== removedUid));
        setInspectOutlet(null);
        setAccountReason('');
        setToastMessage('Outlet deleted permanently. Recorded in the audit log.');
        fetchAdminAccountsData();
        return;
      }
      setInspectOutlet({ ...inspectOutlet, account_status: data.account_status });
      setAccountReason('');
      setToastMessage(`Outlet is now ${data.account_status}. Recorded in the audit log.`);
      fetchAdminAccountsData();
    } catch (e) {
      setToastMessage(e instanceof Error ? e.message : 'The change could not be applied.');
    } finally {
      setAccountBusy(false);
    }
  };

  // Handler: Toggle Account Freeze / Remote Lock — writes directly to the outlet's
  // Firestore `users/{uid}` doc (see note on handleUpdateSubscription above).
  const handleToggleFreezeAccount = async (uid: string) => {
    try {
      const target = accounts.find((a) => a.uid === uid);
      const nextState = !target?.is_frozen;

      await updateDoc(doc(db, 'users', uid), { is_frozen: nextState });
      if (authUser) await logAdminAction(authUser, nextState ? 'outlet.freeze' : 'outlet.unfreeze', { uid, name: target?.restaurant_name });

      setToastMessage(nextState ? 'Account FROZEN / LOCKED remotely! 🔒' : 'Account UNLOCKED successfully! 🔓');
      fetchAdminAccountsData();
      if (inspectOutlet && inspectOutlet.uid === uid) {
        setInspectOutlet({ ...inspectOutlet, is_frozen: nextState });
      }
    } catch (e) {
      console.error(e);
      setToastMessage('Failed to update account — check console for details.');
    }
  };

  // Real Google sign-in for the super-admin gate (same Firebase Auth as the main app).
  const handleAdminGoogleSignIn = async () => {
    setSignInError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error(e);
      setSignInError('Google sign-in failed. Please try again.');
    }
  };

  // Sign out of the admin panel.
  const handleLockAdmin = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
    setToastMessage('Signed out of admin panel 🔒');
  };

  // Filter accounts by search query & subscription filter tab
  const filteredAccounts = accounts.filter((acc) => {
    const q = searchQuery.toLowerCase();
    const matchSearch = 
      acc.restaurant_name.toLowerCase().includes(q) ||
      acc.owner_name.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      (acc.phone && acc.phone.includes(q));

    if (!matchSearch) return false;

    const sub = getSubDetails(acc);
    const statusInfo = getOnlineStatusDetails(acc.uid, acc.last_active_at);

    if (selectedFilter === 'google') {
      return acc.is_google_verified || acc.auth_provider === 'google' || acc.email.endsWith('@gmail.com');
    }

    if (selectedFilter === 'online') {
      return statusInfo.isOnline;
    }

    if (selectedFilter === 'paid') {
      return sub.payment === 'paid';
    }

    if (selectedFilter === 'expired') {
      return sub.status === 'expired';
    }

    if (selectedFilter === 'trial') {
      return sub.status === 'trial' || sub.plan === 'free_trial';
    }

    if (selectedFilter === 'frozen') {
      return acc.is_frozen;
    }

    return true;
  });

  // The admin panel only monitors outlet data. It never opens or acts inside an outlet's own
  // workspace, so there is deliberately no "enter workspace" control here.

  // Download Full Outlet Workspace JSON Backup
  // This used to read `hfc_orders_${uid}` etc. from the ADMIN's own browser localStorage —
  // never the outlet's real data — so every backup downloaded was an empty/garbage file while
  // looking like a real one. Now pulled straight from Firestore, scoped by owner_id.
  const handleDownloadOutletJSON = async (outlet: OutletAccount) => {
    const uid = outlet.uid;
    try {
      const [ordersSnap, menuSnap, customersSnap, expensesSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), where('owner_id', '==', uid))),
        getDocs(query(collection(db, 'menu_items'), where('owner_id', '==', uid))),
        getDocs(query(collection(db, 'customers'), where('owner_id', '==', uid))),
        getDocs(query(collection(db, 'expenses'), where('owner_id', '==', uid))),
      ]);
      const backupData = {
        profile: outlet,
        orders: ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        menu: menuSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        customers: customersSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        expenses: expensesSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        export_timestamp: new Date().toISOString(),
      };

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `workspace_backup_${outlet.restaurant_name.replace(/\s+/g, '_')}_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setToastMessage(`JSON Backup downloaded for ${outlet.restaurant_name}! 📥`);
    } catch (e) {
      console.error(e);
      setToastMessage('Could not build the backup — check console for details.');
    }
  };

  // Reset/Wipe Sales Data for Selected Outlet — this now actually deletes the outlet's real
  // orders, cash drawer entries and expenses in Firestore (it used to clear a localStorage key
  // that never held the outlet's data, so it silently did nothing). This is permanent and
  // cannot be undone, so it requires typing the restaurant's name, not just an OK/Cancel click.
  const handleWipeOutletData = async (outlet: OutletAccount) => {
    const typed = prompt(`This permanently deletes ALL orders, cash drawer entries and expenses for "${outlet.restaurant_name}". This cannot be undone.\n\nType the restaurant name exactly to confirm:`);
    if (typed !== outlet.restaurant_name) {
      if (typed !== null) setToastMessage('Name did not match — nothing was deleted.');
      return;
    }
    try {
      const uid = outlet.uid;
      const [ordersSnap, cashSnap, expensesSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), where('owner_id', '==', uid))),
        getDocs(query(collection(db, 'cash_drawer'), where('owner_id', '==', uid))),
        getDocs(query(collection(db, 'expenses'), where('owner_id', '==', uid))),
      ]);
      const toDelete = [...ordersSnap.docs, ...cashSnap.docs, ...expensesSnap.docs];
      for (let i = 0; i < toDelete.length; i += 450) {
        const batch = writeBatch(db);
        toDelete.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      if (authUser) await logAdminAction(authUser, 'outlet.wipe_data', { uid, name: outlet.restaurant_name }, `${toDelete.length} documents deleted`);
      fetchAdminAccountsData();
      setToastMessage(`Sales, cash drawer & expenses wiped for ${outlet.restaurant_name}! 🧹`);
    } catch (e) {
      console.error(e);
      setToastMessage('Could not wipe this outlet\'s data — check console for details.');
    }
  };

  // Export Accounts CSV
  const handleExportCSV = () => {
    if (accounts.length === 0) return;
    const headers = ['UID', 'Restaurant Name', 'Owner Name', 'Email', 'Phone', 'Orders Count', 'Total Sales (INR)', 'Created At', 'Live Status'];
    const rows = accounts.map(a => {
      const statusInfo = getOnlineStatusDetails(a.uid, a.last_active_at);
      return [
        a.uid,
        a.restaurant_name,
        a.owner_name,
        a.email,
        a.phone || 'N/A',
        a.orders_count || 0,
        (a.total_revenue || 0).toFixed(2),
        a.created_at || '',
        statusInfo.status
      ];
    });

    // Every cell quoted, and text a spreadsheet would run as a formula (outlet and owner names are typed by outlets) neutralised.
    const csvContent = [csvLine(headers), ...rows.map(r => csvLine(r))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `hfc_platform_outlets_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setToastMessage('Platform Outlets Directory exported as CSV! 📥');
  };

  // Broadcast System Message submit
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = broadcastMsg.trim().slice(0, 500);
    if (!message || !authUser || broadcastPublishing) return;
    setBroadcastPublishing(true);
    try {
      const at = new Date().toISOString();
      await setDoc(doc(db, 'system', 'broadcast'), { message, at, by: authUser.email || '' });
      await logAdminAction(authUser, 'broadcast.publish', {}, message);
      setBroadcastMsg('');
      setBroadcastSent(true);
      setToastMessage('Broadcast published. Every signed-in outlet sees it now.');
      setTimeout(() => setBroadcastSent(false), 3000);
    } catch (err) {
      console.error(err);
      setToastMessage('Broadcast failed. Check the console for details.');
    } finally {
      setBroadcastPublishing(false);
    }
  };

  const handleClearBroadcast = async () => {
    if (!currentBroadcast || !authUser || !confirm('Clear the current broadcast for all signed-in outlets?')) return;
    try {
      const at = new Date().toISOString();
      await setDoc(doc(db, 'system', 'broadcast'), { message: '', at, by: authUser.email || '' });
      await logAdminAction(authUser, 'broadcast.clear', {}, currentBroadcast.message);
      setToastMessage('Broadcast cleared for all signed-in outlets.');
    } catch (err) {
      console.error(err);
      setToastMessage('Could not clear the broadcast. Check your connection and try again.');
    }
  };

  // Every paid invoice across all outlets, from the billing ledger (written by the Razorpay webhook
  // and the status check). Only invoice.paid rows are shown here.
  const [invoiceRows, setInvoiceRows] = useState<any[]>([]);
  const loadInvoices = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'billing_ledger'), where('type', '==', 'invoice.paid'), limit(200)));
      setInvoiceRows(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => String(b.event_at || '').localeCompare(String(a.event_at || ''))));
    } catch (e) {
      console.warn('Invoice load failed:', e);
    }
  };

  useEffect(() => {
    if (isUnlocked && activeTab === 'subscriptions') loadInvoices();
  }, [isUnlocked, activeTab]);

  const loadAuditLog = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'admin_audit'), orderBy('at', 'desc'), limit(100)));
      setAuditLog(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.warn('Audit log load failed:', e);
    }
  };

  useEffect(() => {
    if (isUnlocked && activeTab === 'audit') loadAuditLog();
  }, [isUnlocked, activeTab]);

  // -------------------------------------------------------------
  // AUTH GATE SCREEN — real Firebase Auth + is_super_admin flag, no client PIN.
  // -------------------------------------------------------------
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-gray-50/80 text-[#111827] font-sans flex flex-col justify-center items-center p-4 select-none">

        <div className="max-w-md w-full bg-white border border-gray-200 rounded-3xl p-8 shadow-2xl space-y-6 text-center">

          <div className="mx-auto">
            <BrandMark size={64} />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-black text-[#111827]">Vyapar Deepam Super Admin Engine</h1>
            <p className="text-xs text-gray-700 font-semibold">
              Restricted to accounts flagged <code>is_super_admin</code> in Firestore.
            </p>
          </div>

          {!authUser ? (
            <button
              type="button"
              onClick={handleAdminGoogleSignIn}
              className="w-full py-3.5 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-colors shadow-lg cursor-pointer flex items-center justify-center space-x-2"
            >
              <Key className="w-4 h-4" />
              <span>Sign In with Google</span>
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-bold text-red-600 flex items-center justify-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5 inline" />
                <span>Access Denied — {authUser.email} is not a super admin.</span>
              </p>
              <button
                type="button"
                onClick={handleLockAdmin}
                className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-xs transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}

          {signInError && (
            <p className="text-xs font-bold text-red-600">{signInError}</p>
          )}

          <div className="pt-2 text-xs text-gray-700 font-semibold border-t border-gray-200 flex items-center justify-center space-x-1">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>Authorized Administrator Access Only</span>
          </div>

        </div>

        {toastMessage && (
          <Toast message={toastMessage} onClose={() => setToastMessage('')} />
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // SUPER ADMIN DASHBOARD WITH DEDICATED ADMIN SIDEBAR
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#F4F7FB] font-sans text-[#111827] flex flex-col lg:flex-row select-none">
      
      {/* 1. DEDICATED ADMIN SIDEBAR (DESKTOP) */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-gray-200 flex-col justify-between shrink-0 p-4 min-h-screen">
        
        <div className="space-y-6">
          
          {/* Admin Sidebar Header */}
          <div className="flex items-center space-x-3 px-2 pt-2">
            <BrandMark size={40} />
            <div>
              <h2 className="font-black text-base text-[#111827] leading-tight">Vyapar Deepam Admin Engine</h2>
              <span className="text-xs font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded-full uppercase border border-red-100">
                Super Admin
              </span>
            </div>
          </div>

          {/* Admin Navigation Tabs */}
          <nav className="space-y-1 text-xs font-bold">
            
            <button
              type="button"
              onClick={() => setActiveTab('outlets')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'outlets'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Outlets Directory</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Platform Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('terminals')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'terminals'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Terminal ESC/POS Controls</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('broadcast')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'broadcast'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>Global Broadcast</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${activeTab === 'payments' ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
            >
              <Award className="w-4 h-4" />
              <span>Payments</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${activeTab === 'security' ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
            >
              <Award className="w-4 h-4" />
              <span>Security</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('subscriptions')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'subscriptions'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Subscriptions</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Audit Log</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('export')}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl transition-colors cursor-pointer ${
                activeTab === 'export'
                  ? 'bg-red-50 text-[#DC2626] font-extrabold shadow-2xs border border-red-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>CSV Data Export</span>
            </button>

          </nav>

        </div>

        {/* Sidebar Footer Lock Button */}
        <div className="pt-4 border-t border-gray-200 space-y-2">
          <button
            type="button"
            onClick={fetchAdminAccountsData}
            disabled={isLoading}
            className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync Cloud Data</span>
          </button>

          <button
            type="button"
            onClick={handleLockAdmin}
            className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-extrabold transition-colors flex items-center justify-center space-x-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Admin Panel</span>
          </button>
        </div>

      </aside>

      {/* MOBILE ADMIN SIDEBAR TOGGLE & HEADER */}
      <div className="lg:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <BrandMark size={32} />
          <h1 className="font-black text-base text-[#111827]">Vyapar Deepam Admin Panel</h1>
        </div>

        <button
          onClick={() => setMobileAdminSidebarOpen(!mobileAdminSidebarOpen)}
          className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* MOBILE NAV DRAWER */}
      {mobileAdminSidebarOpen && (
        <div className="lg:hidden bg-white border-b border-gray-200 p-4 space-y-2 text-xs font-bold">
          <button
            onClick={() => { setActiveTab('outlets'); setMobileAdminSidebarOpen(false); }}
            className="w-full text-left py-2 px-3 rounded-lg bg-gray-50 text-gray-900"
          >
            🏢 Outlets Directory
          </button>
          <button
            onClick={() => { setActiveTab('analytics'); setMobileAdminSidebarOpen(false); }}
            className="w-full text-left py-2 px-3 rounded-lg bg-gray-50 text-gray-900"
          >
            📊 Platform Analytics
          </button>
          <button
            onClick={() => { setActiveTab('terminals'); setMobileAdminSidebarOpen(false); }}
            className="w-full text-left py-2 px-3 rounded-lg bg-gray-50 text-gray-900"
          >
            🖨️ Terminal ESC/POS Controls
          </button>
          <button
            onClick={() => { setActiveTab('broadcast'); setMobileAdminSidebarOpen(false); }}
            className="w-full text-left py-2 px-3 rounded-lg bg-gray-50 text-gray-900"
          >
            📢 Global Broadcast
          </button>
          <button
            onClick={() => { setActiveTab('export'); setMobileAdminSidebarOpen(false); }}
            className="w-full text-left py-2 px-3 rounded-lg bg-gray-50 text-gray-900"
          >
            📥 CSV Data Export
          </button>
          {([
            ['subscriptions', 'Subscriptions'],
            ['payments', 'Payments'],
            ['security', 'Security'],
            ['audit', 'Audit Log'],
          ] as const).map(([tab, text]) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setMobileAdminSidebarOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg bg-gray-50 text-gray-900"
            >
              {text}
            </button>
          ))}
          <button
            onClick={handleLockAdmin}
            className="w-full text-left py-2 px-3 rounded-lg bg-red-50 text-red-700 font-extrabold"
          >
            🔒 Lock Admin Panel
          </button>
        </div>
      )}

      {/* 2. MAIN ADMIN CONTENT CONTAINER */}
      <main className="flex-1 min-w-0 w-full p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
        
        {/* TOP HEADER CARD */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-[#111827]">Super Admin Control Directory</h1>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold rounded-full uppercase flex items-center space-x-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span>LIVE PRESENCE SYNC</span>
              </span>
            </div>
            <p className="text-xs text-gray-700 font-semibold pt-1 flex items-center space-x-2">
<span>Monitor-only platform directory: live cashier heartbeats, outlet data and sign-in activity. Admins never enter an outlet&apos;s workspace.</span>
              {lastSyncTime && (
                <span className="text-xs text-gray-600 font-mono">Last synced: {lastSyncTime}</span>
              )}
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* TAB 1: OUTLETS DIRECTORY & ACCOUNTS MANAGEMENT */}
        {activeTab === 'outlets' && (
          <div className="space-y-6">
            
            {/* KPI METRICS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              
              <div className="bg-white border border-gray-200 p-4 rounded-3xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-gray-600">Total Outlets</span>
                  <div className="p-2 rounded-xl bg-blue-50 text-[#2563EB]">
                    <Building className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-[#111827]">{accounts.length}</p>
                <p className="text-xs font-semibold text-gray-700">Registered Workspaces</p>
              </div>

              <div className="bg-white border border-emerald-200 p-4 rounded-3xl shadow-xs space-y-1.5 bg-emerald-50/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-emerald-700">Cashiers Online</span>
                  <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                    <Radio className="w-4 h-4 animate-pulse" />
                  </div>
                </div>
                <p className="text-2xl font-black text-emerald-800 flex items-center space-x-2">
                  <span>{onlineCount}</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                </p>
                <p className="text-xs font-semibold text-emerald-700">Live Active Heartbeats</p>
              </div>

              <div className="bg-white border border-gray-200 p-4 rounded-3xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-blue-600">Paid Subscribers</span>
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                    <Award className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-blue-800">{paidCount}</p>
                <p className="text-xs font-semibold text-blue-600">Pro & Enterprise Accounts</p>
              </div>

              <div className="bg-white border border-gray-200 p-4 rounded-3xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-amber-600">Expired Outlets</span>
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-amber-800">{expiredCount}</p>
                <p className="text-xs font-semibold text-amber-600">Trial / Subscription Ended</p>
              </div>

              <div className="bg-white border border-gray-200 p-4 rounded-3xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-purple-600">Network Revenue</span>
                  <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-[#111827]">₹{networkSalesTotal.toFixed(0)}</p>
                <p className="text-xs font-semibold text-purple-700">{networkOrdersTotal} Orders Processed</p>
              </div>

            </div>

            {/* ACCOUNTS TABLE */}
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-5">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
                <div>
                  <h2 className="text-lg font-black text-[#111827]">Registered Outlet Accounts Directory</h2>
                  <p className="text-xs text-gray-700 font-semibold">Monitor outlet data, adjust plans or freeze accounts. Admins cannot enter an outlet&apos;s workspace.</p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-600 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search name, email, phone..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#DC2626] focus:outline-none w-full sm:w-64"
                    />
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap gap-1 bg-gray-100 border border-gray-200 rounded-xl p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('all')}
                      className={`px-2.5 py-1 rounded-lg font-extrabold transition-colors cursor-pointer ${
                        selectedFilter === 'all' ? 'bg-[#DC2626] text-white shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      All ({accounts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('google')}
                      className={`px-2.5 py-1 rounded-lg font-extrabold transition-colors cursor-pointer flex items-center space-x-1 ${
                        selectedFilter === 'google' ? 'bg-blue-600 text-white shadow-2xs' : 'text-blue-700 hover:bg-blue-50'
                      }`}
                    >
                      <span>Google accounts ({accounts.filter(a => a.is_google_verified || a.email.endsWith('@gmail.com')).length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('online')}
                      className={`px-2.5 py-1 rounded-lg font-extrabold transition-colors cursor-pointer flex items-center space-x-1 ${
                        selectedFilter === 'online' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      <span>Online accounts ({onlineCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('paid')}
                      className={`px-2.5 py-1 rounded-lg font-extrabold transition-colors cursor-pointer ${
                        selectedFilter === 'paid' ? 'bg-blue-600 text-white shadow-2xs' : 'text-blue-700 hover:bg-blue-50'
                      }`}
                    >
                      Paid ({paidCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('expired')}
                      className={`px-2.5 py-1 rounded-lg font-extrabold transition-colors cursor-pointer ${
                        selectedFilter === 'expired' ? 'bg-amber-600 text-white shadow-2xs' : 'text-amber-700 hover:bg-amber-50'
                      }`}
                    >
                      Expired ({expiredCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('trial')}
                      className={`px-2.5 py-1 rounded-lg font-extrabold transition-colors cursor-pointer ${
                        selectedFilter === 'trial' ? 'bg-purple-600 text-white shadow-2xs' : 'text-purple-700 hover:bg-purple-50'
                      }`}
                    >
                      Free plan ({trialCount})
                    </button>
                  </div>
                </div>
              </div>

              {/* Table Data */}
              {isLoading ? (
                <div className="py-12 text-center text-xs text-gray-700 font-semibold space-y-2">
                  <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                  <p>Fetching registered accounts and checking real-time online status...</p>
                </div>
              ) : filteredAccounts.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-700 font-semibold bg-gray-50 rounded-2xl border border-dashed border-gray-300 space-y-1">
                  <p className="font-black text-gray-700">No accounts match query &quot;{searchQuery}&quot;.</p>
                  <p>Try searching by email address, owner name, or restaurant name.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-gray-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-100 text-gray-700 font-extrabold text-xs uppercase tracking-wider border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3.5">Outlet / Restaurant Name</th>
                        <th className="px-4 py-3.5">Owner Details</th>
                        <th className="px-4 py-3.5">Live Presence Indicator</th>
                        <th className="px-4 py-3.5">Orders Count & Revenue</th>
                        <th className="px-4 py-3.5">Subscription Plan</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 font-medium text-gray-900 bg-white">
                      {filteredAccounts.map((acc, idx) => {
                        const sub = getSubDetails(acc);
                        const statusInfo = getOnlineStatusDetails(acc.uid, acc.last_active_at);

                        return (
                          <tr key={acc.uid || idx} className={`hover:bg-blue-50/40 transition-colors ${acc.is_frozen ? 'bg-red-50/30' : ''}`}>
                            
                            <td className="px-4 py-3.5">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                                  {acc.restaurant_name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex items-center space-x-1.5">
                                    <p className="font-extrabold text-[#111827] text-xs">{acc.restaurant_name}</p>
                                    {(acc.profile_percent ?? 0) < 100 && (
                                      <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 font-black rounded-md text-xs uppercase">
                                        Profile {acc.profile_percent ?? 0}%
                                      </span>
                                    )}
                                    {acc.is_frozen && (
                                      <span className="px-1.5 py-0.5 bg-red-100 text-red-700 font-black rounded-md text-xs uppercase">
                                        FROZEN
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-gray-600 font-mono">UID: {acc.uid}</p>
                                  <p className="text-xs text-gray-600 font-semibold">
                                    Last sign-in: {formatSignIn(acc.last_login_at)} · Sign-ins: {acc.session_count ?? 0}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <p className="font-extrabold text-gray-800">{acc.owner_name}</p>
                              <p className="text-xs text-gray-700 flex items-center space-x-1 pt-0.5">
                                <Mail className="w-3 h-3 text-gray-600 inline" />
                                <span>{acc.email || 'No email on file'}</span>
                              </p>
                              {(acc.is_google_verified || acc.auth_provider === 'google' || acc.email.endsWith('@gmail.com')) && (
                                <span className="inline-flex items-center space-x-1 mt-1 px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-xs font-extrabold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                                  <span>Google OAuth Verified</span>
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3.5 font-bold">
                              {statusInfo.status === 'ONLINE' ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-black uppercase">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                    <span>ONLINE</span>
                                  </span>
                                  <p className="text-xs text-emerald-600 font-semibold">{statusInfo.timeAgo}</p>
                                </div>
                              ) : statusInfo.status === 'IDLE' ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-black uppercase">
                                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                    <span>IDLE</span>
                                  </span>
                                  <p className="text-xs text-amber-600 font-semibold">{statusInfo.timeAgo}</p>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-gray-100 text-gray-700 border border-gray-200 rounded-full text-xs font-bold uppercase">
                                    <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                                    <span>OFFLINE</span>
                                  </span>
                                  <p className="text-xs text-gray-600 font-medium">{statusInfo.timeAgo}</p>
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-3.5">
                              <p className="font-black text-[#111827]">₹{(acc.total_revenue || 0).toFixed(2)}</p>
                              <p className="text-xs text-gray-600 font-extrabold">
                                <ShoppingBag className="w-3 h-3 inline text-purple-600 mr-0.5" />
                                <span>{acc.orders_count || 0} Orders</span> | <span className="text-gray-700">{acc.menu_items_count || 0} Dishes</span>
                              </p>
                            </td>

                            <td className="px-4 py-3.5 text-xs">
                              {sub.payment === 'paid' && (sub.view.state === 'active' || sub.view.state === 'grace') ? (
                                <span className="inline-block px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-black uppercase">
                                  PAID · {sub.view.planName}
                                </span>
                              ) : sub.payment === 'pending' ? (
                                <span className="inline-block px-2.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-black uppercase">
                                  PAYMENT PENDING
                                </span>
                              ) : sub.payment === 'manual' && sub.view.state === 'active' ? (
                                <span className="inline-block px-2.5 py-0.5 bg-gray-100 text-gray-700 border border-gray-300 rounded-lg text-xs font-black uppercase">
                                  MANUAL · NO PAYMENT
                                </span>
                              ) : sub.view.state === 'trial' ? (
                                <span className="inline-block px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-black uppercase">
                                  FREE PLAN · {sub.daysLeft}d left
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-black uppercase">
                                  LOCKED · {sub.view.planName}
                                </span>
                              )}
                              <p className="text-xs text-gray-700 mt-1">
                                {sub.view.trialEnd ? `Trial ends ${fmtDate(sub.view.trialEnd)}` : 'Trial not started'}
                              </p>
                            </td>

                            <td className="px-4 py-3.5 text-right space-x-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectOutlet(acc)}
                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-blue-600" />
                                <span>Inspect / Plan</span>
                              </button>

                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

            </div>

          </div>
        )}

        {/* TAB 2: PLATFORM ANALYTICS OVERVIEW */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <ActivityCalendar names={Object.fromEntries(accounts.map((a) => [a.uid, a.restaurant_name || '']))} />
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 border-b border-gray-200 pb-3">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <h2 className="font-black text-lg text-[#111827]">Platform Network Analytics & Revenue Performance</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-2xl space-y-1">
                  <p className="text-xs font-extrabold uppercase text-blue-700">Gross Network Revenue</p>
                  <p className="text-2xl font-black text-blue-900">₹{networkSalesTotal.toFixed(2)}</p>
                  <p className="text-xs text-blue-600 font-semibold">Across {accounts.length} Outlet Workspaces</p>
                </div>

                <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-1">
                  <p className="text-xs font-extrabold uppercase text-emerald-700">Total Network Orders</p>
                  <p className="text-2xl font-black text-emerald-900">{networkOrdersTotal} Bills Processed</p>
                  <p className="text-xs text-emerald-600 font-semibold">Real-time POS Cashier Terminal Transactions</p>
                </div>

                <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-2xl space-y-1">
                  <p className="text-xs font-extrabold uppercase text-purple-700">Average Order Value (AOV)</p>
                  <p className="text-2xl font-black text-purple-900">
                    ₹{networkOrdersTotal > 0 ? Math.round(networkSalesTotal / networkOrdersTotal) : 0}
                  </p>
                  <p className="text-xs text-purple-600 font-semibold">Platform Average Per Bill</p>
                </div>
              </div>

              {/* Outlet Leaderboard */}
              <div className="pt-4 border-t border-gray-200 space-y-3">
                <h3 className="font-extrabold text-sm text-[#111827] flex items-center space-x-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Top Outlets Sales Leaderboard</span>
                </h3>

                <div className="space-y-2">
                  {accounts
                    .slice()
                    .sort((a, b) => (b.total_revenue || 0) - (a.total_revenue || 0))
                    .map((acc, idx) => (
                      <div key={acc.uid || idx} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold">
                        <div className="flex items-center space-x-3">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs ${
                            idx === 0 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-gray-200 text-gray-700'
                          }`}>
                            #{idx + 1}
                          </span>
                          <div>
                            <p className="font-black text-gray-900">{acc.restaurant_name}</p>
                            <p className="text-xs text-gray-700">{acc.owner_name} • {acc.email}</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="font-black text-[#111827]">₹{(acc.total_revenue || 0).toFixed(2)}</p>
                          <p className="text-xs text-gray-700">{acc.orders_count || 0} Orders</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: TERMINAL ESC/POS CONTROLS */}
        {activeTab === 'terminals' && (
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-gray-200 pb-3">
              <Printer className="w-5 h-5 text-purple-600" />
              <h2 className="font-black text-lg text-[#111827]">Live Outlet Terminals & ESC/POS</h2>
            </div>

            <p className="text-xs text-gray-700 font-semibold">
              Outlet presence is updated from real Firestore heartbeats. Printer pairing and paper-width preferences stay in each outlet&apos;s browser and are not reported to the platform.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                <p className="text-[11px] font-bold uppercase text-gray-600">Online outlet sessions</p>
                <p className="mt-1 text-2xl font-black text-emerald-700">{onlineCount} <span className="text-sm font-bold text-gray-500">/ {accounts.length}</span></p>
              </div>
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                <p className="text-[11px] font-bold uppercase text-gray-600">Presence source</p>
                <p className="mt-1 text-sm font-bold text-gray-900">Outlet heartbeat</p>
                <p className="text-xs text-gray-600">Last sync: {lastSyncTime || 'Waiting for first update'}</p>
              </div>
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                <p className="text-[11px] font-bold uppercase text-gray-600">Direct print transports</p>
                <p className="mt-1 text-sm font-bold text-gray-900">USB and Bluetooth LE</p>
                <p className="text-xs text-gray-600">Classic SPP, Serial and LAN use the OS/browser print path.</p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200">
              <div className="flex items-center justify-between bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h3 className="text-sm font-black text-gray-900">Recent outlet heartbeats</h3>
                <button type="button" onClick={fetchAdminAccountsData} className="text-xs font-bold text-gray-600 hover:text-[#DC2626]">Refresh data</button>
              </div>
              {accounts.length === 0 ? (
                <p className="p-6 text-center text-sm text-gray-500">No outlet accounts found.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {[...accounts]
                    .sort((a, b) => new Date(b.last_active_at || 0).getTime() - new Date(a.last_active_at || 0).getTime())
                    .slice(0, 12)
                    .map((account) => {
                      const status = getOnlineStatusDetails(account.uid, account.last_active_at);
                      return (
                        <button key={account.uid} type="button" onClick={() => setInspectOutlet(account)} className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-gray-50">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-gray-900">{account.restaurant_name}</span>
                            <span className="block truncate text-xs text-gray-600">{account.owner_name} · {account.email || 'No email'}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className={`block text-[11px] font-extrabold uppercase ${status.color === 'emerald' ? 'text-emerald-700' : status.color === 'amber' ? 'text-amber-700' : 'text-gray-500'}`}>{status.label}</span>
                            <span className="block text-[11px] text-gray-500">{status.timeAgo}</span>
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: GLOBAL BROADCAST NOTIFICATION */}
        {activeTab === 'broadcast' && (
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-gray-200 pb-3">
              <Megaphone className="w-5 h-5 text-[#DC2626]" />
              <h2 className="font-black text-lg text-[#111827]">Global System Broadcast Publisher</h2>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-gray-500">Current broadcast</p>
                  <p className="mt-1 text-sm font-bold text-gray-900">{currentBroadcast?.message || 'No active broadcast'}</p>
                  {currentBroadcast && <p className="mt-1 text-[11px] text-gray-500">Published {currentBroadcast.at ? new Date(currentBroadcast.at).toLocaleString() : 'recently'}{currentBroadcast.by ? ` by ${currentBroadcast.by}` : ''}</p>}
                </div>
                <button type="button" onClick={handleClearBroadcast} disabled={!currentBroadcast} className="shrink-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50">Clear broadcast</button>
              </div>
            </div>

            <form onSubmit={handleSendBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Announcement Message (Appears across all active restaurant terminals)
                </label>
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  placeholder="Write a concise service notice for all signed-in outlets."
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  className="w-full resize-y px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#DC2626] focus:outline-none"
                />
                <p className="mt-1 text-right text-[11px] text-gray-500">{broadcastMsg.length} / 500</p>
              </div>

              <div className="flex justify-between items-center">
                {broadcastSent ? (
                  <span className="text-xs font-bold text-emerald-700 flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4 inline text-emerald-600" />
                    <span>Broadcast published to all outlet terminals!</span>
                  </span>
                ) : (
                  <span className="text-xs text-gray-700 font-semibold">
                    Pushes announcement banner to all active POS cashier terminals.
                  </span>
                )}

                <button
                  type="submit"
                  disabled={!broadcastMsg.trim() || broadcastPublishing}
                  className="px-4 py-2.5 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-extrabold rounded-xl text-xs transition-colors flex items-center space-x-1.5 cursor-pointer shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{broadcastPublishing ? 'Publishing…' : 'Publish Broadcast'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB: AUDIT LOG */}
        {activeTab === 'audit' && (
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-[#DC2626]" />
                <h2 className="font-black text-lg text-[#111827]">Admin Audit Log</h2>
              </div>
              <button type="button" onClick={loadAuditLog} className="text-xs font-bold text-gray-600 hover:text-[#DC2626]">Refresh</button>
            </div>
            <p className="text-xs text-gray-700">Every freeze, plan change and broadcast is recorded here with who did it and when. Entries cannot be edited or deleted.</p>
            {auditLog.length === 0 ? (
              <p className="text-sm text-gray-700 py-8 text-center">No admin actions recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-gray-700 uppercase tracking-wide">
                    <tr className="border-b border-gray-200">
                      <th className="py-2 pr-4">When</th><th className="py-2 pr-4">Who</th><th className="py-2 pr-4">Action</th><th className="py-2 pr-4">Target</th><th className="py-2">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLog.map((a) => (
                      <tr key={a.id} className="border-b border-gray-100">
                        <td className="py-2 pr-4 whitespace-nowrap">{new Date(a.at).toLocaleString('en-IN')}</td>
                        <td className="py-2 pr-4">{a.actor_email}</td>
                        <td className="py-2 pr-4 font-mono">{a.action}</td>
                        <td className="py-2 pr-4">{a.target_name || a.target_uid || '—'}</td>
                        <td className="py-2 max-w-xs truncate">{a.detail || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: PAYMENTS, every payment attempt, live */}
        {activeTab === 'payments' && (() => {
          const shown = payments.filter((p) => payFilter === 'all' || p.status === payFilter);
          const nameOf = (uid: string) => accounts.find((a) => a.uid === uid)?.restaurant_name || uid;
          const money = (paise: number) => '₹' + ((paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          const stamp = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '—');
          const paid = payments.filter((p) => p.status === 'paid');
          const open = payments.filter((p) => p.status === 'created' || p.status === 'partial');
          const failed = payments.reduce((s, p) => s + (Number(p.attempts_failed) || 0), 0);
          const closed = payments.filter((p) => p.status === 'expired' || p.status === 'cancelled');
          const chips: [typeof payFilter, string][] = [['all', 'All'], ['created', 'Waiting'], ['partial', 'Partly paid'], ['paid', 'Paid'], ['expired', 'Expired'], ['cancelled', 'Cancelled']];
          const badge: Record<string, string> = { paid: 'bg-emerald-50 text-emerald-800 border-emerald-200', created: 'bg-amber-50 text-amber-800 border-amber-200', partial: 'bg-blue-50 text-blue-800 border-blue-200', expired: 'bg-gray-100 text-gray-700 border-gray-300', cancelled: 'bg-red-50 text-red-700 border-red-200' };
          const label: Record<string, string> = { paid: 'Paid', created: 'Waiting for payment', partial: 'Partly paid', expired: 'Expired', cancelled: 'Cancelled' };
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4"><p className="text-xs font-black uppercase tracking-wider text-amber-800">Waiting</p><p className="text-3xl font-black text-amber-900">{open.length}</p></div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4"><p className="text-xs font-black uppercase tracking-wider text-emerald-800">Paid, all time</p><p className="text-3xl font-black text-emerald-900">{money(paid.reduce((s, p) => s + (Number(p.amount) || 0), 0))}</p><p className="text-xs text-emerald-800">{paid.length} payments</p></div>
                <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4"><p className="text-xs font-black uppercase tracking-wider text-red-800">Failed attempts</p><p className="text-3xl font-black text-red-900">{failed}</p></div>
                <div className="rounded-2xl border border-gray-200 bg-gray-50 px-5 py-4"><p className="text-xs font-black uppercase tracking-wider text-gray-800">Expired or cancelled</p><p className="text-3xl font-black text-gray-900">{closed.length}</p></div>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div className="text-sm text-blue-900">
                  <p className="font-bold">Automatic sync is on.</p>
                  <p className="text-xs">Every open payment is checked with Razorpay every minute while this panel is open, and every five minutes in the background.</p>
                  <p className="mt-1 text-xs font-semibold">Last run: {stamp(sweepInfo?.finished_at)} ({sweepInfo?.source || 'not yet'}) {sweepInfo?.ok === false ? '· failed: ' + (sweepInfo?.error || '') : sweepInfo ? '· checked ' + (sweepInfo.checked ?? 0) + ', paid ' + (sweepInfo.paid ?? 0) : ''}</p>
                </div>
                <button type="button" disabled={sweeping} onClick={runSweep} className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">{sweeping ? 'Syncing…' : 'Sync now'}</button>
              </div>

              <div className="flex flex-wrap gap-2">
                {chips.map(([key, text]) => (
                  <button key={key} type="button" onClick={() => setPayFilter(key)} className={'rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer ' + (payFilter === key ? 'bg-[#2563EB] border-[#2563EB] text-white' : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-100')}>{text}</button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 uppercase tracking-wide">
                    <tr><th className="px-3 py-2">Started</th><th className="px-3 py-2">Outlet</th><th className="px-3 py-2">Covers</th><th className="px-3 py-2 text-right">Amount</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Failed tries</th><th className="px-3 py-2">Last reason</th><th className="px-3 py-2">Paid at</th><th className="px-3 py-2">Payment id</th><th className="px-3 py-2">Link</th></tr>
                  </thead>
                  <tbody>
                    {shown.length === 0 && <tr><td colSpan={10} className="px-3 py-8 text-center text-gray-600">No payments in this view.</td></tr>}
                    {shown.map((p) => (
                      <tr key={p.id} className="border-t border-gray-100 align-top">
                        <td className="px-3 py-2 whitespace-nowrap">{stamp(p.created_at)}</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">{nameOf(p.owner_uid)}</td>
                        <td className="px-3 py-2">{p.months} month{p.months === 1 ? '' : 's'}</td>
                        <td className="px-3 py-2 text-right font-bold">{money(p.amount)}</td>
                        <td className="px-3 py-2"><span className={'inline-block rounded-lg border px-2 py-0.5 text-xs font-black uppercase ' + (badge[p.status] || badge.created)}>{label[p.status] || p.status}</span></td>
                        <td className="px-3 py-2">{p.attempts_failed || 0}</td>
                        <td className="px-3 py-2 max-w-[14rem] truncate" title={p.last_failure_reason || ''}>{p.last_failure_reason || '—'}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{stamp(p.paid_at)}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-gray-700">{p.payment_id || '—'}</td>
                        <td className="px-3 py-2">{p.short_url ? <a href={p.short_url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#2563EB] hover:underline">Open</a> : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* TAB: SECURITY, rate limits and sessions */}
        {activeTab === 'security' && (
          <div className="space-y-5">
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
              <div>
                <h2 className="font-black text-lg text-[#111827]">Rate limits</h2>
                <p className="text-sm text-gray-700">How many times each billing action can run for one visitor within the time window. Changes apply within a minute.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-gray-600 uppercase text-xs"><tr><th className="py-2 pr-4">Action</th><th className="py-2 pr-4">Max requests</th><th className="py-2">Window (minutes)</th></tr></thead>
                  <tbody>
                    {([['pay', 'Start a payment'], ['sync', 'Check payment status'], ['payment_return', 'Return from Razorpay'], ['admin_billing', 'Admin billing changes']] as const).map(([key, text]) => (
                      <tr key={key} className="border-t border-gray-100">
                        <td className="py-2 pr-4 font-semibold text-gray-900">{text}</td>
                        <td className="py-2 pr-4"><input type="number" min={1} max={10000} value={rateLimits[key]?.max ?? DEFAULT_LIMITS[key].max} onChange={(e) => setRateLimits({ ...rateLimits, [key]: { ...(rateLimits[key] || DEFAULT_LIMITS[key]), max: Number(e.target.value) || 1 } })} className="w-28 rounded-lg border border-gray-300 px-2 py-1" /></td>
                        <td className="py-2"><input type="number" min={1} max={1440} value={rateLimits[key]?.windowMinutes ?? DEFAULT_LIMITS[key].windowMinutes} onChange={(e) => setRateLimits({ ...rateLimits, [key]: { ...(rateLimits[key] || DEFAULT_LIMITS[key]), windowMinutes: Number(e.target.value) || 1 } })} className="w-28 rounded-lg border border-gray-300 px-2 py-1" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" onClick={async () => { await setDoc(doc(db, 'system', 'rate_limits'), rateLimits, { merge: true }); setToastMessage('Rate limits saved.'); }} className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer">Save rate limits</button>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
              <div>
                <h2 className="font-black text-lg text-[#111827]">Admin sessions</h2>
                <p className="text-sm text-gray-700">The panel signs out after this many minutes without activity.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input type="number" min={5} max={480} value={idleMinutes} onChange={(e) => setIdleMinutes(Math.min(480, Math.max(5, Number(e.target.value) || 30)))} className="w-28 rounded-lg border border-gray-300 px-2 py-1 text-sm" />
                <span className="text-sm text-gray-700">minutes</span>
                <button type="button" onClick={async () => { await setDoc(doc(db, 'system', 'security'), { admin_idle_minutes: idleMinutes }, { merge: true }); setToastMessage('Session timeout saved.'); }} className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer">Save timeout</button>
              </div>
              <div className="border-t border-gray-100 pt-4">
                <p className="text-sm text-gray-700 mb-2">Sign this admin account out on every device, including this one.</p>
                <button type="button" onClick={async () => { try { const token = await auth.currentUser?.getIdToken(); await fetch('/api/revoke-sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + (token || '') } }); } finally { await signOut(auth); } }} className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100 cursor-pointer">Sign out everywhere</button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SUBSCRIPTIONS, every outlet's plan, price, payments and invoices */}
        {activeTab === 'subscriptions' && (() => {
          const order = { pending: 0, none: 1, manual: 2, paid: 3 } as const;
          const q = subSearch.trim().toLowerCase();
          const stateOf = (a: OutletAccount) => accessFor(a, new Date()).state;
          const rows = [...accounts]
            .sort((a, b) => order[paymentStatusFor(a)] - order[paymentStatusFor(b)])
            .filter((a) => {
              const p = paymentStatusFor(a);
              const passes = subFilter === 'all' || subFilter === p || (subFilter === 'trial' && stateOf(a) === 'trial') || (subFilter === 'locked' && stateOf(a) === 'locked');
              const text = [a.restaurant_name, a.owner_name, a.email, a.phone].filter(Boolean).join(' ').toLowerCase();
              return passes && (!q || text.includes(q));
            });
          const collected = accounts.reduce((s, a) => s + (a.paid_total_paise || 0), 0);
          const recurring = accounts.reduce((s, a) => {
            if (paymentStatusFor(a) !== 'paid' || stateOf(a) !== 'active') return s;
            if (a.razorpay_plan === 'monthly') return s + 499;
            if (a.razorpay_plan === 'yearly') return s + 4999 / 12;
            return s;
          }, 0);
          const trialCount = accounts.filter((a) => stateOf(a) === 'trial').length;
          const lockedCount = accounts.filter((a) => stateOf(a) === 'locked').length;
          const count = (s: string) => accounts.filter((a) => paymentStatusFor(a) === s).length;
          const nameOf = (uid: string) => accounts.find((a) => a.uid === uid)?.restaurant_name || uid;
          const chips: [typeof subFilter, string, number][] = [
            ['all', 'All outlets', accounts.length],
            ['pending', 'Pending outlets', count('pending')],
            ['paid', 'Paid outlets', count('paid')],
            ['trial', 'Free plan outlets', trialCount],
          ];
          const tone = { paid: 'bg-emerald-50 text-emerald-800 border-emerald-200', pending: 'bg-amber-50 text-amber-800 border-amber-200', manual: 'bg-gray-100 text-gray-700 border-gray-300', none: 'bg-red-50 text-red-700 border-red-200' } as const;
          const money = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-800">Collected through Razorpay</p>
                  <p className="text-3xl font-black text-emerald-900">{money(collected)}</p>
                </div>
                <div className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4">
                  <p className="text-xs font-black uppercase tracking-wider text-blue-800">Monthly recurring (paid and active)</p>
                  <p className="text-3xl font-black text-blue-900">{'₹' + Math.round(recurring).toLocaleString('en-IN')}</p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
                  <p className="text-xs font-black uppercase tracking-wider text-amber-800">Waiting for payment</p>
                  <p className="text-3xl font-black text-amber-900">{count('pending')} outlets</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['paid', 'pending', 'manual', 'none'] as const).map((s) => (
                  <div key={s} className={`rounded-2xl border px-4 py-3 ${tone[s]}`}>
                    <p className="text-xs font-black uppercase tracking-wider">{PAYMENT_LABEL[s]}</p>
                    <p className="text-2xl font-black">{count(s)}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                  <h2 className="font-black text-lg text-[#111827]">Every outlet&apos;s subscription</h2>
                  <button type="button" onClick={() => { fetchAdminAccountsData(); loadInvoices(); }} className="text-xs font-bold text-gray-600 hover:text-[#DC2626]">Refresh</button>
                </div>
                <p className="text-xs text-gray-700">Paid means a Razorpay payment has succeeded. Pending means a Razorpay subscription exists but no payment has succeeded yet. Manual means a plan set by an admin, with no payment. Use Sync to pull the latest from Razorpay for one outlet.</p>
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-wrap gap-2">
                    {chips.map(([key, label, n]) => (
                      <button key={key} type="button" onClick={() => setSubFilter(key)} className={'rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ' + (subFilter === key ? 'bg-[#2563EB] border-[#2563EB] text-white' : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-100')}>
                        {label} · {n}
                      </button>
                    ))}
                  </div>
                  <input
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Search outlet, owner, email or phone"
                    className="w-full md:w-80 px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-900 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <p className="text-xs text-gray-600">Showing {rows.length} of {accounts.length} outlets.</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-gray-700 uppercase tracking-wide">
                      <tr className="border-b border-gray-200">
                        <th className="py-2 pr-3">Outlet</th><th className="py-2 pr-3">Plan</th><th className="py-2 pr-3">Price</th><th className="py-2 pr-3">Payment</th><th className="py-2 pr-3 text-right">Paid so far</th><th className="py-2 pr-3">Last payment</th><th className="py-2 pr-3 text-right">Last invoice</th><th className="py-2 pr-3">Subscription started</th><th className="py-2 pr-3">Renews / trial ends</th><th className="py-2 pr-3">Razorpay status</th><th className="py-2"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((a) => {
                        const v = accessFor(a, new Date());
                        const p = paymentStatusFor(a);
                        const lastInvoice = invoiceRows.find((r) => r.owner_uid === a.uid);
                        return (
                          <tr key={a.uid} className="border-b border-gray-100 align-top">
                            <td className="py-2.5 pr-3"><p className="font-bold text-gray-900">{a.restaurant_name || '(no name)'}</p><p className="text-xs text-gray-700">{a.email || 'no email'}</p></td>
                            <td className="py-2.5 pr-3 font-semibold text-gray-800">{v.planName}</td>
                            <td className="py-2.5 pr-3">{planPrice(a.razorpay_plan, a.subscription_source, a.subscription_status)}</td>
                            <td className="py-2.5 pr-3"><span className={`inline-block rounded-lg border px-2 py-0.5 text-xs font-black uppercase ${tone[p]}`}>{PAYMENT_LABEL[p]}</span></td>
                            <td className="py-2.5 pr-3 text-right font-black text-gray-900">{money(a.paid_total_paise || 0)}</td>
                            <td className="py-2.5 pr-3">{a.last_paid_at ? fmtDate(new Date(a.last_paid_at)) : '—'}</td>
                            <td className="py-2.5 pr-3 text-right">{lastInvoice ? money(Number(lastInvoice.amount_paid) || 0) : '—'}</td>
                            <td className="py-2.5 pr-3">{v.subscriptionStart ? fmtDate(v.subscriptionStart) : '—'}</td>
                            <td className="py-2.5 pr-3">{v.periodEnd ? fmtDate(v.periodEnd) : v.trialEnd ? fmtDate(v.trialEnd) : '—'}</td>
                            <td className="py-2.5 pr-3 font-mono text-xs">{a.razorpay_status || '—'}</td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              <button type="button" disabled={!a.razorpay_subscription_id || syncingUid === a.uid} onClick={() => syncFromRazorpay(a.uid)} className="px-2.5 py-1.5 bg-[#2563EB] text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 cursor-pointer">{syncingUid === a.uid ? 'Syncing…' : 'Sync'}</button>
                              <button type="button" onClick={() => setInspectOutlet(a)} className="ml-1 px-2.5 py-1.5 bg-white border border-gray-300 text-gray-800 rounded-lg font-bold hover:bg-gray-100 cursor-pointer">Details</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
                <h2 className="font-black text-lg text-[#111827] border-b border-gray-200 pb-3">Paid invoices</h2>
                {invoiceRows.length === 0 ? (
                  <p className="text-sm text-gray-700 py-6 text-center">No paid invoices yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-gray-700 uppercase tracking-wide">
                        <tr className="border-b border-gray-200"><th className="py-2 pr-4">Paid on</th><th className="py-2 pr-4">Outlet</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Invoice</th><th className="py-2">Payment id</th></tr>
                      </thead>
                      <tbody>
                        {invoiceRows.map((r) => (
                          <tr key={r.id} className="border-b border-gray-100">
                            <td className="py-2 pr-4 whitespace-nowrap">{r.event_at ? new Date(r.event_at).toLocaleString('en-IN') : '—'}</td>
                            <td className="py-2 pr-4">{nameOf(r.owner_uid)}</td>
                            <td className="py-2 pr-4 font-bold">{money(Number(r.amount_paid) || 0)}</td>
                            <td className="py-2 pr-4">{r.invoice_url ? <a href={r.invoice_url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#2563EB] hover:underline">{r.invoice_number || 'View'}</a> : '—'}</td>
                            <td className="py-2 font-mono text-xs text-gray-700">{r.payment_id || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* TAB 5: DATA EXPORT */}
        {activeTab === 'export' && (
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-gray-200 pb-3">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <h2 className="font-black text-lg text-[#111827]">Platform Outlets CSV & JSON Data Export</h2>
            </div>

            <p className="text-xs text-gray-700 font-semibold">
              Download complete master registry of all connected restaurant outlets including owner names, email addresses, phone contacts, sales revenue totals, and creation dates.
            </p>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition-colors flex items-center space-x-2 cursor-pointer shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Outlets Master CSV File</span>
            </button>
          </div>
        )}

      </main>

      {/* INSPECT OUTLET MODAL WITH DEEP WORKSPACE METRICS & DATA ACTIONS */}
      {inspectOutlet && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white/80 backdrop-blur-sm p-3 sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) setInspectOutlet(null); }}>
          <div className="mx-auto my-2 bg-white border border-gray-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 relative text-xs">
            
            <button
              onClick={() => setInspectOutlet(null)}
              className="absolute top-4 right-4 p-1.5 text-gray-600 hover:text-gray-700 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 border-b border-gray-200 pb-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 border border-red-200 text-[#DC2626] flex items-center justify-center font-black text-sm">
                {inspectOutlet.restaurant_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="text-base font-black text-[#111827]">{inspectOutlet.restaurant_name}</h3>
                <p className="text-xs text-gray-700 font-mono">UID: {inspectOutlet.uid}</p>
              </div>
            </div>

            {/* Deep Workspace Metrics Cards */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl space-y-0.5">
                <p className="text-xs font-extrabold uppercase text-blue-700">Gross Sales</p>
                <p className="text-base font-black text-blue-900">₹{(inspectOutlet.total_revenue || 0).toFixed(2)}</p>
              </div>
              <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-0.5">
                <p className="text-xs font-extrabold uppercase text-emerald-700">Orders Processed</p>
                <p className="text-base font-black text-emerald-900">{inspectOutlet.orders_count || 0} Bills</p>
              </div>
            </div>

            <div className="space-y-2 text-gray-700 font-medium">
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-700">Owner Name:</span>
                <span className="font-extrabold text-gray-900">{inspectOutlet.owner_name}</span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-700">Email Address:</span>
                <span className="font-extrabold text-blue-600">{inspectOutlet.email || 'No email on file'}</span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-700">Phone Contact:</span>
                <span className="font-extrabold text-gray-900">{inspectOutlet.phone || 'N/A'}</span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-700">Current Plan & Limit:</span>
                <span className="font-black text-[#111827] uppercase">
                  {inspectOutlet.plan || 'free_trial'} (Cap: {inspectOutlet.menu_limit || 15} dishes)
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-700">Account Access Status:</span>
                <button
                  type="button"
                  onClick={() => handleToggleFreezeAccount(inspectOutlet.uid)}
                  className={`px-2.5 py-0.5 rounded-md font-extrabold text-xs uppercase cursor-pointer border transition-colors ${
                    inspectOutlet.is_frozen
                      ? 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200'
                      : 'bg-emerald-100 text-emerald-700 border-emerald-300 hover:bg-emerald-200'
                  }`}
                >
                  {inspectOutlet.is_frozen ? '🔒 Account Frozen (Click to Unlock)' : '🟢 Active Access (Click to Freeze)'}
                </button>
              </div>

              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 font-semibold">Account control:</span>
                  <span className={`px-2 py-0.5 rounded-md text-xs font-extrabold uppercase ${inspectOutlet.account_status && inspectOutlet.account_status !== 'active' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{inspectOutlet.account_status || 'active'}</span>
                </div>
                <p className="text-xs text-gray-600">Kick permanently deletes the outlet and all its records (you type its name to confirm). Pause stops the workspace and staff sign-in, data kept. Ban stops sign-in, data kept. Lock stops sign-in and all outlet access, data kept. Restore turns it back on.</p>
                <input value={accountReason} onChange={(e) => setAccountReason(e.target.value)} placeholder="Reason (saved in the audit log)" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <button type="button" disabled={accountBusy} onClick={() => requestAccountControl('kick')} className="rounded-lg border border-red-500 bg-white px-2 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer">Kick (delete)</button>
                  <button type="button" disabled={accountBusy} onClick={() => requestAccountControl('pause')} className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer">Pause</button>
                  <button type="button" disabled={accountBusy} onClick={() => requestAccountControl('ban')} className="rounded-lg border border-red-300 bg-red-50 px-2 py-2 text-xs font-bold text-red-800 hover:bg-red-100 disabled:opacity-50 cursor-pointer">Ban</button>
                  <button type="button" disabled={accountBusy} onClick={() => requestAccountControl('lock')} className="rounded-lg border border-red-500 bg-red-600 px-2 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer">Lock</button>
                  <button type="button" disabled={accountBusy} onClick={() => requestAccountControl('restore')} className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer">Restore</button>
                </div>
              </div>
            </div>

            {/* BILLING: the real plan and dates, and audited overrides */}
            {(() => {
              const v = accessFor(inspectOutlet, new Date());
              const cell = (label: string, value: string) => (
                <div className="rounded-xl bg-white border border-gray-200 px-2.5 py-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-700">{label}</p>
                  <p className="text-xs font-semibold text-gray-900">{value}</p>
                </div>
              );
              return (
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
                  <p className="font-black text-gray-900 text-xs uppercase tracking-wider flex items-center space-x-1">
                    <Award className="w-3.5 h-3.5 text-blue-600 inline" />
                    <span>Billing &amp; Trial</span>
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {cell('Plan', v.planName)}
                    {cell('Days left', v.state === 'locked' ? 'None' : v.daysLeft !== null ? String(v.daysLeft) : '—')}
                    {cell('Trial started', v.trialStart ? fmtDate(v.trialStart) : '—')}
                    {cell('Trial ends', v.trialEnd ? fmtDate(v.trialEnd) : '—')}
                    {cell('Subscription started', v.subscriptionStart ? fmtDate(v.subscriptionStart) : '—')}
                    {cell('Current period ends', v.periodEnd ? fmtDate(v.periodEnd) : '—')}
                    {cell('Payment', PAYMENT_LABEL[paymentStatusFor(inspectOutlet)])}
                    {cell('Plan price', planPrice(inspectOutlet.razorpay_plan, inspectOutlet.subscription_source, inspectOutlet.subscription_status))}
                    {cell('Last payment', inspectOutlet.last_paid_at ? fmtDate(new Date(inspectOutlet.last_paid_at)) : 'No payment yet')}
                    {cell('Total paid via Razorpay', `₹${((inspectOutlet.paid_total_paise || 0) / 100).toLocaleString('en-IN')}`)}
                    {cell('Trial extended by', `${inspectOutlet.trial_extended_days || 0} days`)}
                  </div>
                  <p className="text-xs text-gray-700">{v.statusLine}</p>

                  <input
                    value={billingReason}
                    onChange={(e) => setBillingReason(e.target.value)}
                    placeholder="Reason for this change (required, saved in the audit log)"
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-900 focus:outline-none focus:border-[#2563EB]"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <button type="button" disabled={billingBusy || !inspectOutlet.razorpay_subscription_id} onClick={() => syncFromRazorpay(inspectOutlet.uid)} className="px-2.5 py-1.5 bg-[#2563EB] text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 cursor-pointer">Sync from Razorpay</button>
                    <label className="flex items-center gap-1.5 text-gray-700">
                      Days
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={billingDays}
                        onChange={(e) => setBillingDays(Math.min(365, Math.max(1, Number(e.target.value) || 1)))}
                        className="w-16 px-2 py-1 bg-white border border-gray-300 rounded-lg text-xs"
                      />
                    </label>
                    <button type="button" disabled={billingBusy} onClick={() => runBilling({ action: 'extend_trial', days: billingDays })} className="px-2.5 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 cursor-pointer">Extend trial</button>
                    <button type="button" disabled={billingBusy} onClick={() => runBilling({ action: 'extend_paid', days: billingDays })} className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-60 cursor-pointer">Extend paid period</button>
                    <button type="button" disabled={billingBusy} onClick={() => runBilling({ action: 'grant_paid', period: 'monthly' })} className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-800 rounded-lg hover:bg-gray-100 disabled:opacity-60 cursor-pointer">Grant monthly</button>
                    <button type="button" disabled={billingBusy} onClick={() => runBilling({ action: 'grant_paid', period: 'yearly' })} className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-800 rounded-lg hover:bg-gray-100 disabled:opacity-60 cursor-pointer">Grant yearly</button>
                    <button type="button" disabled={billingBusy} onClick={() => runBilling({ action: 'lock' })} className="px-2.5 py-1.5 bg-red-50 border border-red-200 text-red-700 rounded-lg hover:bg-red-100 disabled:opacity-60 cursor-pointer">Lock now</button>
                  </div>
                </div>
              );
            })()}

            {/* COMPLETE ACCOUNT DATA: every field stored for this outlet */}
            <div className="p-3 bg-white border border-gray-200 rounded-2xl space-y-2">
              <p className="font-black text-gray-900 text-xs uppercase tracking-wider">Complete account data</p>
              <div className="max-h-72 overflow-y-auto">
                {Object.entries(inspectOutlet.raw || {}).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => (
                  <div key={k} className="flex gap-2 border-b border-gray-100 py-1 text-xs">
                    <span className="w-48 shrink-0 font-bold text-gray-600">{k}</span>
                    <span className="break-all text-gray-900">{formatRaw(v)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Remote Data Management Actions */}

            <div className="pt-2 space-y-2">
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => handleDownloadOutletJSON(inspectOutlet)}
                  className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl text-xs transition-colors flex items-center space-x-1 cursor-pointer"
                >
                  <FileJson className="w-4 h-4 text-emerald-600" />
                  <span>Backup JSON</span>
                </button>
              </div>

              <div className="flex justify-between items-center pt-1 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => handleWipeOutletData(inspectOutlet)}
                  className="text-red-600 hover:text-red-800 font-bold text-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 inline" />
                  <span>Permanently Delete Sales Data</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectOutlet(null)}
                  className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {accountDialog && inspectOutlet && (() => {
        const { action, typed } = accountDialog;
        const name = inspectOutlet.restaurant_name || inspectOutlet.uid;
        const isKick = action === 'kick';
        const canConfirm = !isKick || typed.trim().toLowerCase() === name.trim().toLowerCase();
        const copy: Record<string, string> = {
          kick: `This permanently deletes "${name}" and all of its records. It cannot be undone. Type the outlet name to confirm.`,
          pause: `Pause "${name}"? Its workspace and staff sign-in stop. Data is kept.`,
          ban: `Ban "${name}"? It cannot sign in. Data is kept.`,
          lock: `Lock "${name}"? It cannot sign in or use any outlet data. Data is kept.`,
          restore: `Restore "${name}"? It works normally again.`,
        };
        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
            <div role="dialog" aria-modal="true" aria-labelledby="account-dialog-title" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
              <h2 id="account-dialog-title" className="text-base font-black text-gray-900">{action.charAt(0).toUpperCase() + action.slice(1)} outlet</h2>
              <p className="text-sm text-gray-700">{copy[action]}</p>
              {isKick && (
                <input autoFocus aria-label="Outlet name" value={typed} placeholder={name} onChange={(e) => setAccountDialog({ action, typed: e.target.value })} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              )}
              <div className="flex justify-end gap-3 pt-1">
                <button type="button" onClick={() => setAccountDialog(null)} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Cancel</button>
                <button type="button" disabled={!canConfirm || accountBusy} onClick={() => { const a = accountDialog.action; const t = accountDialog.typed; setAccountDialog(null); runAccountControl(a, t); }} className={`rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-40 cursor-pointer ${isKick ? 'bg-red-600 hover:bg-red-700' : 'bg-[#2563EB] hover:bg-blue-700'}`}>{isKick ? 'Delete permanently' : `Confirm ${action}`}</button>
              </div>
            </div>
          </div>
        );
      })()}

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}

    </div>
  );
}
