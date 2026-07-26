import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  loadCatalog, 
  saveCatalog, 
  loadSales, 
  saveSales, 
  loadStaff, 
  saveStaff, 
  loadActiveStaff, 
  saveActiveStaff, 
  loadSheetsConfig, 
  saveSheetsConfig, 
  loadTheme, 
  saveTheme, 
  loadShopInfo,
  saveShopInfo,
  generateVoucherId,
  addDeletedSaleId,
  addDeletedCatalogId,
  addDeletedStaffId
} from './utils/storage';
import { syncSaleToGoogleSheets } from './utils/googleSheets';
import { 
  syncAllPagesToGoogleSheets, 
  fetchDataFromGoogleSheets, 
  mergeSalesArrays, 
  mergeCatalogArrays, 
  mergeStaffArrays, 
  DEFAULT_SPREADSHEET_ID 
} from './utils/googleSheetsApi';
import { getAccessToken } from './utils/googleAuth';
import { PhoneModel, SaleRecord, StaffAccount, GoogleSheetsConfig, ShopInfo } from './types';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { CatalogTable } from './components/CatalogTable';
import { NewSaleModal } from './components/NewSaleModal';
import { SalesList } from './components/SalesList';
import { InstallmentTracker } from './components/InstallmentTracker';
import { AnalyticsView } from './components/AnalyticsView';
import { Lock, KeyRound } from 'lucide-react';
import { StaffManager } from './components/StaffManager';
import { GoogleSheetSyncModal } from './components/GoogleSheetSyncModal';
import { VoucherModal } from './components/VoucherModal';
import { QuickStaffSwitchModal } from './components/QuickStaffSwitchModal';
import { AppLogoSettingsModal } from './components/AppLogoSettingsModal';

