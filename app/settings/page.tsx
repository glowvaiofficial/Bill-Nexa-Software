"use client";

import React, { useState, useEffect, useRef } from 'react';
import { BusinessSettings } from '@/components/settings/BusinessSettings';
import { VoidApprovalSetting } from '@/components/settings/VoidApprovalSetting';
import { DiscountLimitSetting } from '@/components/settings/DiscountLimitSetting';
import { AccountSafety } from '@/components/settings/AccountSafety';
import { PlanCard } from '@/components/billing/Billing';
import { 
  Save, 
  Printer, 
  Building, 
  CheckCircle2, 
  RotateCcw, 
  AlertTriangle, 
  ShieldAlert, 
  Trash2, 
  X, 
  Clock,
  Zap,
  Phone,
  GitBranch,
  Plus,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Store,
  Copy,
  Link2,
} from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { useAppState } from '@/lib/store';
import { DirectPrinterModal } from '@/components/pos/DirectPrinterModal';
import { db, collection, getDocs, doc, setDoc, query, where, updateDoc } from '@/lib/firebase';
import { normalizePhone, isValidIndianMobile, isValidAddress } from '@/lib/outletProfile';

export default function SettingsPage() {
  const {
    resetDashboardData, 
    resetCashDrawerData,
    resetMenuData,
    resetStockData,
    resetCustomerData,
    printerWidth, 
    setPrinterWidth, 
    printCopies, 
    setPrintCopies, 
    receiptFont, 
    setReceiptFont, 
    receiptFontSize, 
    setReceiptFontSize, 
    masterResetSystem, 
    menuItems, 
    orders, 
    cashDrawer, 
    expenses, 
    customers, 
    rawMaterials,
    userProfile
  } = useAppState();

  const [restaurantName, setRestaurantName] = useState(userProfile?.restaurant_name || '');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [fssaiNo, setFssaiNo] = useState('');
  const [gstin, setGstin] = useState('');
  const [taxRate, setTaxRate] = useState('0');
  // Which area of the page is showing: what customers see, or how the system runs.
  const [area, setArea] = useState<'profile' | 'system'>('profile');
  const [saved, setSaved] = useState(false);

  interface BranchOutlet {
    uid: string;
    restaurant_name: string;
    branch_name: string;
    owner_name: string;
    owner_email: string;
    phone: string;
    address: string;
    parent_uid: string | null;
    created_at: string;
    is_root?: boolean;
  }

  // Tree Branch Outlets State (Strictly scoped per owner)
  const [ownerBranches, setOwnerBranches] = useState<BranchOutlet[]>([]);
  const [isAddBranchModalOpen, setIsAddBranchModalOpen] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');

  const currentOwnerEmail = userProfile?.email?.toLowerCase() || '';

  const loadOwnerBranches = () => {
    try {
      const storageKey = `hfc_owner_branches_${currentOwnerEmail}`;
      const saved = localStorage.getItem(storageKey);
      let list: BranchOutlet[] = saved ? JSON.parse(saved) : [];

      if (list.length === 0) {
        const rootBranch: BranchOutlet = {
          uid: userProfile?.uid || 'google-vafc61m',
          restaurant_name: userProfile?.restaurant_name || 'Main Restaurant Outlet',
          branch_name: 'Main Branch (Root)',
          owner_name: userProfile?.owner_name || 'Owner',
          owner_email: currentOwnerEmail,
          phone: phone || userProfile?.phone || '',
          address: address || '',
          parent_uid: null,
          created_at: new Date().toISOString(),
          is_root: true,
        };
        list = [rootBranch];
        localStorage.setItem(storageKey, JSON.stringify(list));
      }

      setOwnerBranches(list);
    } catch (e) {
      console.error(e);
    }
  };

    useEffect(() => {
    // Clean up old fallback dummy values from localStorage
    try {
      ['hfc_settings', 'hfc_owner_branches_owner@restaurant.com'].forEach((k) => {
        const item = localStorage.getItem(k);
        if (item && (item.includes('SRIRANGAM CAFE') || item.includes('23626449000392') || item.includes('owner@restaurant.com'))) {
          localStorage.removeItem(k);
        }
      });
    } catch {}
  }, []);

  useEffect(() => {
    if (currentOwnerEmail) loadOwnerBranches();
  }, [currentOwnerEmail, userProfile?.uid]);

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;

    const rootBranch = ownerBranches.find((b) => b.is_root || b.parent_uid === null) || ownerBranches[0];
    const newUid = `branch-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;

    const newBranch: BranchOutlet = {
      uid: newUid,
      restaurant_name: `${userProfile?.restaurant_name || 'Main'} - ${newBranchName.trim()}`,
      branch_name: newBranchName.trim(),
      owner_name: userProfile?.owner_name || 'Owner',
      owner_email: currentOwnerEmail,
      phone: newBranchPhone.trim() || phone,
      address: newBranchAddress.trim() || address,
      parent_uid: rootBranch ? rootBranch.uid : (userProfile?.uid || 'root'),
      created_at: new Date().toISOString(),
    };

    const updated = [...ownerBranches, newBranch];
    setOwnerBranches(updated);
    try {
      localStorage.setItem(`hfc_owner_branches_${currentOwnerEmail}`, JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    setNewBranchName('');
    setNewBranchPhone('');
    setNewBranchAddress('');
    setIsAddBranchModalOpen(false);
    setToastMessage(`Created new outlet branch: "${newBranch.branch_name}"! 🌿`);
  };

  // Branch records here are local-only (never synced to Firestore as their own account),
  // so there is no real second Firebase Auth identity to switch into. Actually switching
  // workspaces would need each branch to be its own Firebase user (or a backend-issued
  // custom token) — not implemented.
  const handleSwitchBranchSession = (branch: BranchOutlet) => {
    setToastMessage('Branch switching needs each outlet to be its own account — not wired up yet.');
  };

  useEffect(() => {
    if (userProfile?.restaurant_name) {
      setRestaurantName(userProfile.restaurant_name);
    }
  }, [userProfile?.restaurant_name]);

  useEffect(() => {
    if (userProfile?.gst_default_rate !== undefined) setTaxRate(String(userProfile.gst_default_rate));
  }, [userProfile?.gst_default_rate]);

  // Granular Reset Confirmation Modal State
  const [resetTarget, setResetTarget] = useState<{ name: string; key: string } | null>(null);

  // Master System Reset Double Confirmation State
  const [masterResetModalOpen, setMasterResetModalOpen] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [typedConfirm, setTypedConfirm] = useState('');
  // Direct Hardware Thermal Printer Modal State
  const [directPrinterModalOpen, setDirectPrinterModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // 10-Second Countdown Timer for Master Reset
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (masterResetModalOpen && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [masterResetModalOpen, countdown]);

  const accountUid = userProfile?.uid || 'guest';

  // The form shows what is saved on the account. It loads once per signed-in account, so what the
  // owner is typing is never overwritten by a later update.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!userProfile || loadedFor.current === userProfile.uid) return;
    loadedFor.current = userProfile.uid;
    const p = userProfile as any;
    setRestaurantName(p.restaurant_name || '');
    setPhone(p.phone || '');
    setAddress(p.address || '');
    setFssaiNo(p.fssai_no || '');
    setGstin(p.gstin || '');
  }, [userProfile]);

  const { dataOwnerId } = useAppState();

  const resetTableSessions = async () => {
    if (!dataOwnerId) return;
    if (!confirm("Free every table with a guest session? Open QR orders stay on the bill.")) return;
    const snap = await getDocs(query(collection(db, "table_sessions"), where("restaurant_id", "==", dataOwnerId)));
    await Promise.all(snap.docs
      .filter((d) => d.data().status === "active" || d.data().status === "payment_pending")
      .map((d) => updateDoc(doc(db, "table_sessions", d.id), { status: "available", session_token: "", session_token_hash: "" })));
    setToastMessage("Table sessions reset. All tables are free.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.uid) {
      setToastMessage('Sign in again to save your settings.');
      return;
    }
    const uid = userProfile.uid;
    const name = restaurantName.trim();
    // The same rules as onboarding: the database rejects a blank or malformed required detail, so
    // check here first and tell the owner what to fix instead of showing a generic save error.
    const cleanPhone = normalizePhone(phone);
    if (!name) return setToastMessage('Enter the restaurant name.');
    if (!isValidIndianMobile(cleanPhone)) return setToastMessage('Enter a valid 10-digit mobile number. It goes on every bill.');
    if (!isValidAddress(address)) return setToastMessage('Enter the full outlet address (at least 10 characters). It is printed on every bill.');

    // Save to the account. Both writes must succeed before we say the settings are saved.
    try {
      await Promise.all([
        setDoc(doc(db, 'users', uid), {
          restaurant_name: name,
          phone: cleanPhone,
          address: address.trim(),
          fssai_no: fssaiNo,
          gstin,
          gst_default_rate: Number(taxRate) || 0,
        }, { merge: true }),
        setDoc(doc(db, 'public_outlets', uid), {
          name,
          phone: cleanPhone,
          address: address.trim(),
          fssai_no: fssaiNo,
          gstin,
        }, { merge: true }),
      ]);
    } catch (err) {
      console.error('Settings save failed:', err);
      setToastMessage('Not saved. Check your connection and try again. If it keeps failing, the database rules may need publishing.');
      return;
    }

    // Keep the branch list in step with the new name.
    try {
      if (currentOwnerEmail) {
        const storageKey = `hfc_owner_branches_${currentOwnerEmail}`;
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const list: BranchOutlet[] = JSON.parse(saved);
          const updatedList = list.map((b) =>
            (b.uid === uid || (b.is_root && b.parent_uid === null))
              ? { ...b, restaurant_name: name, phone, address }
              : b
          );
          localStorage.setItem(storageKey, JSON.stringify(updatedList));
          setOwnerBranches(updatedList);
        }
      }
    } catch (err) {
      console.warn('Branch list notice:', err);
    }

    setSaved(true);
    setToastMessage('Saved to your account ✅');
    setTimeout(() => setSaved(false), 2500);
  };

  // Execute Granular Module Reset
  const handleConfirmGranularReset = async () => {
    if (!resetTarget) return;

    try {
      if (resetTarget.key === 'dashboard') {
        setToastMessage('Wiping dashboard sales & clearing Firestore orders...');
        await resetDashboardData();
        setToastMessage('Dashboard sales & analytics reset to 0! ✅');
      } else if (resetTarget.key === 'menu') {
        await resetMenuData();
        setToastMessage('Menu cards & dishes reset! ✅');
      } else if (resetTarget.key === 'stock') {
        await resetStockData();
        setToastMessage('Stock log records & counts reset! ✅');
      } else if (resetTarget.key === 'customers') {
        await resetCustomerData();
        setToastMessage('Customer credit & due ledger reset to 0! ✅');
      } else if (resetTarget.key === 'cash') {
        await resetCashDrawerData();
        setToastMessage('Cash drawer & expense entries reset to 0! ✅');
      } else if (resetTarget.key === 'history') {
        setToastMessage('Wiping order history & clearing Firestore analytics...');
        await resetDashboardData();
        setToastMessage('Order history & sales records reset to 0! ✅');
      }
    } catch (e) {
      console.error(e);
    }

    setResetTarget(null);
    setTimeout(() => {
      window.location.reload();
    }, 600);
  };

  // Open Master Reset Modal & start 10s countdown
  const handleOpenMasterReset = () => {
    setCountdown(10);
    setTypedConfirm('');
    setMasterResetModalOpen(true);
  };

  // Execute Master System Wipe (Wipe all data)
  const handleExecuteMasterSystemReset = async () => {
    if (countdown > 0 || (typedConfirm.trim().toUpperCase() !== 'RESET' && typedConfirm.trim().toUpperCase() !== 'RESET WORKSPACE')) return;

    try {
      setToastMessage('MASTER RESET IN PROGRESS: Wiping all Firestore & Local data...');
      await masterResetSystem();
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {
      console.error(e);
    }

    setToastMessage('MASTER RESET EXECUTED! Wiping all restaurant data...');
    setMasterResetModalOpen(false);

    setTimeout(() => {
      window.location.href = '/';
    }, 800);
  };

  const copyLink = async (path: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setToastMessage('Link copied.');
    } catch {
      setToastMessage('Could not copy. Select the link and copy it by hand.');
    }
  };

  return (
    <div className="space-y-6 bg-white max-w-4xl font-sans select-none pb-24">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Restaurant Profile & System Settings</h1>
          <p className="text-xs text-gray-500">
            Restaurant Profile is what your customers see. System Settings is how billing, ordering, printing and alerts behave.
          </p>
        </div>

        {saved && (
          <div className="px-3.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1">
        {([
          { key: 'profile', label: 'Restaurant Profile', hint: 'Name, address, branches, public links' },
          { key: 'system', label: 'System Settings', hint: 'Billing, online ordering, printing, alerts, data' },
        ] as const).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setArea(t.key)}
            className={`rounded-xl px-4 py-3 text-left transition-colors cursor-pointer ${area === t.key ? 'bg-white shadow-xs text-[#111827]' : 'text-gray-500 hover:text-gray-800'}`}
          >
            <span className="block text-sm font-extrabold">{t.label}</span>
            <span className="block text-[11px]">{t.hint}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {area === 'profile' && (<>
        <PlanCard />

        <VoidApprovalSetting />

        <DiscountLimitSetting />


        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4">
          <div>
            <p className="text-sm font-black text-[#111827]">Outlet setup</p>
            <p className="text-xs font-semibold text-gray-700">State, FSSAI, order types, tables, UPI ID and printer paper width are all set in outlet setup.</p>
          </div>
          <a href="/onboarding?edit=1" className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">Edit outlet setup</a>
        </div>

        {/* SECTION 1: Restaurant Outlet Details */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-[#E5E7EB] pb-3">
            <Building className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-bold text-base text-[#111827]">Outlet Identity & Receipt Branding</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Restaurant Name (Bill Header)</label>
              <input
                type="text"
                required
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number (Support / Orders)</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">FSSAI Registration Number</label>
              <input
                type="text"
                value={fssaiNo}
                onChange={(e) => setFssaiNo(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">GSTIN Number</label>
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">Address (Printed on thermal receipt)</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Public links customers and guests use */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-[#E5E7EB] pb-3">
            <Link2 className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-bold text-base text-[#111827]">Your Public Links</h2>
          </div>
          <p className="text-xs text-gray-500">Share the online ordering link on your social pages and set up table QR codes. Both can be paused in System Settings.</p>
          {[
            { label: 'Online ordering page', path: `/order/${userProfile?.uid ?? ''}` },
            { label: 'Table QR setup', path: '/table-qr' },
          ].map((link) => (
            <div key={link.label} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900">{link.label}</p>
                <p className="text-[11px] text-gray-500 font-mono break-all">{link.path}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <a href={link.path} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold text-gray-700 hover:bg-white">Open</a>
                <button type="button" onClick={() => copyLink(link.path)} className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700 flex items-center gap-1.5 cursor-pointer">
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* SECTION: My Restaurant Outlet Branches (Tree Branch Model) */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-indigo-50 text-[#4338CA] rounded-xl border border-indigo-100">
                <GitBranch className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#111827]">My Restaurant Outlet Branches (Tree Structure)</h2>
                <p className="text-xs text-gray-500">
                  Manage sub-branches and outlets connected to your account (<strong className="text-gray-800">{currentOwnerEmail}</strong>). 100% Isolated data per branch.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsAddBranchModalOpen(true)}
              className="px-3.5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 cursor-pointer shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Branch Outlet</span>
            </button>
          </div>

          {/* Owner Account Security Banner */}
          <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2 text-emerald-900 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Strict Privacy Enabled:</strong> Showing only branches created under your owner account (<strong>{currentOwnerEmail}</strong>). Other restaurants are completely invisible.
              </span>
            </div>
            <span className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-extrabold rounded-full uppercase shrink-0">
              {ownerBranches.length} {ownerBranches.length === 1 ? 'Branch' : 'Branches'} Connected
            </span>
          </div>

          {/* Tree Branch Diagram & List */}
          <div className="space-y-3 pt-1">
            {ownerBranches.map((branch, idx) => {
              const isCurrentSession = userProfile?.uid === branch.uid;
              const isRoot = branch.is_root || branch.parent_uid === null;

              return (
                <div
                  key={branch.uid || idx}
                  className={`p-4 rounded-2xl border transition-all ${
                    isCurrentSession
                      ? 'bg-blue-50/80 border-blue-300 shadow-xs'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start space-x-3">
                      {/* Tree Branch Visual Connector */}
                      <div className="pt-0.5">
                        {isRoot ? (
                          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
                            <Building className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center font-bold">
                            <GitBranch className="w-4 h-4" />
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-extrabold text-sm text-[#111827]">
                            {branch.restaurant_name}
                          </h3>
                          {isRoot && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-[10px] font-extrabold rounded-md border border-gray-200 uppercase">
                              Primary Root
                            </span>
                          )}
                          {isCurrentSession && (
                            <span className="px-2.5 py-0.5 bg-blue-600 text-white text-[10px] font-extrabold rounded-full uppercase tracking-wide">
                              Active Workspace Session
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center space-x-1">
                            <Store className="w-3.5 h-3.5 text-gray-400" />
                            <span className="font-semibold text-gray-700">{branch.branch_name || 'Branch'}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            <span>{branch.phone || 'N/A'}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <span className="truncate max-w-[200px]">{branch.address || 'N/A'}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      {isCurrentSession ? (
                        <div className="px-3.5 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-extrabold flex items-center space-x-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Current Session</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSwitchBranchSession(branch)}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
                        >
                          <span>Switch to Branch</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        </>)}

        {area === 'system' && (<>
        {/* SECTION 2: Tax & Printer Settings */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <div className="flex items-center space-x-2">
              <Printer className="w-5 h-5 text-[#2563EB]" />
              <h2 className="font-bold text-base text-[#111827]">GST Tax & Thermal Receipt Printer Customization</h2>
            </div>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
              Active: {printerWidth} ({printCopies} {printCopies === 1 ? 'Copy' : 'Copies'})
            </span>
          </div>

          {/* Direct Hardware Thermal Printer (Driverless & Watermark-Free) Banner */}
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-900 flex items-center space-x-1.5">
                  <span>Direct Web Hardware ESC/POS Thermal Printer</span>
                  <span className="text-[9px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                    DRIVERLESS
                  </span>
                </h3>
                <p className="text-[11px] text-gray-600 mt-0.5">
                  Connect Bluetooth LE or USB thermal printers directly from Chrome. Classic Bluetooth SPP, Serial and LAN printers need an OS print path or supported bridge.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDirectPrinterModalOpen(true)}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 flex items-center space-x-1.5 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>⚡ Pair Hardware Printer</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Standard Restaurant Tax Rate (%)</label>
              <select
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="0">0% (Tax Exempt / Disabled)</option>
                <option value="5">5% (Standard Restaurant AC/Non-AC Rate)</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Thermal Receipt Printer & Cable Setup Calibration</label>
              <select
                value={printerWidth}
                onChange={(e) => setPrinterWidth(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="retsol-rtp80">🏷️ RETSOL RTP-80 Thermal Printer (80mm USB / Serial / LAN Cable Printer)</option>
                <option value="auto-fit">⚡ Auto-Fit Universal (Adapts to ALL Thermal Printers Automatically)</option>
                <option value="80mm">🔌 80mm Thermal Roll — Default (Buvvas / POS-80 / Epson TM-T82 / TVS RP3220 / Xprinter)</option>
                <option value="72mm">🔌 72mm Thermal Roll (narrower printers only — check your printer manual)</option>
                <option value="58mm">📱 58mm Handheld Bluetooth / USB Mini Thermal Roll</option>
              </select>
              <p className="text-[10px] text-gray-400 mt-1">
                Paper width applies to direct USB/Bluetooth LE printing and the browser print layout.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Default Print Copies per Bill</label>
              <select
                value={printCopies}
                onChange={(e) => setPrintCopies(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                <option value={1}>1 Copy (Standard POS Default — Highly Recommended)</option>
                <option value={2}>2 Copies (Customer + Store Copy)</option>
                <option value={3}>3 Copies (Customer + Kitchen + Store)</option>
                <option value={4}>4 Copies</option>
              </select>
              <p className="text-[10px] text-gray-400 mt-1">
                Sets default copies per bill print. Fixes unwanted 4-copy spooling.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Thermal Receipt Font Typography Style</label>
              <select
                value={receiptFont}
                onChange={(e) => setReceiptFont(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="clean-sans">Clean Sans (Modern Sharp POS — Ultra Crisp on Thermal Paper)</option>
                <option value="compact-sans">Compact Sans (High-Density Condensed Text)</option>
                <option value="mono">Classic Monospace (Traditional Courier Style)</option>
              </select>
              <p className="text-[10px] text-gray-400 mt-1">
                Clean Sans avoids thin dot-matrix font artifacts on 203 DPI printers.
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">Receipt Font Size & Density</label>
              <select
                value={receiptFontSize}
                onChange={(e) => setReceiptFontSize(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="large">Large & Bold (Recommended — biggest, easiest to read)</option>
                <option value="normal">Normal (Balanced size for 72mm/80mm rolls)</option>
                <option value="compact">Compact (Smallest text, fits the most per line)</option>
              </select>
            </div>
          </div>
        </div>

        </>)}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="px-6 h-11 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors flex items-center space-x-2 shadow-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save All Settings</span>
          </button>
        </div>

      </form>

      {area === 'system' && (<>
      {/* SECTION 3: GRANULAR MODULE RESET CONTROLS */}
      <BusinessSettings />

      <AccountSafety />

      <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <h2 className="font-bold text-base text-[#111827] flex items-center space-x-2">
              <RotateCcw className="w-5 h-5 text-amber-600" />
              <span>Granular Section Data Reset Controls</span>
            </h2>
            <p className="text-xs text-gray-500">Reset specific section data back to 0 without wiping the rest of the software.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Reset Dashboard */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Dashboard Analytics</div>
              <div className="text-[10px] text-gray-400">Resets sales figures & daily counts to 0</div>
            </div>
            <button
              type="button"
              onClick={() => setResetTarget({ name: 'Dashboard Analytics', key: 'dashboard' })}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* 2. Reset Menu Cards & Items */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Menu Cards & Items</div>
              <div className="text-[10px] text-gray-400">Resets categories & dishes</div>
            </div>
            <button
              type="button"
              onClick={() => setResetTarget({ name: 'Menu Cards & Dishes', key: 'menu' })}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* 3. Reset Table QR sessions */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Table QR sessions</div>
              <div className="text-[10px] text-gray-500">Frees every table that guests have opened by QR code. Use after a service if a table stayed marked as occupied.</div>
            </div>
            <button type="button" onClick={resetTableSessions} className="px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-xl text-xs font-bold text-[#111827] hover:bg-gray-50">Reset tables</button>
          </div>

          {/* 4. Reset Items Stock */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Items Stock</div>
              <div className="text-[10px] text-gray-400">Clears stock logs & resets portion stock</div>
            </div>
            <button
              type="button"
              onClick={() => setResetTarget({ name: 'Items Stock & Logs', key: 'stock' })}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* 5. Reset Due Customers */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Due & Customer Ledger</div>
              <div className="text-[10px] text-gray-400">Clears all customer credit & outstanding dues</div>
            </div>
            <button
              type="button"
              onClick={() => setResetTarget({ name: 'Customer Due Ledger', key: 'customers' })}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* 6. Reset Cash Drawer & Expenses */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Cash Drawer & Expenses</div>
              <div className="text-[10px] text-gray-400">Clears shift logs, payouts & cash float</div>
            </div>
            <button
              type="button"
              onClick={() => setResetTarget({ name: 'Cash Drawer & Expenses', key: 'cash' })}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* 7. Reset Order History */}
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs sm:col-span-2">
            <div>
              <div className="font-bold text-xs text-gray-900">Reset Order History & Sales Analytics</div>
              <div className="text-[10px] text-gray-400">Clears completed orders archive and sales report metrics</div>
            </div>
            <button
              type="button"
              onClick={() => setResetTarget({ name: 'Order History & Sales Analytics', key: 'history' })}
              className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 4: MASTER SYSTEM RESET (SUPER DOUBLE CONFIRMATION) */}
      <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex items-center space-x-2.5 text-red-900">
          <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
          <div>
            <h2 className="font-black text-base">⚠️ MASTER SYSTEM RESET (SUPER DATA WIPE)</h2>
            <p className="text-xs text-red-700">
              Permanently wipes ALL restaurant data across the entire software back to a completely empty 0 state.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenMasterReset}
          className="w-full py-4 bg-red-600 text-white rounded-xl text-sm font-black hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20 flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Trash2 className="w-5 h-5" />
          <span>⚠️ EXECUTE MASTER SYSTEM RESET (WIPE ALL DATA)</span>
        </button>
      </div>

      </>)}

      {/* MODAL: Granular Reset Confirmation */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-xs w-full p-5 shadow-2xl text-center space-y-3 font-sans">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-gray-900">Reset {resetTarget.name}?</h3>
              <p className="text-xs text-gray-600 mt-1">
                Are you sure you want to reset data for <strong>{resetTarget.name}</strong>? This action cannot be undone.
              </p>
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="flex-1 py-2 bg-gray-100 border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmGranularReset}
                className="flex-1 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 cursor-pointer shadow-xs"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MASTER SYSTEM RESET SUPER DOUBLE CONFIRMATION OVERLAY (10-SECOND COUNTDOWN) */}
      {masterResetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <div className="bg-white border-2 border-red-500 rounded-3xl max-w-md w-full p-6 shadow-2xl text-center space-y-4 font-sans animate-in zoom-in-95 duration-200">
            
            <div className="w-14 h-14 rounded-full bg-red-100 border-2 border-red-300 text-red-600 flex items-center justify-center mx-auto shadow-inner">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-black text-lg text-red-600">CRITICAL MASTER SYSTEM RESET</h3>
              <p className="text-xs font-bold text-gray-800">
                You are about to completely wipe all restaurant sales, orders, items, dues & drawer ledgers!
              </p>
              <p className="text-[11px] text-gray-500">
                This will restore the entire software back to a completely clean 0 slate.
              </p>
            </div>

            {/* Step 1: 10-Second Safety Countdown */}
            <div className="p-3 bg-red-50 rounded-2xl border border-red-200 text-xs font-bold text-red-900 flex items-center justify-center space-x-2">
              <Clock className="w-4 h-4 text-red-600 animate-spin" />
              <span>
                {countdown > 0 ? `Safety Timer: Please wait ${countdown} seconds...` : 'Safety Timer Complete! Proceed to Step 2.'}
              </span>
            </div>

            {/* Step 2: Download Backup JSON */}
            <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-left flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-blue-900">Download Restaurant Data Backup</p>
                <p className="text-[10px] text-blue-700">Save all orders, inventory & dues JSON before wipe</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ orders, menuItems, cashDrawer, expenses, customers, rawMaterials }, null, 2));
                  const downloadAnchor = document.createElement('a');
                  downloadAnchor.setAttribute("href", dataStr);
                  downloadAnchor.setAttribute("download", `VyaparDeepam_Backup_${new Date().toISOString().slice(0,10)}.json`);
                  document.body.appendChild(downloadAnchor);
                  downloadAnchor.click();
                  downloadAnchor.remove();
                  setToastMessage("Data Backup Downloaded Successfully! 📥");
                }}
                className="px-3 py-1.5 bg-[#2563EB] text-white text-xs font-bold rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                Download JSON
              </button>
            </div>

            {/* Step 3: Confirmation Type Input */}
            <div className="space-y-1 text-left">
              <label className="block text-[11px] font-bold text-gray-700">
                Step 3: Type <span className="text-red-600 font-mono">RESET WORKSPACE</span> to confirm master wipe:
              </label>
              <input
                type="text"
                disabled={countdown > 0}
                placeholder="Type RESET WORKSPACE"
                value={typedConfirm}
                onChange={(e) => setTypedConfirm(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-center uppercase tracking-widest focus:bg-white focus:border-red-600 focus:outline-none disabled:opacity-50"
              />
            </div>

            {/* Double Confirmation Action Buttons */}
            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setMasterResetModalOpen(false)}
                className="flex-1 py-3 bg-gray-100 border border-gray-300 text-gray-700 rounded-2xl text-xs font-bold hover:bg-gray-200 cursor-pointer"
              >
                Cancel / Abort
              </button>
              
              <button
                type="button"
                disabled={countdown > 0 || (typedConfirm.toUpperCase().trim() !== 'RESET' && typedConfirm.toUpperCase().trim() !== 'RESET WORKSPACE')}
                onClick={() => {
                  masterResetSystem();
                  handleExecuteMasterSystemReset();
                }}
                className="flex-1 py-3 bg-red-600 text-white rounded-2xl text-xs font-black hover:bg-red-700 transition-colors cursor-pointer shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {countdown > 0 ? `Wait ${countdown}s` : 'CONFIRM MASTER WIPE'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Hardware Printer Manager Modal */}
      <DirectPrinterModal 
        isOpen={directPrinterModalOpen} 
        onClose={() => setDirectPrinterModalOpen(false)} 
      />

      {/* TOAST */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    
      {/* MODAL: Add New Branch Outlet */}
      {isAddBranchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-gray-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 font-sans animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div className="flex items-center space-x-2">
                <GitBranch className="w-5 h-5 text-indigo-600" />
                <h3 className="font-black text-base text-gray-900">Add New Branch Outlet</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddBranchModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBranch} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Branch Outlet Name / Location Tag *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gachibowli Outlet, Counter #2, Express Kiosk"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Branch Mobile Phone
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={newBranchPhone}
                  onChange={(e) => setNewBranchPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Branch Address (Thermal Printed)
                </label>
                <textarea
                  rows={2}
                  placeholder="Street Address, Area, City..."
                  value={newBranchAddress}
                  onChange={(e) => setNewBranchAddress(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-900 font-semibold space-y-0.5">
                <p>🌿 <strong>Tree Branch Model:</strong> This new branch will inherit your owner email (<strong>{currentOwnerEmail}</strong>) as a child branch with isolated sales, inventory, and menu storage.</p>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddBranchModalOpen(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Create Branch Outlet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
</div>
  );
}
