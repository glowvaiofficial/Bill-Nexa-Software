"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { usePathname, useRouter } from 'next/navigation';
import { useAppState } from '@/lib/store';
import { db, doc, onSnapshot } from '@/lib/firebase';
import { sendHeartbeat } from '@/lib/platform';
import { Megaphone, Lock } from 'lucide-react';
import { StaffLock } from '@/components/staff/StaffLock';
import { canOpen, ROLE_LABEL } from '@/lib/staff';
import { accessFor, paymentStatusFor } from '@/lib/billingAccess';
import { checkPaymentStatus } from '@/lib/checkout';
import { BillingGate } from '@/components/billing/Billing';
import { missingOutletDetails } from '@/lib/outletProfile';
import { accountStatusOf, STATUS_MESSAGE, AccountStatus } from '@/lib/accountStatusCore';

// Public or Standalone routes that do not require a signed-in session.
const PUBLIC_ROUTES = ['/', '/login', '/register', '/forgot-password', '/features', '/printing', '/pricing', '/about', '/industries', '/faq', '/security', '/how-it-works', '/integrations', '/blog', '/careers', '/privacy', '/terms', '/refund-policy', '/demo', '/hardware', '/help'];
const PUBLIC_PREFIXES = ['/receipt', '/admin2006', '/table/', '/contact', '/staff/', '/order/', '/industries/', '/features/', '/blog/', '/help/'];

