"use client";

import { outletName } from '@/lib/receiptOutlet';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { liveAlerts } from '@/lib/liveAlerts';
import { BrandMark } from '@/components/site/Site';
import {
  BarChart2,
  CreditCard,
  ShoppingCart,
  LayoutDashboard, 
  QrCode, 
  Utensils, 
  Store, 
  Archive, 
  Wallet, 
  Receipt, 
  Users, 
  Users2, 
  BarChart, 
  CalendarDays, 
  Megaphone, 
  Bike, 
  Bell, 
  Phone, 
  Settings, 
  ChevronDown, 
  LogOut, 
  User, 
  X,
  Lock
} from 'lucide-react';
import { useAppState } from '@/lib/store';
import { PlanBadge } from '@/components/billing/Billing';

interface SidebarProps {
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const pathname = usePathname();
  const { currentUser, userProfile, logoutUser, activeStaff, products, rawMaterials, batches, orders, shiftLogs } = useAppState();
  // The security section is for the owner only: staff sessions never see it.
  const ownerSession = !activeStaff || activeStaff.role === 'owner';
  // The same live alerts the Notifications page lists.
  const alertCount = useMemo(() => liveAlerts({
    products, rawMaterials, batches, orders, shiftLogs,
    expiryWarnDays: userProfile?.expiry_warn_days,
    pendingAlertMinutes: userProfile?.pending_alert_minutes,
  }).length, [products, rawMaterials, batches, orders, shiftLogs, userProfile]);

  const [profileDropdown, setProfileDropdown] = useState(false);
  const [comingSoonModalItem, setComingSoonModalItem] = useState<string | null>(null);

  interface NavItem {
    name: string;
    path: string;
    icon: React.ElementType;
    locked?: boolean;
    badge?: React.ReactNode;
  }

