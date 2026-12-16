"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { Share2, Plus, Layers, Trash2, RotateCcw } from 'lucide-react';
import { MenuItem } from '@/types';
import { CategorySection } from './components/CategorySection';
import { BottomActionBar } from './components/BottomActionBar';

// Modals
import { BulkUploadMethodModal } from './components/modals/BulkUploadMethodModal';
import { ReviewPhotosScreen } from './components/modals/ReviewPhotosScreen';
import { ProcessingScreen } from './components/modals/ProcessingScreen';
import { BulkUploadReviewModal } from './components/modals/BulkUploadReviewModal';
import { AddCategoryModal } from './components/modals/AddCategoryModal';
import { AddItemModal } from './components/modals/AddItemModal';
import { InvalidMenuScreen } from './components/modals/InvalidMenuScreen';
import { AddMenuCardModal } from '@/components/menu/AddMenuCardModal';
import { Toast } from '@/components/ui/Toast';

import { extractMenuFromImage, InvalidMenuPhotoError } from '@/lib/extractMenu';
import { ExtractedMenuData } from '@/types';
import { filterMenuCardData } from '@/lib/menuCards';
import { SITE } from '@/components/site/siteConfig';

export default function MenuDashboardPage() {
  const { menus, activeMenu, setActiveMenu, addMenuCard, categories, menuItems, bulkSaveExtractedItems, resetMenuData, loadSampleDemoData, userProfile, dataOwnerId, activeStaff } = useAppState();
  const canManageMenu = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';
  const isSampleMenu = userProfile?.menu_source === 'sample';

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals visibility
  const [uploadMethodOpen, setUploadMethodOpen] = useState(false);
  const [reviewPhotosOpen, setReviewPhotosOpen] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [processingOpen, setProcessingOpen] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedMenuData | null>(null);
  const [bulkReviewOpen, setBulkReviewOpen] = useState(false);
  const [invalidMenuReason, setInvalidMenuReason] = useState<string | undefined>(undefined);
  const [invalidMenuOpen, setInvalidMenuOpen] = useState(false);

  const [addCategoryOpen, setAddCategoryOpen] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [addMenuCardOpen, setAddMenuCardOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<MenuItem | null>(null);

  // Rate Limiter Modal State
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitQuotaInfo, setRateLimitQuotaInfo] = useState<{ current: number; limit: number; plan: string }>({
    current: 0,
    limit: 15,
    plan: 'free_trial',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Helper: Check if adding new item(s) exceeds this account's menu limit.
  // Plan pricing and its menu caps are not finalised yet (see docs/43 Open Items), so an
  // account with no menu_limit set is never capped here — every account used to default to
  // the free-trial figure below, which silently blocked any real restaurant's menu past 15
  // dishes. A limit only applies once a super admin has actually assigned one to the account.
  const checkMenuRateLimit = (addingCount: number = 1): boolean => {
    try {
      const plan = userProfile?.plan || 'free_trial';
      const limit = userProfile?.menu_limit;
      if (!limit) return true;

      if (menuItems.length + addingCount > limit) {
        setRateLimitQuotaInfo({ current: menuItems.length, limit, plan });
        setShowRateLimitModal(true);
        return false;
      }
    } catch (e) {
      console.error("Rate limit check error:", e);
    }
    return true;
  };

  // Upload Step 1 -> Step 2
  const handleSelectPhoto = (file: File) => {
    setSelectedImageFile(file);
    setUploadMethodOpen(false);
    setReviewPhotosOpen(true);
  };

  // Upload Step 2 -> Step 3 -> Step 4 (Google Gemini 1.5 Flash Vision API Call)
  const handleProcessPhoto = async () => {
    if (!selectedImageFile) return;

    setReviewPhotosOpen(false);
    setProcessingOpen(true);

    try {
      const resultData = await extractMenuFromImage(selectedImageFile);
      setExtractedData(resultData);
      setProcessingOpen(false);
      setBulkReviewOpen(true);
    } catch (err: any) {
      console.error(err);
      setProcessingOpen(false);
      if (err instanceof InvalidMenuPhotoError) {
        setSelectedImageFile(null);
        setInvalidMenuReason(err.reason);
        setInvalidMenuOpen(true);
        return;
      }
      showToast(err.message || 'Could not extract menu photo with Gemini API. Try again.');
    }
  };

  // Bulk Save extracted AI items
  const handleBulkSave = async (
    extractedCategories: ExtractedMenuData['categories'],
    mode: 'append' | 'replace' = 'append',
    menuCard: string = activeMenu,
  ) => {
    const totalCount = extractedCategories.reduce((sum, c) => sum + c.items.length, 0);
    setBulkReviewOpen(false);
    setSelectedCategory('all');
    setSelectedImageFile(null);
    setExtractedData(null);
    const saved = await bulkSaveExtractedItems(extractedCategories, mode, menuCard);
    if (!saved) {
      showToast('Could not save to your account. Check your connection and try the upload again.');
      return;
    }
    if (mode === 'replace') {
      showToast(`${menuCard} replaced with ${totalCount} items. Other menu cards were kept.`);
    } else {
      showToast(`${totalCount} items added to your menu!`);
    }
  };

  const handleEditItem = (item: MenuItem) => {
    setItemToEdit(item);
    setAddItemOpen(true);
  };

  const handleAddMenuCard = (name: string) => {
    addMenuCard(name);
    showToast(`New Menu Card "${name}" created!`);
  };

  // Filter categories
  const { categories: activeMenuCategories, menuItems: activeMenuItems } = filterMenuCardData(categories, menuItems, activeMenu);
  const displayedCategories = activeMenuCategories.filter(
    (c) => selectedCategory === 'all' || c.id === selectedCategory
  );

  return (
    <div className="bg-white min-h-screen pb-20 font-sans">
      
      {/* HEADER ROW */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4 mb-4">
        <div className="flex items-center space-x-3">
          <div>
            <h1 className="text-xl font-bold text-nx-ink">Menu Management</h1>
            <p className="text-xs text-gray-400">Manage menu cards, categories and dishes</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageMenu && (menuItems.length > 0 ? (
            <button
              type="button"
              onClick={async () => {
                const msg = isSampleMenu
                  ? "Clear all sample demo menu items to build your own custom menu?"
                  : "Clear ALL menu categories and dishes? This cannot be undone.";
                if (confirm(msg)) {
                  await resetMenuData();
                  showToast("Menu cleared! You can now add your own dishes.");
                }
              }}
              className="px-3.5 py-1.5 bg-red-50 border border-red-200 text-red-700 rounded-full text-xs font-bold hover:bg-red-100 transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title={isSampleMenu ? "Wipe demo items to build your custom menu from scratch" : "Clear all menu items"}
            >
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
              <span>{isSampleMenu ? 'Clear Demo Menu' : 'Clear Menu'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                loadSampleDemoData();
                showToast("Sample demo menu loaded!");
              }}
              className="px-3.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
              <span>Load Sample Menu</span>
            </button>
          ))}

          {canManageMenu && (
            <button
              type="button"
              onClick={() => setAddMenuCardOpen(true)}
              className="px-3.5 py-1.5 bg-blue-50 border border-blue-200 text-nx-blue rounded-full text-xs font-bold hover:bg-blue-100 transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Menu Card</span>
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              const ownerId = dataOwnerId || userProfile?.uid;
              if (!ownerId) {
                showToast('Sign in again to get your menu link.');
                return;
              }
              const link = `${window.location.origin}/order/${ownerId}`;
              try {
                await navigator.clipboard.writeText(link);
                showToast('Menu link copied to clipboard!');
              } catch {
                showToast(`Could not copy automatically. Your link: ${link}`);
              }
            }}
            className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold hover:bg-gray-200 transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share Menu</span>
          </button>
        </div>
      </div>

      {/* MENU CARDS SELECTOR & CATEGORY PILLS CARD */}
      <div className="mb-5 bg-white border border-gray-200 rounded-2xl p-4 space-y-3.5 shadow-xs">
        
        {/* Menu Cards Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-nx-blue" />
            <h2 className="text-xs font-bold text-nx-ink uppercase tracking-wider">Active Menu Card:</h2>
          </div>
          
          <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-0.5">
            {menus.map((m) => {
              const isActive = activeMenu === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setActiveMenu(m);
                    setSelectedCategory('all');
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-nx-blue text-white shadow-xs scale-[1.01]'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-nx-ink'
                  }`}
                >
                  {m}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setAddMenuCardOpen(true)}
              className="px-3.5 py-1.5 bg-blue-50 border border-blue-200 text-nx-blue rounded-full text-xs font-bold hover:bg-blue-100 transition-colors flex items-center space-x-1 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Menu</span>
            </button>
          </div>
        </div>

        {/* Free-Flowing Category Pills Row */}
        <div className="pt-2 border-t border-gray-100">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-nx-blue text-white shadow-xs scale-[1.01]'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
              }`}
            >
              <span>All Categories</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  selectedCategory === 'all' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {activeMenuItems.length}
              </span>
            </button>

            {activeMenuCategories.map((cat) => {
              const count = activeMenuItems.filter((m) => m.category_id === cat.id).length;
              const isActive = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                    isActive
                      ? 'bg-nx-blue text-white shadow-xs scale-[1.01]'
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* MAIN CONTENT: CATEGORY SECTIONS */}
      <div className="space-y-4">
        {displayedCategories.map((category) => {
          const categoryItems = activeMenuItems.filter((item) => item.category_id === category.id);
          return (
            <CategorySection
              key={category.id}
              category={category}
              items={categoryItems}
              onEditItem={handleEditItem}
              onError={showToast}
            />
          );
        })}

        {displayedCategories.length === 0 && (
          <div className="text-center py-16 bg-white border border-gray-200 rounded-3xl space-y-4 p-8 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
              <Layers className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="font-black text-lg text-nx-ink">Your Restaurant Menu is Ready!</h3>
              <p className="text-xs text-gray-500 font-medium">
                Sample items were cleared so you can build your own custom restaurant menu. Add your dishes manually or snap a photo of your paper menu!
              </p>
            </div>
            <div className="flex justify-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setItemToEdit(null);
                  setAddItemOpen(true);
                }}
                className="px-4 py-2.5 bg-nx-blue text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
              >
                + Add My First Dish
              </button>
              <button
                type="button"
                onClick={() => setAddCategoryOpen(true)}
                className="px-4 py-2.5 bg-gray-100 border border-gray-300 text-gray-800 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors cursor-pointer"
              >
                + Add Category
              </button>
              <button
                type="button"
                onClick={() => {
                  loadSampleDemoData();
                  showToast("Sample demo menu loaded!");
                }}
                className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                🎁 Load Demo Items
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FIXED BOTTOM ACTION BAR */}
      <BottomActionBar
        onOpenUpload={() => {
          if (!checkMenuRateLimit(1)) return;
          setUploadMethodOpen(true);
        }}
        onOpenCategory={() => setAddCategoryOpen(true)}
        onOpenAddItem={() => {
          if (!checkMenuRateLimit(1)) return;
          setItemToEdit(null);
          setAddItemOpen(true);
        }}
      />

      {/* FEATURE 1: AI UPLOAD MODALS */}
      <BulkUploadMethodModal
        isOpen={uploadMethodOpen}
        onClose={() => setUploadMethodOpen(false)}
        onSelectPhoto={handleSelectPhoto}
      />

      <ReviewPhotosScreen
        isOpen={reviewPhotosOpen}
        imageFile={selectedImageFile}
        onBack={() => {
          setReviewPhotosOpen(false);
          setUploadMethodOpen(true);
        }}
        onProcess={handleProcessPhoto}
      />

      <ProcessingScreen isOpen={processingOpen} />

      <InvalidMenuScreen
        isOpen={invalidMenuOpen}
        reason={invalidMenuReason}
        onRetry={() => {
          setInvalidMenuOpen(false);
          setUploadMethodOpen(true);
        }}
        onCancel={() => setInvalidMenuOpen(false)}
      />

      <BulkUploadReviewModal
        isOpen={bulkReviewOpen}
        data={extractedData}
        onClose={() => setBulkReviewOpen(false)}
        onSave={handleBulkSave}
      />

      {/* FEATURE 2: CREATE CATEGORY MODAL */}
      <AddCategoryModal
        isOpen={addCategoryOpen}
        onClose={() => setAddCategoryOpen(false)}
        onSuccessToast={showToast}
      />

      {/* FEATURE 3: ADD/EDIT ITEM MODAL */}
      <AddItemModal
        isOpen={addItemOpen}
        itemToEdit={itemToEdit}
        onClose={() => {
          setAddItemOpen(false);
          setItemToEdit(null);
        }}
        onSuccessToast={showToast}
      />

      {/* FEATURE 4: ADD MENU CARD MODAL */}
      <AddMenuCardModal
        isOpen={addMenuCardOpen}
        onClose={() => setAddMenuCardOpen(false)}
        onAddMenuCard={handleAddMenuCard}
      />

      {/* FEATURE 5: MENU RATE LIMIT EXCEEDED WARNING MODAL */}
      {showRateLimitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center relative font-sans">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
              <Layers className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-black text-nx-ink">Menu Upload Quota Reached!</h3>
              <p className="text-xs text-gray-500 font-semibold pt-1">
                Your <span className="font-extrabold uppercase text-purple-700">{rateLimitQuotaInfo.plan.replace('_', ' ')}</span> workspace plan is capped at <span className="font-extrabold text-gray-900">{rateLimitQuotaInfo.limit} dishes</span>.
              </p>
            </div>

            <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs space-y-1">
              <div className="flex justify-between font-bold text-gray-700">
                <span>Dishes Created:</span>
                <span className="font-black text-red-600">{rateLimitQuotaInfo.current} / {rateLimitQuotaInfo.limit}</span>
              </div>
              <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                <div className="bg-red-500 h-full w-full"></div>
              </div>
              <p className="text-[11px] text-gray-500 pt-1 font-semibold">
                Upgrade your Bill Nexa plan to unlock unlimited menu dishes and AI camera extraction.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <a
                href={SITE.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 bg-nx-blue hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl transition-colors flex items-center justify-center space-x-2 shadow-xs block"
              >
                <span>Contact Bill Nexa Support</span>
              </a>

              <button
                type="button"
                onClick={() => setShowRateLimitModal(false)}
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM RIGHT TOAST NOTIFICATION */}
      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />

    </div>
  );
}