export default function App() {
  // --- Persistent States ---
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [catalog, setCatalog] = useState<PhoneModel[]>(() => loadCatalog());
  const [sales, setSales] = useState<SaleRecord[]>(() => loadSales());
  const [staffList, setStaffList] = useState<StaffAccount[]>(() => loadStaff());
  // Ensure no account is logged in by default on initial launch so Welcome page appears first
  const [activeStaff, setActiveStaff] = useState<StaffAccount | null>(null);
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(() => loadSheetsConfig());
  const [shopInfo, setShopInfo] = useState<ShopInfo>(() => loadShopInfo());

  // --- Network State ---
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // --- UI Navigation & Modals ---
  const [activeTab, setActiveTab] = useState<'dashboard' | 'catalog' | 'sales' | 'installments' | 'analytics' | 'staff'>('dashboard');
  const [selectedPhoneForSale, setSelectedPhoneForSale] = useState<PhoneModel | null>(null);
  const [viewingVoucherSale, setViewingVoucherSale] = useState<SaleRecord | null>(null);
  const [showSheetsModal, setShowSheetsModal] = useState<boolean>(false);
  const [showStaffModal, setShowStaffModal] = useState<boolean>(false);
  const [showLogoModal, setShowLogoModal] = useState<boolean>(false);

  // Sync theme with body class and storage
  useEffect(() => {
    saveTheme(theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Network listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync pending sales when online and config changes
  const pendingSyncSales = sales.filter((s) => s.syncStatus === 'PENDING_OFFLINE');
  const pendingSyncCount = pendingSyncSales.length;

  useEffect(() => {
    if (isOnline && sheetsConfig.webhookUrl && sheetsConfig.autoSync && pendingSyncCount > 0) {
      handleSyncAllPending();
    }
  }, [isOnline, sheetsConfig.webhookUrl, pendingSyncCount]);

  // Track rate limit cooldown to prevent background auto-sync spam on 429
  const nextAutoSyncAllowedRef = useRef<number>(0);

  // Automatic background pull & merge from Google Sheets so data added directly in Google Sheets appears in App
  useEffect(() => {
    const autoSyncGoogleSheets = async () => {
      if (!isOnline) return;
      if (Date.now() < nextAutoSyncAllowedRef.current) return;

      try {
        const token = getAccessToken() || undefined;
        const targetId = sheetsConfig.spreadsheetId || DEFAULT_SPREADSHEET_ID;
        const fetched = await fetchDataFromGoogleSheets(targetId, token);
        if (fetched.success) {
          setSales((prevSales) => {
            const merged = mergeSalesArrays(fetched.sales, prevSales);
            saveSales(merged);
            return merged;
          });
          if (fetched.catalog.length > 0) {
            setCatalog((prevCatalog) => {
              const merged = mergeCatalogArrays(fetched.catalog, prevCatalog);
              saveCatalog(merged);
              return merged;
            });
          }
          if (fetched.staffList.length > 0) {
            setStaffList((prevStaff) => {
              const merged = mergeStaffArrays(fetched.staffList, prevStaff);
              saveStaff(merged);
              return merged;
            });
          }
        } else if (fetched.message && (fetched.message.includes('Quota') || fetched.message.includes('429'))) {
          // Pause background polling for 3 minutes if quota limit is reached
          nextAutoSyncAllowedRef.current = Date.now() + 180000;
        }
      } catch (err) {
        console.warn('Auto sync Google Sheets error:', err);
      }
    };

    // Pull immediately on mount
    autoSyncGoogleSheets();

    // Poll every 90 seconds for newly added Google Sheets rows
    const interval = setInterval(autoSyncGoogleSheets, 90000);

    // Also pull when window/tab is re-focused
    const handleFocus = () => autoSyncGoogleSheets();
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isOnline, sheetsConfig.spreadsheetId]);

  // --- Handlers ---
  const triggerSyncAllPages = async (
    currentSales = sales,
    currentCatalog = catalog,
    currentStaff = staffList
  ) => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const targetId = sheetsConfig.spreadsheetId || DEFAULT_SPREADSHEET_ID;
      const res = await syncAllPagesToGoogleSheets(
        currentSales,
        currentCatalog,
        currentStaff,
        targetId,
        token
      );
      if (res.success) {
        if (res.mergedSales) {
          setSales(res.mergedSales);
          saveSales(res.mergedSales);
        }
        if (res.mergedCatalog) {
          setCatalog(res.mergedCatalog);
          saveCatalog(res.mergedCatalog);
        }
        if (res.mergedStaff) {
          setStaffList(res.mergedStaff);
          saveStaff(res.mergedStaff);
        }
      }
    } catch (err) {
      console.log('Background Google Sheets sync notice:', err);
    }
  };

  const handleSaveSheetsConfig = (newConfig: GoogleSheetsConfig) => {
    setSheetsConfig(newConfig);
    saveSheetsConfig(newConfig);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogout = () => {
    setActiveStaff(null);
    saveActiveStaff(null);
    setShowStaffModal(true);
  };

  const handleSelectPhoneForSale = (phone: PhoneModel) => {
    setSelectedPhoneForSale(phone);
  };

  const handleCreateNewSale = async (saleData: Omit<SaleRecord, 'id' | 'syncStatus'>) => {
    const newVoucherId = generateVoucherId(sales);

    // Initial sync status
    let initialSyncStatus: 'SYNCED' | 'PENDING_OFFLINE' = 'PENDING_OFFLINE';

    const newSale: SaleRecord = {
      ...saleData,
      id: newVoucherId,
      syncStatus: initialSyncStatus,
    };

    // Deduct stock count for the purchased phone
    const updatedCatalog = catalog.map((p) => {
      if (p.id === saleData.phoneModelId) {
        return { ...p, stockCount: Math.max(0, p.stockCount - 1) };
      }
      return p;
    });

    setCatalog(updatedCatalog);
    saveCatalog(updatedCatalog);

    // Try live sync if online and webhook is set
    if (isOnline && sheetsConfig.webhookUrl) {
      const syncResult = await syncSaleToGoogleSheets(newSale, sheetsConfig.webhookUrl);
      if (syncResult.success) {
        newSale.syncStatus = 'SYNCED';
        newSale.syncedAt = new Date().toISOString();
      }
    }

    const updatedSales = [newSale, ...sales];
    setSales(updatedSales);
    saveSales(updatedSales);

    // Auto-sync all sheets to Google Sheets in background if token available
    triggerSyncAllPages(updatedSales, updatedCatalog, staffList);

    setSelectedPhoneForSale(null);
    setViewingVoucherSale(newSale); // Auto view voucher after sale registration
  };

  const handleUpdateSale = (updatedSale: SaleRecord) => {
    const updatedSales = sales.map((s) => (s.id === updatedSale.id ? updatedSale : s));
    setSales(updatedSales);
    saveSales(updatedSales);
    triggerSyncAllPages(updatedSales, catalog, staffList);
  };

  const handleDeleteSale = (saleId: string) => {
    addDeletedSaleId(saleId);
    const updatedSales = sales.filter((s) => s.id !== saleId);
    setSales(updatedSales);
    saveSales(updatedSales);
    triggerSyncAllPages(updatedSales, catalog, staffList);
  };

  const handleSyncAllPending = async () => {
    if (!getAccessToken()) {
      setShowSheetsModal(true);
      return;
    }
    try {
      const targetId = sheetsConfig.spreadsheetId || DEFAULT_SPREADSHEET_ID;
      const res = await syncAllPagesToGoogleSheets(sales, catalog, staffList, targetId);
      if (res.success) {
        const updatedSales = (res.mergedSales || sales).map((s) => ({
          ...s,
          syncStatus: 'SYNCED' as const,
          syncedAt: new Date().toISOString(),
        }));
        setSales(updatedSales);
        saveSales(updatedSales);
        if (res.mergedCatalog) {
          setCatalog(res.mergedCatalog);
          saveCatalog(res.mergedCatalog);
        }
        if (res.mergedStaff) {
          setStaffList(res.mergedStaff);
          saveStaff(res.mergedStaff);
        }
      }
    } catch (err) {
      setShowSheetsModal(true);
    }
  };

  // Catalog update / add / delete
  const handleUpdatePhoneModel = (updatedPhone: PhoneModel) => {
    const updated = catalog.map((p) => (p.id === updatedPhone.id ? updatedPhone : p));
    setCatalog(updated);
    saveCatalog(updated);
    triggerSyncAllPages(sales, updated, staffList);
  };

  const handleDeletePhoneModel = (phoneId: number) => {
    const targetPhone = catalog.find((p) => p.id === phoneId);
    if (targetPhone) {
      addDeletedCatalogId(phoneId);
      const key = `${(targetPhone.model || '').trim().toLowerCase()}-${(targetPhone.capacity || '').trim().toLowerCase()}`;
      addDeletedCatalogId(key);
    } else {
      addDeletedCatalogId(phoneId);
    }

    const updated = catalog.filter((p) => p.id !== phoneId);
    setCatalog(updated);
    saveCatalog(updated);
    triggerSyncAllPages(sales, updated, staffList);
  };

  const handleAddPhoneModel = (newPhone: Omit<PhoneModel, 'id'>) => {
    const nextId = catalog.length > 0 ? Math.max(...catalog.map((p) => p.id)) + 1 : 1;
    const addedPhone: PhoneModel = { ...newPhone, id: nextId };
    const updated = [...catalog, addedPhone];
    setCatalog(updated);
    saveCatalog(updated);
    triggerSyncAllPages(sales, updated, staffList);
  };

  // Staff Management
  const handleSelectActiveStaff = (staff: StaffAccount) => {
    setActiveStaff(staff);
    saveActiveStaff(staff);
  };

  const handleAddStaff = (newStaff: Omit<StaffAccount, 'id' | 'createdAt'>) => {
    const maxNum = staffList.length > 0 
      ? Math.max(...staffList.map((s) => parseInt(s.id.replace(/\D/g, '') || '0', 10))) 
      : 0;
    const nextId = `STF-${String(maxNum + 1).padStart(3, '0')}`;
    const added: StaffAccount = {
      ...newStaff,
      id: nextId,
      createdAt: new Date().toISOString(),
    };
    const updated = [...staffList, added];
    setStaffList(updated);
    saveStaff(updated);
    triggerSyncAllPages(sales, catalog, updated);
  };

  const handleUpdateStaff = (updatedStaff: StaffAccount) => {
    const updated = staffList.map((s) => (s.id === updatedStaff.id ? updatedStaff : s));
    setStaffList(updated);
    saveStaff(updated);
    if (activeStaff?.id === updatedStaff.id) {
      setActiveStaff(updatedStaff);
      saveActiveStaff(updatedStaff);
    }
    triggerSyncAllPages(sales, catalog, updated);
  };

  const handleDeleteStaff = (staffId: string) => {
    addDeletedStaffId(staffId);
    const updated = staffList.filter((s) => s.id !== staffId);
    setStaffList(updated);
    saveStaff(updated);
    triggerSyncAllPages(sales, catalog, updated);
  };

  const isAdmin = activeStaff?.role === 'ADMIN';

  // Admin filter by specific staff account
  const [adminStaffFilter, setAdminStaffFilter] = useState<string>('ALL');

  // Filter sales based on logged in staff account role:
  // Admin and Accountant accounts see all records across all staff accounts (or filter by selected staff).
  // Sale Staff accounts see records submitted strictly by their own account.
  const visibleSales = useMemo(() => {
    if (!activeStaff) return [];

    if (activeStaff.role === 'ADMIN' || activeStaff.role === 'ACCOUNTANT') {
      if (adminStaffFilter === 'ALL') {
        return sales;
      }
      return sales.filter((s) => {
        const targetStaff = staffList.find((st) => st.id === adminStaffFilter || st.name === adminStaffFilter);
        if (targetStaff) {
          return (
            s.staffId === targetStaff.id ||
            (s.staffName && targetStaff.name && s.staffName.trim().toLowerCase() === targetStaff.name.trim().toLowerCase())
          );
        }
        return (
          s.staffId === adminStaffFilter ||
          (s.staffName && s.staffName.trim().toLowerCase() === adminStaffFilter.trim().toLowerCase())
        );
      });
    }

    // Standard Sale Staff accounts: STRICT isolation to own sales only
    return sales.filter(
      (s) =>
        s.staffId === activeStaff.id ||
        (s.staffName && activeStaff.name && s.staffName.trim().toLowerCase() === activeStaff.name.trim().toLowerCase())
    );
  }, [sales, activeStaff, adminStaffFilter, staffList]);

  const handleSyncUpdateData = (newSales: SaleRecord[], newCatalog: PhoneModel[], newStaff: StaffAccount[]) => {
    setSales(newSales);
    saveSales(newSales);

    setCatalog(newCatalog);
    saveCatalog(newCatalog);

    setStaffList(newStaff);
    saveStaff(newStaff);
  };

  const handleSaveShopInfo = (updatedShopInfo: ShopInfo) => {
    setShopInfo(updatedShopInfo);
    saveShopInfo(updatedShopInfo);
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-200 ${
      theme === 'dark' 
        ? 'bg-slate-950 text-slate-100' 
        : 'bg-amber-50/60 text-slate-900'
    }`}>
      
      {/* Header Bar */}
      <Header
        shopInfo={shopInfo}
        activeStaff={activeStaff}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isOnline={isOnline}
        sheetsConfig={sheetsConfig}
        pendingSyncCount={pendingSyncCount}
        onOpenSheetsModal={() => setShowSheetsModal(true)}
        onOpenStaffModal={() => {
          if (isAdmin) {
            setActiveTab('staff');
          } else {
            setShowStaffModal(true);
          }
        }}
        onOpenLogoModal={() => setShowLogoModal(true)}
        onLogout={handleLogout}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        sales={visibleSales}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2.5 sm:py-6 pb-24">
        
        {/* Account Data Visibility Banner & Master View Filter (Admin & Accountant) */}
        {activeStaff && (isAdmin || activeStaff.role === 'ACCOUNTANT') && (
          <div className={`mb-3 sm:mb-5 px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 transition-all ${
            isAdmin
              ? theme === 'dark'
                ? 'bg-purple-950/40 border-purple-800/60 text-purple-200'
                : 'bg-purple-50 border-purple-200 text-purple-900 shadow-xs'
              : theme === 'dark'
                ? 'bg-teal-950/40 border-teal-800/60 text-teal-200'
                : 'bg-teal-50 border-teal-200 text-teal-900 shadow-xs'
          }`}>
            <div className="flex items-center space-x-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                isAdmin 
                  ? 'bg-purple-600 text-white' 
                  : 'bg-teal-600 text-white'
              }`}>
                {isAdmin ? '👑' : '📊'}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-xs sm:text-sm">
                    {activeStaff.name}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    isAdmin
                      ? 'bg-purple-600/20 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700'
                      : 'bg-teal-600/20 text-teal-700 dark:text-teal-300 border border-teal-300 dark:border-teal-700'
                  }`}>
                    {isAdmin ? 'ADMIN MASTER VIEW' : 'ACCOUNTANT MASTER VIEW'}
                  </span>
                </div>
                <p className="text-[11px] opacity-80 mt-0.5 font-medium">
                  {isAdmin ? 'Admin view' : 'Accountant view'}: Showing {adminStaffFilter === 'ALL' ? 'ALL' : adminStaffFilter} records ({visibleSales.length} of {sales.length} total records)
                </p>
              </div>
            </div>

            {/* Staff Filter Dropdown */}
            <div className="flex items-center space-x-2 self-stretch sm:self-auto justify-end">
              <label className={`text-[11px] font-bold whitespace-nowrap hidden sm:inline ${
                isAdmin ? 'text-purple-800 dark:text-purple-300' : 'text-teal-800 dark:text-teal-300'
              }`}>
                Filter Data by Staff:
              </label>
              <select
                value={adminStaffFilter}
                onChange={(e) => setAdminStaffFilter(e.target.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border outline-none cursor-pointer transition-all ${
                  isAdmin
                    ? theme === 'dark'
                      ? 'bg-slate-900 border-purple-700 text-purple-200 focus:border-amber-400'
                      : 'bg-white border-purple-300 text-purple-900 focus:border-purple-600 shadow-xs'
                    : theme === 'dark'
                      ? 'bg-slate-900 border-teal-700 text-teal-200 focus:border-amber-400'
                      : 'bg-white border-teal-300 text-teal-900 focus:border-teal-600 shadow-xs'
                }`}
              >
                <option value="ALL">🌟 All Staff Data (Master View - {sales.length} records)</option>
                {staffList.map((st) => {
                  const count = sales.filter(
                    (s) =>
                      s.staffId === st.id ||
                      (s.staffName && st.name && s.staffName.trim().toLowerCase() === st.name.trim().toLowerCase())
                  ).length;
                  return (
                    <option key={st.id} value={st.id}>
                      👤 {st.name} ({st.role}) — {count} records
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        )}
        
        {activeTab === 'dashboard' && (
          <Dashboard
            sales={visibleSales}
            catalog={catalog}
            staffList={staffList}
            theme={theme}
            pendingSyncCount={pendingSyncCount}
            onNavigateTab={setActiveTab}
            onOpenNewSaleModal={() => setSelectedPhoneForSale(catalog[0])}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogTable
            catalog={catalog}
            theme={theme}
            isAdmin={isAdmin}
            userRole={activeStaff?.role}
            sheetsConfig={sheetsConfig}
            onSelectForSale={handleSelectPhoneForSale}
            onUpdatePhoneModel={handleUpdatePhoneModel}
            onAddPhoneModel={handleAddPhoneModel}
            onDeletePhoneModel={handleDeletePhoneModel}
            onOpenSyncModal={() => setShowSheetsModal(true)}
          />
        )}

        {activeTab === 'sales' && (
          <SalesList
            sales={visibleSales}
            theme={theme}
            isAdmin={isAdmin}
            pendingSyncCount={pendingSyncCount}
            onSyncAllPending={handleSyncAllPending}
            onViewVoucher={(sale) => setViewingVoucherSale(sale)}
            onDeleteSale={handleDeleteSale}
            onUpdateSale={handleUpdateSale}
            onRecordInstallmentPayment={(sale) => setActiveTab('installments')}
          />
        )}

        {activeTab === 'installments' && (
          <InstallmentTracker
            sales={visibleSales}
            theme={theme}
            activeStaff={activeStaff}
            onUpdateSale={handleUpdateSale}
            onDeleteSale={handleDeleteSale}
            onViewVoucher={(sale) => setViewingVoucherSale(sale)}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            sales={visibleSales}
            catalog={catalog}
            staffList={staffList}
            theme={theme}
            onNavigateTab={setActiveTab}
            onUpdateSale={handleUpdateSale}
          />
        )}

        {activeTab === 'staff' && (
          <StaffManager
            staffList={staffList}
            activeStaff={activeStaff}
            sales={sales}
            theme={theme}
            isAdmin={isAdmin}
            onSelectActiveStaff={handleSelectActiveStaff}
            onAddStaff={handleAddStaff}
            onUpdateStaff={handleUpdateStaff}
            onDeleteStaff={handleDeleteStaff}
          />
        )}

      </main>

      {/* New Sale Modal */}
      {selectedPhoneForSale && (
        <NewSaleModal
          selectedPhone={selectedPhoneForSale}
          catalog={catalog}
          theme={theme}
          activeStaff={activeStaff}
          onClose={() => setSelectedPhoneForSale(null)}
          onSubmitSale={handleCreateNewSale}
        />
      )}

      {/* Voucher & Contract Modal */}
      {viewingVoucherSale && (
        <VoucherModal
          sale={viewingVoucherSale}
          shopInfo={shopInfo}
          theme={theme}
          onClose={() => setViewingVoucherSale(null)}
          onUpdateSale={(updatedSale) => {
            handleUpdateSale(updatedSale);
            setViewingVoucherSale(updatedSale);
          }}
        />
      )}

      {/* Google Sheets Modal */}
      {showSheetsModal && (
        <GoogleSheetSyncModal
          theme={theme}
          sales={sales}
          catalog={catalog}
          staffList={staffList}
          sheetsConfig={sheetsConfig}
          activeStaff={activeStaff}
          onClose={() => setShowSheetsModal(false)}
          onUpdateData={handleSyncUpdateData}
          onUpdateSheetsConfig={handleSaveSheetsConfig}
        />
      )}

      {/* Quick Staff Switch / Login Modal */}
      {(showStaffModal || !activeStaff) && (
        <QuickStaffSwitchModal
          staffList={staffList}
          activeStaff={activeStaff}
          shopInfo={shopInfo}
          theme={theme}
          sales={sales}
          catalog={catalog}
          onClose={() => setShowStaffModal(false)}
          onSelectActiveStaff={handleSelectActiveStaff}
          onUpdateStaff={handleUpdateStaff}
          onOpenLogoModal={() => setShowLogoModal(true)}
        />
      )}

      {/* App Logo Settings Modal */}
      {showLogoModal && (
        <AppLogoSettingsModal
          shopInfo={shopInfo}
          theme={theme}
          onClose={() => setShowLogoModal(false)}
          onSaveShopInfo={handleSaveShopInfo}
        />
      )}

    </div>
  );
}