function isPublicPath(pathname: string | null): boolean {
  if (!pathname) return false;
  if (PUBLIC_ROUTES.includes(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [broadcast, setBroadcast] = useState<{ message: string; at: string } | null>(null);
  const [dismissedAt, setDismissedAt] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, userProfile, isAuthLoading, staffList, activeStaff, signOutStaff, dataOwnerId } = useAppState();
  // Owner-role staff profiles are the owner. Only a real staff login (cashier, waiter, kitchen, manager) is "staff" for billing.
  const billingStaff = !!activeStaff && activeStaff.role !== 'owner';

  const isPublicRoute = isPublicPath(pathname);

  // Client-side route guard. The real enforcement is Firestore security rules (unauthenticated
  // requests get no data regardless), but this keeps signed-out visitors out of the dashboard UI.
  //
  // Firebase's first onAuthStateChanged callback on a fresh page load can legitimately report
  // null for a moment before it finishes reading the persisted session back from IndexedDB —
  // this is a known Firebase SDK timing characteristic, not a bug in isAuthLoading's own logic.
  // A hard reload or a direct link to any page other than /dashboard used to land here during
  // that window, get bounced to /login, and then /login's own "already signed in" redirect sent
  // every one of those bounces to the same hardcoded /dashboard — so a reload on Menu Management
  // (or any other page) silently dumped the user on the Dashboard instead, with nothing telling
  // them the page they were looking at had changed. The intended destination is preserved here
  // so /login can send them back to where they actually were instead of always /dashboard.
  useEffect(() => {
    if (!isAuthLoading && !currentUser && !isPublicRoute) {
      router.replace(`/login?next=${encodeURIComponent(pathname || '/dashboard')}`);
    }
  }, [isAuthLoading, currentUser, isPublicRoute, pathname, router]);

  // A brand-new owner's profile is created with an empty restaurant_name (see lib/store.tsx).
  // That emptiness is the signal that onboarding has not been completed yet. Staff accounts and
  // the platform's own super admin accounts are not restaurants and never see this screen.
  // Owners must complete every required outlet detail (name, their name, mobile, address, type)
  // before anything else opens. Staff and the platform super admin are not restaurant owners.
  const needsOnboarding = !!currentUser && !activeStaff && !!userProfile && !userProfile.is_super_admin && missingOutletDetails(userProfile).length > 0;

  // Billing: the trial runs from registration. The server starts it (or moves an older trial back to
  // the registration date) the first time an owner opens the workspace in this session.
  const trialSynced = useRef<string | null>(null);
  useEffect(() => {
    if (isAuthLoading || !currentUser || billingStaff || !userProfile || userProfile.is_super_admin) return;
    if (trialSynced.current === currentUser.uid) return;
    trialSynced.current = currentUser.uid;
    currentUser
      .getIdToken()
      .then((token) => fetch('/api/billing/ensure-trial', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }))
      .catch(() => {});
  }, [isAuthLoading, currentUser, billingStaff, userProfile]);

  // A payment that was started but not yet confirmed: check Razorpay once when the owner opens the app.
  // If it has been paid, send them to the Billing plan, which then takes them into the software.
  const paymentChecked = useRef(false);
  useEffect(() => {
    if (isAuthLoading || !currentUser || billingStaff || !userProfile || userProfile.is_super_admin) return;
    if (paymentStatusFor(userProfile) !== 'pending' || paymentChecked.current) return;
    paymentChecked.current = true;
    checkPaymentStatus()
      .then((result) => {
        if (result.paid_invoices > 0 && pathname !== '/billing') router.replace('/billing?paid=1');
      })
      .catch(() => {});
  }, [isAuthLoading, currentUser, billingStaff, userProfile, pathname, router]);

  // The clock behind the trial countdown and the pop-up: re-checked every minute so the workspace
  // closes the moment the trial ends, without a reload.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const billingLocked = !!currentUser && !!userProfile && !userProfile.is_super_admin && !needsOnboarding && accessFor(userProfile, new Date(clock)).state === 'locked';

  useEffect(() => {
    if (isAuthLoading || !currentUser || isPublicRoute) return;
    if (needsOnboarding && pathname !== '/onboarding') {
      router.replace('/onboarding');
    } else if (!needsOnboarding && userProfile && pathname === '/onboarding' && !(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('edit') === '1')) {
      // Complete owners are sent to the workspace, except when they open setup on purpose to edit it (?edit=1).
      router.replace('/dashboard');
    }
  }, [isAuthLoading, currentUser, isPublicRoute, needsOnboarding, userProfile, pathname, router]);

  // Presence: an outlet counts as online while its app sends a heartbeat.
  useEffect(() => {
    if (!dataOwnerId) return;
    sendHeartbeat(dataOwnerId);
    const id = setInterval(() => sendHeartbeat(dataOwnerId), 2 * 60 * 1000);
    return () => clearInterval(id);
  }, [dataOwnerId]);

  // Platform broadcast published by the super admin.
  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(doc(db, 'system', 'broadcast'), (snap) => {
      if (snap.exists() && snap.data().message) {
        setBroadcast({ message: snap.data().message, at: snap.data().at || '' });
      } else {
        setBroadcast(null);
      }
    }, () => setBroadcast(null));
    return () => unsub();
  }, [dataOwnerId]);

  if (isPublicRoute) {
    return <main className="min-h-screen bg-white font-sans">{children}</main>;
  }

  // Signed in, but the outlet profile has not been confirmed by the server yet. Until it has, nothing
  // else can be decided (setup first, or the workspace), so show only the spinner. Without this, the
  // workspace (dashboard) rendered for a moment before the setup redirect could run.
  if (isAuthLoading || !currentUser || !userProfile) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  // Account lock: a super admin freezes an outlet from /admin2006, and the outlet's app stops here.
  if (userProfile?.is_frozen && !userProfile?.is_super_admin) {
    return (
      <div className="min-h-screen bg-[#F3EEE4] flex items-center justify-center p-6 font-sans text-[#17130F]">
        <div className="max-w-md w-full bg-white rounded-3xl border border-black/10 p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center"><Lock className="w-6 h-6" /></div>
          <h1 className="font-display text-3xl">Account on hold</h1>
          <p className="text-sm text-gray-600 leading-relaxed">This outlet&rsquo;s access is paused. Call Vyapar Deepam on <a href="tel:+919912799855" className="font-bold text-[#DC2626]">+91 99127 99855</a> to restore it.</p>
        </div>
      </div>
    );
  }

  // Account status set by a super admin (paused, banned or locked): the outlet's app stops here with the reason.
  if (accountStatusOf(userProfile) !== 'active' && !userProfile?.is_super_admin) {
    const status = accountStatusOf(userProfile) as Exclude<AccountStatus, 'active'>;
    return (
      <div className="min-h-screen bg-[#F3EEE4] flex items-center justify-center p-6 font-sans text-[#17130F]">
        <div className="max-w-md w-full bg-white rounded-3xl border border-black/10 p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center"><Lock className="w-6 h-6" /></div>
          <h1 className="font-display text-3xl">Account {status}</h1>
          <p className="text-sm text-gray-600 leading-relaxed">{STATUS_MESSAGE[status]}</p>
          <p className="text-sm text-gray-600">Call Vyapar Deepam on <a href="tel:+919912799855" className="font-bold text-[#DC2626]">+91 99127 99855</a>.</p>
        </div>
      </div>
    );
  }

  // The onboarding screen itself: full-screen, no sidebar, nothing else to navigate to yet.
  if (pathname === '/onboarding') {
    const editingSetup = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('edit') === '1';
    if (needsOnboarding || editingSetup) {
      return <main className="min-h-screen bg-white font-sans">{children}</main>;
    }
    // Already set up and landed here directly: the redirect effect above sends them to the
    // dashboard; show the spinner for that one tick instead of flashing the onboarding form.
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  if (staffList.length > 0 && !activeStaff) {
    return <StaffLock />;
  }

  if (activeStaff && !canOpen(activeStaff.role, pathname || '/')) {
    return (
      <div className="min-h-screen bg-[#F3EEE4] flex items-center justify-center p-6 font-sans text-[#17130F]">
        <div className="max-w-md w-full rounded-3xl border border-black/10 bg-white p-8 text-center space-y-4">
          <h1 className="font-display text-3xl">Not open to your role</h1>
          <p className="text-sm text-gray-600">{ROLE_LABEL[activeStaff.role]} accounts can&rsquo;t open this page. Ask the manager for access.</p>
          <div className="flex justify-center gap-4 text-sm">
            <a href="/place-order" className="font-bold text-[#C8102E]">Go to POS</a>
            <button type="button" onClick={signOutStaff} className="font-bold text-gray-600">Switch staff</button>
          </div>
        </div>
      </div>
    );
  }

  const showBroadcast = broadcast && broadcast.at !== dismissedAt;

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row font-sans text-[#111827]">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="flex-1 flex flex-col min-w-0 bg-white min-h-screen">
        <Header onMenuClick={() => setMobileOpen(true)} />
        {showBroadcast && (
          <div className="flex items-center gap-3 bg-[#C8102E] text-white px-5 py-3 text-sm">
            <Megaphone className="w-4 h-4 shrink-0 text-white" />
            <span className="flex-1">{broadcast!.message}</span>
            <button type="button" onClick={() => setDismissedAt(broadcast!.at)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
          </div>
        )}
        <main className={`flex-1 bg-white overflow-y-auto ${pathname === '/place-order' ? 'p-2 sm:p-3 lg:p-4' : 'p-4 md:p-6 lg:p-8'}`}>
          {children}
        </main>
      </div>
      {billingLocked && !isPublicRoute && <BillingGate staff={billingStaff} />}
    </div>
  );
};
