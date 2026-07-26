import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Smartphone, 
  Sun, 
  Moon, 
  Wifi, 
  WifiOff, 
  FileSpreadsheet, 
  UserCheck, 
  ShoppingBag, 
  Boxes, 
  ClipboardList, 
  CreditCard, 
  PieChart,
  Users,
  Bell,
  Siren,
  AlertTriangle,
  X,
  Phone,
  ArrowRight,
  Calendar,
  Hourglass,
  LogOut,
  Image as ImageIcon
} from 'lucide-react';
import { StaffAccount, GoogleSheetsConfig, ShopInfo, SaleRecord } from '../types';

interface HeaderProps {
  shopInfo: ShopInfo;
  activeStaff: StaffAccount | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isOnline: boolean;
  sheetsConfig: GoogleSheetsConfig;
  pendingSyncCount: number;
  onOpenSheetsModal: () => void;
  onOpenStaffModal: () => void;
  onOpenLogoModal?: () => void;
  onLogout?: () => void;
  activeTab: 'dashboard' | 'catalog' | 'sales' | 'installments' | 'analytics' | 'staff';
  onChangeTab: (tab: 'dashboard' | 'catalog' | 'sales' | 'installments' | 'analytics' | 'staff') => void;
  sales?: SaleRecord[];
}

