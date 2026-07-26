import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  DollarSign, 
  Smartphone, 
  FileSpreadsheet, 
  Users, 
  Calendar, 
  TrendingUp, 
  ShoppingBag, 
  CreditCard, 
  Clock, 
  AlertTriangle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { SaleRecord, PhoneModel, StaffAccount } from '../types';

interface DashboardProps {
  sales: SaleRecord[];
  catalog: PhoneModel[];
  staffList: StaffAccount[];
  theme: 'light' | 'dark';
  pendingSyncCount: number;
  onNavigateTab: (tab: 'catalog' | 'sales' | 'installments' | 'staff') => void;
  onOpenNewSaleModal: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  sales,
  catalog,
  staffList,
  theme,
  pendingSyncCount,
  onNavigateTab,
  onOpenNewSaleModal,
}) => {
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Helper to format ISO date strings into local YYYY-MM-DD
  const getLocalDateString = (dateStr?: string): string => {
    if (!dateStr) return '';
    const trimmed = dateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const d = new Date(trimmed);
    if (isNaN(d.getTime())) return dateStr.substring(0, 10);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayLocalStr = getLocalDateString(new Date().toISOString());
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>(todayLocalStr);

  // Auto-close overview cards after 30 seconds when opened
  useEffect(() => {
    if (isOverviewExpanded) {
      const timer = setTimeout(() => {
        setIsOverviewExpanded(false);
      }, 30000); // 30 seconds

      return () => clearTimeout(timer);
    }
  }, [isOverviewExpanded]);

  // Filter sales based on selected date if provided (local date aware)
  const displayedSales = selectedDateFilter
    ? sales.filter((s) => {
        if (!s.saleDate) return false;
        const localSaleDate = getLocalDateString(s.saleDate);
        return localSaleDate === selectedDateFilter || s.saleDate.startsWith(selectedDateFilter);
      })
    : sales;

  // Calculations based on displayed sales
  const activeSales = displayedSales.filter((s) => s.status === 'ACTIVE');
  const completedSales = displayedSales.filter((s) => s.status === 'COMPLETED');

  // Sales in the current month (past 30 days or current calendar month)
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const monthlySales = displayedSales.filter((s) => {
    if (!s.saleDate) return true;
    const d = new Date(s.saleDate);
    if (isNaN(d.getTime())) return true;
    return d >= thirtyDaysAgo || (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth());
  });

  const monthlyDownPaymentSum = monthlySales.reduce((acc, s) => acc + (s.downPaymentAmount || 0), 0);

  // Total value of all phones sold within 1 month (total contract value)
  const monthlyTotalSalesValue = monthlySales.reduce((acc, s) => acc + (s.totalContractValue || 0), 0);

  // Total monthly payment required from all active customers per month
  const totalActiveMonthlyPayments = activeSales.reduce((acc, s) => acc + (s.monthlyInstallmentAmount || 0), 0);

  // Revenue totals
  const totalDownPaymentCollected = displayedSales.reduce((acc, s) => acc + s.downPaymentAmount, 0);

  let totalInstallmentsCollected = 0;
  let totalOutstandingDebt = 0;

  displayedSales.forEach((s) => {
    s.installments.forEach((inst) => {
      if (inst.status === 'PAID') {
        totalInstallmentsCollected += inst.amount;
      } else {
        totalOutstandingDebt += inst.amount;
      }
    });
  });

  const totalRevenueCollected = totalDownPaymentCollected + totalInstallmentsCollected;

  // Chart Data: Model Sales Distribution (Ranked: 1st=Green, 2nd=Blue, 3rd=Orange, 4th+=Red)
  const modelCountMap: Record<string, number> = {};
  displayedSales.forEach((s) => {
    modelCountMap[s.phoneModelName] = (modelCountMap[s.phoneModelName] || 0) + 1;
  });

  const sortedModels = Object.keys(modelCountMap)
    .map((modelName) => ({
      name: modelName.replace('iPhone ', ''),
      count: modelCountMap[modelName],
    }))
    .sort((a, b) => b.count - a.count);

  const modelChartData = sortedModels.map((item, index) => {
    let color = '#EF4444'; // Red for 4th and remaining lower quantity models
    if (index === 0) {
      color = '#10B981'; // Green for 1st top selling
    } else if (index === 1) {
      color = '#3B82F6'; // Blue for 2nd
    } else if (index === 2) {
      color = '#F97316'; // Orange for 3rd
    }
    return {
      ...item,
      color,
    };
  });

  // Chart Data: Duration Preference (3m vs 6m)
  const duration3mCount = displayedSales.filter((s) => s.durationMonths === 3).length;
  const duration6mCount = displayedSales.filter((s) => s.durationMonths === 6).length;

  const durationPieData = [
    { name: '6 Months Plan', value: duration6mCount || 1, color: theme === 'dark' ? '#F97316' : '#EA580C' },
    { name: '3 Months Plan', value: duration3mCount || 1, color: theme === 'dark' ? '#A855F7' : '#9333EA' },
  ];

  const totalStockAvailable = catalog.reduce((acc, p) => acc + p.stockCount, 0);

  return (
    <div className="space-y-2.5 sm:space-y-6">
      
      {/* Welcome Banner - Interactive Toggle */}
      <div className={`p-2 sm:p-4 rounded-xl sm:rounded-2xl border relative overflow-hidden transition-all shadow-md ${
        theme === 'dark' 
          ? 'bg-slate-900 border-slate-800 text-white' 
          : 'bg-gradient-to-r from-orange-600 to-amber-600 border-orange-500 text-white shadow-orange-500/10'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-2 sm:gap-3">
          <div 
            onClick={() => setIsOverviewExpanded(!isOverviewExpanded)}
            className="cursor-pointer group flex items-center gap-2 select-none flex-1"
          >
            <div className={`p-1 sm:p-1.5 rounded-lg sm:rounded-xl border transition-transform duration-200 group-hover:scale-105 shrink-0 ${
              theme === 'dark' ? 'bg-slate-800 border-slate-700 text-amber-400' : 'bg-white/20 border-white/30 text-white'
            }`}>
              {isOverviewExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </div>

            <div>
              <h2 className="text-xs sm:text-base font-black tracking-tight flex items-center gap-1.5 group-hover:text-amber-200 transition-colors">
                <span>Welcome! Sales & Installment Overview</span>
                <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-white/20 text-white font-sans border border-white/30 hidden sm:inline-block">
                  {isOverviewExpanded ? 'Hide Details (Auto-closes in 30s)' : 'Show Overview (နှိပ်၍ကြည့်ပါ)'}
                </span>
              </h2>
            </div>
          </div>

          {/* Action Column: Calendar Date Filter + Create New Sale Button */}
          <div className="flex flex-wrap items-center justify-start md:justify-end gap-1.5 shrink-0">
            {/* Calendar Date Filter Widget */}
            <div className={`p-1 sm:p-1.5 rounded-lg sm:rounded-xl border backdrop-blur-md transition-all flex items-center gap-1 text-[10px] sm:text-xs ${
              theme === 'dark' 
                ? 'bg-slate-800/90 border-slate-700 text-slate-100' 
                : 'bg-slate-950/85 border-slate-800 text-white shadow-sm'
            }`}>
              <button
                type="button"
                onClick={() => {
                  try {
                    if (dateInputRef.current && 'showPicker' in dateInputRef.current) {
                      (dateInputRef.current as any).showPicker();
                    } else {
                      dateInputRef.current?.focus();
                    }
                  } catch (e) {
                    dateInputRef.current?.focus();
                  }
                }}
                className="flex items-center gap-0.5 pl-0.5 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                title="Select date"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider hidden sm:inline">
                  Date:
                </span>
              </button>

              {/* Date Input Selector */}
              <input
                ref={dateInputRef}
                type="date"
                id="dashboard-calendar-filter"
                value={selectedDateFilter}
                onChange={(e) => setSelectedDateFilter(e.target.value)}
                onClick={(e) => {
                  try {
                    if ('showPicker' in e.currentTarget) {
                      (e.currentTarget as any).showPicker();
                    }
                  } catch (err) {
                    // Fallback to default focus
                  }
                }}
                className="px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-mono font-extrabold bg-slate-900 border border-slate-700 text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer shadow-inner [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />

              {/* Quick Actions */}
              <div className="flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter(new Date().toISOString().split('T')[0])}
                  className={`px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-md sm:rounded-lg border transition-all ${
                    selectedDateFilter === new Date().toISOString().split('T')[0]
                      ? 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter('')}
                  className={`px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-md sm:rounded-lg border transition-all ${
                    selectedDateFilter === ''
                      ? 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                >
                  All
                </button>
              </div>
            </div>

            {/* Create New Sale Contract Button */}
            <button
              id="dashboard-new-sale-btn"
              onClick={onOpenNewSaleModal}
              className="px-2.5 py-1 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-amber-300 hover:bg-yellow-300 text-slate-950 font-black text-[11px] sm:text-xs shadow-xs transition-all flex items-center justify-center space-x-1 border border-amber-400 active:scale-95 shrink-0"
            >
              <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-950" />
              <span>+ Create Sale Contract</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Overview Metrics & Charts */}
      <AnimatePresence>
        {isOverviewExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-3 sm:space-y-6 overflow-hidden"
          >
            {/* High-Level Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              
              {/* 1-Month Total Phones Sold Quantity */}
              <div 
                onClick={() => onNavigateTab('sales')}
                className={`p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.01] active:scale-95 hover:shadow-lg ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:border-emerald-500' : 'bg-white border-emerald-200/90 hover:border-emerald-400 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Monthly Phones Sold
                  </span>
                  <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-700'}`}>
                    <Smartphone className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className={`mt-1 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
                  {monthlySales.length} Units
                </div>
                <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  Total Value: ฿{monthlyTotalSalesValue.toLocaleString()}
                </div>
                <div className="mt-1.5 sm:mt-2.5 text-[9px] sm:text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1 sm:pt-1.5">
                  <span>စာရင်းကြည့်ရန် (View Sales) ➔</span>
                </div>
              </div>

              {/* Total Monthly Payments Required (1 Month All Customers) */}
              <div 
                onClick={() => onNavigateTab('installments')}
                className={`p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.01] active:scale-95 hover:shadow-lg ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:border-blue-500' : 'bg-white border-blue-200/90 hover:border-blue-400 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Total Monthly Dues
                  </span>
                  <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                    <CreditCard className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className={`mt-1 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                  ฿{totalActiveMonthlyPayments.toLocaleString()} <span className="text-[10px] sm:text-xs font-normal opacity-80">/mo</span>
                </div>
                <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  Across {activeSales.length} active customer contracts
                </div>
                <div className="mt-1.5 sm:mt-2.5 text-[9px] sm:text-[10px] font-extrabold text-blue-600 dark:text-blue-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1 sm:pt-1.5">
                  <span>အရစ်ကျစာရင်းကြည့်ရန် (View Tracker) ➔</span>
                </div>
              </div>

              {/* Outstanding Debt */}
              <div 
                onClick={() => onNavigateTab('installments')}
                className={`p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.01] active:scale-95 hover:shadow-lg ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:border-amber-500' : 'bg-white border-amber-200/90 hover:border-amber-400 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Total Outstanding Debt (฿)
                  </span>
                  <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-800'}`}>
                    <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className={`mt-1 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-amber-400' : 'text-amber-700'}`}>
                  ฿{totalOutstandingDebt.toLocaleString()}
                </div>
                <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  Unpaid balance across {activeSales.length} active contracts
                </div>
                <div className="mt-1.5 sm:mt-2.5 text-[9px] sm:text-[10px] font-extrabold text-amber-600 dark:text-amber-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1 sm:pt-1.5">
                  <span>အရစ်ကျစာရင်းကြည့်ရန် (View Tracker) ➔</span>
                </div>
              </div>

              {/* Monthly Down Payments Collected */}
              <div 
                onClick={() => onNavigateTab('sales')}
                className={`p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.01] active:scale-95 hover:shadow-lg ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:border-orange-500' : 'bg-white border-orange-200/90 hover:border-orange-400 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Monthly Down Payment
                  </span>
                  <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-orange-500/15 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
                    <TrendingUp className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className={`mt-1 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`}>
                  ฿{monthlyDownPaymentSum.toLocaleString()}
                </div>
                <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  Across {monthlySales.length} sales this month • Stock: {totalStockAvailable} units
                </div>
                <div className="mt-1.5 sm:mt-2.5 text-[9px] sm:text-[10px] font-extrabold text-orange-600 dark:text-orange-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1 sm:pt-1.5">
                  <span>စာရင်းကြည့်ရန် (View Sales) ➔</span>
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent Activity Stream */}
      <div className={`p-2.5 sm:p-6 rounded-xl sm:rounded-3xl border transition-all ${
        theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-amber-200/80 shadow-xs'
      }`}>
        <div className="flex items-center justify-between mb-2 sm:mb-4">
          <h3 className={`font-bold text-xs sm:text-sm flex items-center gap-1.5 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
            Recent Sales Contracts
          </h3>
          <button
            onClick={() => onNavigateTab('sales')}
            className="text-[10px] sm:text-xs text-orange-600 font-extrabold hover:underline"
          >
            View All Sales &rarr;
          </button>
        </div>

        <div className="space-y-1.5 sm:space-y-3 text-xs">
          {sales.length === 0 ? (
            <div className="py-6 sm:py-8 text-center text-slate-500 font-medium text-xs">
              No sales recorded yet. Click "Create New Sale Contract" to get started.
            </div>
          ) : (
            <>
              {selectedDateFilter && displayedSales.length === 0 && (
                <div className="p-3 mb-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-300 text-center flex items-center justify-between text-xs">
                  <span>Selected Date ({selectedDateFilter}): No sales contracts found.</span>
                  <button
                    onClick={() => setSelectedDateFilter('')}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold hover:bg-amber-400 text-[10px]"
                  >
                    Show All Sales (စာရင်းအားလုံးကြည့်ရန်)
                  </button>
                </div>
              )}
              {sales.slice(0, 10).map((sale, idx) => (
                <div
                  key={`dash-sale-${sale.id}-${idx}`}
                  className={`p-2 sm:p-3.5 rounded-lg sm:rounded-2xl border flex items-center justify-between ${
                    theme === 'dark' 
                      ? 'bg-slate-800/40 border-slate-700/40' 
                      : 'bg-amber-50/70 border-amber-200/90 text-slate-900'
                  }`}
                >
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div className={`p-1 sm:p-2 rounded-lg font-mono font-black text-[10px] sm:text-xs ${
                      theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-800 border border-orange-200'
                    }`}>
                      {sale.id}
                    </div>
                    <div>
                      <h4 className={`font-bold text-xs sm:text-sm ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                        {sale.customerName} ({sale.customerPhone})
                      </h4>
                      <p className={`text-[10px] sm:text-[11px] font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        {sale.phoneModelName} ({sale.capacity}) • {sale.durationMonths} Months Plan
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`font-mono font-black text-xs sm:text-sm ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'}`}>
                      ฿{sale.downPaymentAmount.toLocaleString()} Down
                    </div>
                    <div className={`text-[9px] sm:text-[10px] font-medium flex items-center gap-1 justify-end ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      {sale.syncStatus === 'SYNCED' ? (
                        <span className="text-emerald-500 font-bold">✓ GSheet</span>
                      ) : (
                        <span className="text-amber-500 font-bold">Local</span>
                      )}
                      <span>• {new Date(sale.saleDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>

    </div>
  );
};