  const navSections: { label: string | null; items: NavItem[] }[] = [
    {
      label: null,
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: BarChart2 },
      ]
    },
    {
      label: 'OPERATIONS',
      items: [
        { name: 'Place Order', path: '/place-order', icon: ShoppingCart },
        { name: 'Floor Plan', path: '/floor', icon: LayoutDashboard },
        { name: 'Kitchen Display', path: '/kitchen', icon: LayoutDashboard },
        { name: 'Ongoing Orders', path: '/ongoing-orders', icon: LayoutDashboard },
        { name: 'Table QR', path: '/table-qr', icon: QrCode },
        { name: 'Table Dashboard', path: '/admin/tables', icon: Utensils },
      ]
    },
    {
      label: 'CATALOG & INVENTORY',
      items: [
        { name: 'Menu Dashboard', path: '/menu-dashboard', icon: Utensils },
        { name: 'Items Stock', path: '/items-stock', icon: Store },
        { name: 'Retail Products', path: '/products', icon: Archive },
        { name: 'Purchases & Suppliers', path: '/purchases', icon: Archive },
        { name: 'Returns & Refunds', path: '/returns', icon: Archive },
        { name: 'Expiry Tracking', path: '/expiry', icon: Archive },
        { name: 'Raw Materials', path: '/raw-materials', icon: Archive },
      ]
    },
    {
      label: 'MONEY',
      items: [
        { name: 'Cash Drawer', path: '/cash-drawer', icon: Wallet },
        { name: 'Expenses', path: '/expenses', icon: Receipt },
        { name: 'Due & Customers', path: '/due-customers', icon: Users },
      ]
    },
    {
      label: 'STAFF & CHEF',
      items: [
        { name: 'Employees', path: '/employees', icon: Users2 },
        { name: 'Staff Access', path: '/staff-access', icon: Users2 },
      ]
    },
    {
      label: 'REPORTS',
      items: [
        { name: 'Sales Reports', path: '/sales-reports', icon: BarChart },
        { name: 'Order History', path: '/order-history', icon: CalendarDays },
        { name: 'Z-Report', path: '/z-report', icon: BarChart },
      ]
    },
    {
      label: 'GROW YOUR BUSINESS',
      items: [
        { name: 'Offers & Coupons', path: '/marketing', icon: Megaphone },
        { name: 'Zomato & Swiggy', path: '/aggregators', icon: Bike },
        { name: 'Loyalty Points', path: '/loyalty', icon: LayoutDashboard },
        { name: 'WhatsApp Campaigns', path: '/campaigns', icon: LayoutDashboard },
        { name: 'Multiple Branches', path: '/branches', icon: LayoutDashboard },
      ]
    },
    ...(ownerSession ? [{
      label: 'SECURITY',
      items: [
        { name: 'Theft Control', path: '/theft-control', icon: Lock },
        { name: 'Staff & PINs', path: '/staff-access', icon: Lock },
        { name: 'Audit Log', path: '/staff-access?tab=audit', icon: Lock },
      ]
    }] : []),
    {
      label: 'BILLING',
      items: [
        { name: 'Billing Plan', path: '/billing', icon: CreditCard },
      ]
    },
  ];

  const bottomNavItems: NavItem[] = [
    { name: 'Notifications', path: '/notifications', icon: Bell, badge: alertCount > 0 ? (alertCount > 99 ? '99+' : String(alertCount)) : undefined },
    { name: 'Contact Bill Nexa', path: '/contact', icon: Phone },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleNavClick = (item: { name: string; path: string; locked?: boolean }) => {
    if (item.locked) {
      setComingSoonModalItem(item.name);
      return;
    }
    if (setMobileOpen) setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="w-[268px] bg-nx-ink text-white border-r-[1.5px] border-nx-ink h-full flex flex-col justify-between overflow-hidden select-none">
      {/* Scrollable Top & Main Nav Area */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* Restaurant Header & Profile Dropdown */}
        <div className="p-4 border-b border-white/10 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {/* Logo Avatar */}
              <BrandMark size={40} />
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] font-extrabold text-white truncate font-head tracking-tight">
                  {outletName(userProfile) || 'Set your restaurant name'}
                </span>

                <span className="text-[11px] font-bold text-nx-gold truncate">POS Billing Software</span>
              </div>
            </div>
            
            <button 
              onClick={() => setProfileDropdown(!profileDropdown)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 transition-colors"
              title="Account Options"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Profile Dropdown */}
          {profileDropdown && (
            <div className="absolute left-4 right-4 top-16 bg-white border border-gray-200 rounded-xl shadow-lg z-50 py-1 font-sans">
              <Link 
                href="/settings" 
                onClick={() => setProfileDropdown(false)}
                className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                <User className="w-4 h-4 text-gray-400" />
                <span>Restaurant Profile</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  setProfileDropdown(false);
                  await logoutUser();
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload after logout intentionally clears app state
                  window.location.href = '/login';
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 text-left transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout Owner</span>
              </button>
            </div>
          )}
        </div>

        <PlanBadge />

        {/* Navigation Section Items */}
        <nav className="px-3 py-2">
          {navSections.map((section, idx) => (
            <div key={idx} className={section.label ? 'mt-4' : 'mt-1'}>
              {section.label && (
                <div 
                  className="px-3 text-white/45 font-bold tracking-wider uppercase mb-1.5"
                  style={{ fontSize: '10px', letterSpacing: '0.08em' }}
                >
                  {section.label}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = pathname === item.path;
                  const Icon = item.icon;

                  if (item.locked) {
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => handleNavClick(item)}
                        className="w-full h-[38px] px-3 rounded-lg flex items-center justify-between transition-colors text-xs font-medium text-gray-400 hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5">
                          <Icon className="w-4 h-4 text-gray-300" />
                          <span>{item.name}</span>
                        </div>
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200 flex items-center space-x-1">
                          <Lock className="w-3 h-3 text-amber-600" />
                          <span>Locked</span>
                        </span>
                      </button>
                    );
                  }

                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      onClick={() => handleNavClick(item)}
                      className={`h-[38px] px-3 rounded-lg flex items-center space-x-2.5 transition-colors text-[13px] font-medium ${
                        isActive
                          ? 'bg-nx-blue text-white font-bold shadow-[inset_3px_0_0_#FFB81C]'
                          : 'text-white/75 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? 'text-nx-gold' : 'text-white/50'}`} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Fixed Section */}
      <div className="p-3 border-t border-white/10 bg-nx-ink shrink-0 space-y-1">
        {bottomNavItems.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;

          if (item.locked) {
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => handleNavClick(item)}
                className="w-full h-[38px] px-3 rounded-lg flex items-center justify-between transition-colors text-xs font-medium text-gray-400 hover:bg-gray-50 cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <Icon className="w-4 h-4 text-gray-300" />
                  <span>{item.name}</span>
                </div>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200 flex items-center space-x-1">
                  <Lock className="w-3 h-3 text-amber-600" />
                  <span>Locked</span>
                </span>
              </button>
            );
          }

          return (
            <Link
              key={item.path}
              href={item.path}
              onClick={() => setMobileOpen && setMobileOpen(false)}
              className={`h-[38px] px-3 rounded-lg flex items-center justify-between transition-colors text-[13px] font-medium ${
                isActive
                  ? 'bg-nx-blue text-white font-bold shadow-[inset_3px_0_0_#FFB81C]'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-nx-gold' : 'text-white/50'}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className="bg-nx-gold text-nx-ink text-[10px] font-extrabold px-1.5 py-0.5 rounded-md">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        {/* User Account Card at Bottom */}
        {currentUser && (
          <div className="p-2 mt-2 bg-white/10 border border-white/15 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2.5 min-w-0">
              {currentUser?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element -- user-supplied remote photo URL
                <img
                  src={currentUser.photoURL}
                  alt="Profile"
                  className="w-7 h-7 rounded-lg border border-white/30 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-nx-gold text-nx-ink flex items-center justify-center font-extrabold text-xs shrink-0">
                  {(userProfile?.owner_name || currentUser?.displayName || 'O')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-white truncate">
                  {outletName(userProfile) || 'Set your restaurant name'}
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  {userProfile?.owner_name || currentUser?.email}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await logoutUser();
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload after logout intentionally clears app state
                window.location.href = '/login';
              }}
              className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0 ml-1"
              title="Sign Out of Restaurant Account"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Coming Soon Modal */}
      {comingSoonModalItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl max-w-xs w-full p-5 shadow-2xl text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-gray-900">{comingSoonModalItem} 🔒</h3>
              <p className="text-xs text-gray-500 mt-1">
                This feature is currently under active development and coming soon in the next release!
              </p>
            </div>
            <button
              onClick={() => setComingSoonModalItem(null)}
              className="w-full py-2 bg-nx-blue text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block h-screen sticky top-0 shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Overlay */}
          <div 
            className="fixed inset-0 bg-nx-ink/50 backdrop-blur-xs" 
            onClick={() => setMobileOpen && setMobileOpen(false)} 
          />
          {/* Drawer content */}
          <div className="relative z-10 h-full">
            <button
              onClick={() => setMobileOpen && setMobileOpen(false)}
              className="absolute top-4 right-[-44px] p-2 bg-nx-ink rounded-r-md text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