export const Header: React.FC<HeaderProps> = ({
  shopInfo,
  activeStaff,
  theme,
  onToggleTheme,
  isOnline,
  sheetsConfig,
  pendingSyncCount,
  onOpenSheetsModal,
  onOpenStaffModal,
  onOpenLogoModal,
  onLogout,
  activeTab,
  onChangeTab,
  sales = [],
}) => {
  const isAdmin = activeStaff?.role === 'ADMIN';
  const [showOverdueModal, setShowOverdueModal] = useState(false);

  const today = useMemo(() => new Date().toISOString().substring(0, 10), []);

  const overdueSales = useMemo(() => {
    if (!sales || sales.length === 0) return [];
    return sales.filter((s) => {
      if (!s.installments || s.installments.length === 0) return false;
      return s.installments.some((inst) => inst.status !== 'PAID' && inst.dueDate && inst.dueDate < today);
    });
  }, [sales, today]);

  const navTabs = [
    { id: 'dashboard', label: 'Daily Sale', shortLabel: 'Sale', icon: ShoppingBag, activeBg: 'from-orange-500 to-amber-500' },
    { id: 'catalog', label: 'Phone Stock', shortLabel: 'Stock', icon: Boxes, activeBg: 'from-blue-600 to-cyan-500' },
    { id: 'sales', label: 'Ins List', shortLabel: 'Ins List', icon: ClipboardList, activeBg: 'from-orange-600 to-amber-600' },
    { id: 'installments', label: 'Ins Payments', shortLabel: 'Payments', icon: CreditCard, activeBg: 'from-emerald-600 to-teal-500' },
    { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: PieChart, activeBg: 'from-purple-600 to-indigo-500' },
    ...(isAdmin ? [{ id: 'staff', label: 'Staff Acc', shortLabel: 'Staff', icon: Users, activeBg: 'from-rose-600 to-pink-500' }] : []),
  ];

  return (
    <>
      {/* Top Header Bar */}
      <header className={`sticky top-0 z-30 backdrop-blur-md border-b transition-colors ${
        theme === 'dark' 
          ? 'bg-slate-900/90 border-slate-800 text-slate-100' 
          : 'bg-white/95 border-amber-200/90 text-slate-900 shadow-sm'
      }`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-13 sm:h-14">
            
            {/* Logo & Brand */}
            <div className="flex items-center space-x-2.5">
              <button
                type="button"
                onClick={onOpenLogoModal}
                className="group relative w-8 h-8 rounded-lg bg-orange-600 flex items-center justify-center text-white shadow-sm shadow-orange-500/25 shrink-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-orange-400 transition-all"
                title="Change App Logo"
              >
                {shopInfo.logoUrl ? (
                  <img src={shopInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <Smartphone className="w-4 h-4" />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <ImageIcon className="w-3.5 h-3.5 text-white" />
                </div>
              </button>
              <div>
                <h1 
                  onClick={onOpenLogoModal}
                  className="font-extrabold text-sm sm:text-base leading-tight tracking-tight flex items-center gap-1.5 cursor-pointer hover:text-orange-500 transition-colors"
                  title="Click to edit Shop Name / Logo"
                >
                  <span>{shopInfo.name || 'Aplus Mobile'}</span>
                </h1>
              </div>
            </div>

            {/* Quick Action Controls */}
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              
              {/* Overdue Notification Bell Icon */}
              <div className="flex items-center space-x-1 sm:space-x-1.5">
                <button
                  id="header-overdue-bell-btn"
                  type="button"
                  onClick={() => setShowOverdueModal(true)}
                  className={`relative p-1.5 rounded-full border transition-all cursor-pointer flex items-center justify-center ${
                    overdueSales.length > 0
                      ? theme === 'dark'
                        ? 'bg-rose-500/25 border-rose-500/60 text-rose-400 hover:bg-rose-500/40 ring-2 ring-rose-500/50'
                        : 'bg-rose-100 border-rose-400 text-rose-700 hover:bg-rose-200 ring-2 ring-rose-400/60 shadow-sm'
                      : theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                  title={overdueSales.length > 0 ? `${overdueSales.length} Overdue Customers` : 'Notifications (No Overdue)'}
                >
                  <Bell className={`w-3.5 h-3.5 ${overdueSales.length > 0 ? 'animate-bounce text-rose-600 dark:text-rose-400' : ''}`} />
                  
                  {overdueSales.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-black text-white shadow-md animate-pulse">
                      {overdueSales.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Google Sheets Sync Button */}
              <button
                id="header-google-sheets-btn"
                onClick={onOpenSheetsModal}
                className={`flex items-center space-x-1 px-2 py-1 rounded-lg text-xs font-bold transition-all border ${
                  sheetsConfig.webhookUrl
                    ? pendingSyncCount > 0
                      ? 'bg-amber-500/15 text-amber-600 border-amber-400 hover:bg-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-600 border-emerald-400 hover:bg-emerald-500/20'
                    : theme === 'dark'
                      ? 'bg-slate-800 text-slate-300 border-slate-700'
                      : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                }`}
                title="Google Sheet Sync Settings"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                {pendingSyncCount > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-amber-500 text-slate-950 font-bold">
                    {pendingSyncCount}
                  </span>
                )}
              </button>

              {/* Staff Account Switcher */}
              {activeStaff && (
                <button
                  id="header-staff-profile-btn"
                  onClick={onOpenStaffModal}
                  className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                    theme === 'dark' 
                      ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200' 
                      : 'bg-amber-50 border-amber-200/90 hover:bg-amber-100/80 text-amber-900 shadow-xs'
                  }`}
                  title="Switch Staff Account"
                >
                  <UserCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span className="font-extrabold text-xs">
                    {activeStaff.name}
                  </span>
                </button>
              )}

              {/* Theme Toggle Button */}
              <button
                id="header-theme-toggle-btn"
                onClick={onToggleTheme}
                className={`p-1.5 rounded-lg border transition-colors ${
                  theme === 'dark' 
                    ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-amber-400' 
                    : 'bg-orange-100 border-orange-300 hover:bg-orange-200 text-orange-700'
                }`}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>

              {/* Logout Button (Only when logged in) */}
              {activeStaff && (
                <button
                  id="header-logout-btn"
                  onClick={onLogout}
                  className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                    theme === 'dark' 
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-400 hover:bg-rose-500/25' 
                      : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 shadow-xs'
                  }`}
                  title="Logout Account (အကောင့်ထွက်ရန်)"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Sticky Bottom Glassy Translucent Navigation Dock */}
      <nav className={`fixed bottom-0 sm:bottom-4 left-0 sm:left-1/2 sm:-translate-x-1/2 z-40 w-full sm:w-auto px-1 sm:px-2.5 py-1.5 sm:py-2 sm:rounded-full backdrop-blur-md sm:backdrop-blur-xl border-t sm:border shadow-2xl transition-all duration-300 ${
        theme === 'dark'
          ? 'bg-slate-950/75 border-slate-800/80 text-slate-100 shadow-slate-950/80'
          : 'bg-white/75 border-t-2 sm:border-2 border-orange-300/80 text-slate-900 shadow-xl shadow-orange-900/10'
      }`}>
        <div className="flex items-center justify-between sm:justify-center w-full gap-0.5 sm:space-x-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => onChangeTab(tab.id as any)}
                className={`relative flex-1 sm:flex-initial flex flex-col sm:flex-row items-center justify-center space-x-0 sm:space-x-2 px-1 sm:px-4 py-1 sm:py-2.5 rounded-xl sm:rounded-full text-[9px] min-[380px]:text-[10px] sm:text-xs font-extrabold transition-all duration-200 outline-none select-none ${
                  isActive
                    ? 'text-white'
                    : theme === 'dark'
                      ? 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/40'
                      : 'text-slate-800 hover:text-purple-900 hover:bg-orange-100/70'
                }`}
              >
                {/* Liquid Active Selection Animation Pill */}
                {isActive && (
                  <motion.div
                    layoutId="liquidTabBgPill"
                    className={`absolute inset-0 rounded-2xl sm:rounded-full shadow-lg overflow-hidden -z-10 bg-gradient-to-r ${tab.activeBg}`}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 30,
                      mass: 0.7,
                    }}
                  >
                    {/* Liquid Flowing Light Shimmer Effect */}
                    <motion.div
                      animate={{
                        x: ['-100%', '200%'],
                        opacity: [0, 0.7, 0],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 2.2,
                        ease: 'easeInOut',
                      }}
                      className="absolute inset-0 bg-white/20 -skew-x-12"
                    />

                    {/* Water Droplet Glow Particle */}
                    <motion.span
                      animate={{
                        scale: [1, 1.4, 1],
                        opacity: [0.4, 0.9, 0.4],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.8,
                        ease: 'easeInOut',
                      }}
                      className="absolute top-0 right-2 w-2 h-2 bg-yellow-300 rounded-full blur-[1px]"
                    />
                  </motion.div>
                )}

                <div className={`p-1 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-white/20 text-white scale-110 shadow-sm'
                    : theme === 'dark'
                      ? 'text-slate-400 group-hover:text-slate-200'
                      : 'text-slate-700'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>

                <span className="mt-0.5 sm:mt-0 whitespace-nowrap">
                  <span className="inline sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Overdue Notification Popup Modal */}
      {showOverdueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className={`w-full max-w-xl rounded-2xl border shadow-2xl p-5 sm:p-6 transition-all max-h-[85vh] overflow-y-auto flex flex-col ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <Siren className="w-6 h-6 animate-pulse text-rose-600" />
                </div>
                <div>
                  <h3 className="font-black text-base sm:text-lg flex items-center gap-2 text-rose-600 dark:text-rose-400">
                    Overdue Customers Alert
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOverdueModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="mt-4 space-y-3 flex-1 overflow-y-auto pr-1">
              {overdueSales.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                    <Bell className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-sm text-slate-700 dark:text-slate-300">
                    No Overdue Customers
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    All customer installment payments are up to date!
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                      Overdue List ({overdueSales.length} Customers)
                    </span>
                    <span className="font-bold text-rose-600 dark:text-rose-400 animate-pulse text-[11px]">
                      Action Needed
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {overdueSales.map((sale, idx) => {
                      const overdueTerms = sale.installments.filter(
                        (i) => i.status !== 'PAID' && i.dueDate && i.dueDate < today
                      );
                      const overdueTotalAmount = overdueTerms.reduce((sum, i) => sum + i.amount, 0);

                      return (
                        <div
                          key={`modal-overdue-${sale.id}-${idx}`}
                          className={`p-3.5 rounded-xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            theme === 'dark'
                              ? 'bg-rose-950/40 border-rose-500/60 ring-1 ring-rose-500/30'
                              : 'bg-rose-50/80 border-rose-300 ring-1 ring-rose-200'
                          }`}
                        >
                          <div className="space-y-1.5 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-rose-600 text-white">
                                {sale.id}
                              </span>
                              <span className="font-black text-sm text-slate-900 dark:text-white">
                                {sale.customerName}
                              </span>
                              {sale.customerPhone && (
                                <a
                                  href={`tel:${sale.customerPhone.replace(/[^0-9+]/g, '')}`}
                                  className="inline-flex items-center gap-1 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800"
                                >
                                  <Phone className="w-3 h-3 text-blue-500" />
                                  {sale.customerPhone}
                                </a>
                              )}
                            </div>

                            <div className="text-xs text-slate-600 dark:text-slate-300 font-medium flex items-center gap-2 flex-wrap">
                              <span>📱 {sale.phoneModelName} ({sale.capacity})</span>
                              <span>•</span>
                              <span>
                                {overdueTerms.length} Term{overdueTerms.length > 1 ? 's' : ''} Overdue
                              </span>
                            </div>

                            {/* Overdue Terms Details */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {overdueTerms.map((term) => (
                                <span
                                  key={`term-${sale.id}-${term.installmentNo}`}
                                  className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-200 text-rose-900 dark:bg-rose-900/80 dark:text-rose-200 border border-rose-300 dark:border-rose-700"
                                >
                                  Term {term.installmentNo} Due: {term.dueDate} ({term.amount.toLocaleString()} ฿)
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-rose-200 dark:border-rose-900">
                            <div className="text-right">
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">
                                Total Due
                              </span>
                              <span className="font-mono font-black text-sm text-rose-600 dark:text-rose-400">
                                {overdueTotalAmount.toLocaleString()} ฿
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setShowOverdueModal(false);
                                onChangeTab('installments');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-1 shadow-md shadow-rose-600/30 cursor-pointer"
                            >
                              <span>View Contract</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-3.5 mt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setShowOverdueModal(false);
                  onChangeTab('installments');
                }}
                className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Go to Installment Payments Tab</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowOverdueModal(false)}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

