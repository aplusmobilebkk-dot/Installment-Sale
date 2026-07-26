import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  BarChart3, 
  Calendar, 
  TrendingUp, 
  DollarSign, 
  Smartphone, 
  CreditCard, 
  Users, 
  ArrowUpRight, 
  Filter, 
  CheckCircle2, 
  Receipt,
  PieChart as PieIcon,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Trash2,
  AlertTriangle,
  Wallet
} from 'lucide-react';
import { SaleRecord, PhoneModel, StaffAccount } from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid, 
  Legend, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';

interface AnalyticsViewProps {
  sales: SaleRecord[];
  catalog: PhoneModel[];
  staffList: StaffAccount[];
  theme: 'light' | 'dark';
  onNavigateTab?: (tab: 'catalog' | 'sales' | 'installments' | 'staff' | 'analytics') => void;
  onUpdateSale?: (updatedSale: SaleRecord) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  sales,
  catalog,
  staffList,
  theme,
  onNavigateTab,
  onUpdateSale,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'sales' | 'payments' | 'staff'>('overview');
  const [isSalesListOpen, setIsSalesListOpen] = useState(false);
  const [isPaymentsListOpen, setIsPaymentsListOpen] = useState(false);
  const [deletingPaymentTarget, setDeletingPaymentTarget] = useState<{
    sale: SaleRecord;
    installmentNo: number;
    paidDate: string;
    amount: number;
  } | null>(null);

  const handleConfirmDeletePayment = () => {
    if (!deletingPaymentTarget || !onUpdateSale) return;

    const { sale, installmentNo } = deletingPaymentTarget;
    const targetSale = sales.find((s) => s.id === sale.id);
    if (!targetSale) return;

    const updatedInstallments = targetSale.installments.map((inst) => {
      if (inst.installmentNo === installmentNo) {
        return {
          ...inst,
          paidAmount: 0,
          paidDate: undefined,
          status: 'PENDING' as const,
          recordedByStaffId: undefined,
          recordedByStaffName: undefined,
          paymentMethod: undefined,
          transactionRef: undefined,
        };
      }
      return inst;
    });

    const allPaid = updatedInstallments.every((i) => i.status === 'PAID');
    const updatedSale: SaleRecord = {
      ...targetSale,
      installments: updatedInstallments,
      status: allPaid ? 'COMPLETED' : 'ACTIVE',
      syncStatus: 'PENDING_OFFLINE',
    };

    onUpdateSale(updatedSale);
    setDeletingPaymentTarget(null);
  };

  const handleCardClick = (subTab: 'sales' | 'payments') => {
    setActiveSubTab(subTab);
    setTimeout(() => {
      const el = document.getElementById(
        subTab === 'sales' ? 'analytics-sales-section' : 'analytics-payments-section'
      );
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };
  // Extract all available months (YYYY-MM) from sales date and paid installment dates
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    
    // Always include current month
    const now = new Date();
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    monthSet.add(currentYearMonth);

    sales.forEach((s) => {
      if (s.saleDate) {
        const d = new Date(s.saleDate);
        if (!isNaN(d.getTime())) {
          monthSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        }
      }
      s.installments?.forEach((inst) => {
        if (inst.paidDate) {
          const pd = new Date(inst.paidDate);
          if (!isNaN(pd.getTime())) {
            monthSet.add(`${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}`);
          }
        }
      });
    });

    return Array.from(monthSet).sort().reverse(); // Newest months first
  }, [sales]);

  // Filter Mode & Selected Date/Month states
  const [filterType, setFilterType] = useState<'month' | 'date' | 'range' | 'all'>('month');
  
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return now.toISOString().split('T')[0];
  });

  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Format month string into readable Burmese / English label
  const formatMonthLabel = (yearMonthStr: string) => {
    if (!yearMonthStr) return 'All Months';
    const [year, month] = yearMonthStr.split('-');
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr',
      'May', 'Jun', 'Jul', 'Aug',
      'Sep', 'Oct', 'Nov', 'Dec'
    ];
    const mIndex = parseInt(month, 10) - 1;
    return `${monthNames[mIndex] || month} ${year}`;
  };

  // Get human readable period description
  const periodLabel = useMemo(() => {
    if (filterType === 'all') return 'All-Time';
    if (filterType === 'month') return formatMonthLabel(selectedMonth);
    if (filterType === 'date') {
      if (!selectedDate) return 'Selected Date';
      const [y, m, d] = selectedDate.split('-');
      return `${d}/${m}/${y}`;
    }
    if (filterType === 'range') {
      if (!startDate && !endDate) return 'Custom Date Range';
      return `${startDate || 'Start'} ~ ${endDate || 'End'}`;
    }
    return 'Selected Period';
  }, [filterType, selectedMonth, selectedDate, startDate, endDate]);

  // Filter sales registered in selected period
  const salesInSelectedMonth = useMemo(() => {
    return sales.filter((s) => {
      if (!s.saleDate) return false;
      const dStr = s.saleDate.slice(0, 10); // YYYY-MM-DD

      if (filterType === 'month') {
        return selectedMonth ? s.saleDate.startsWith(selectedMonth) : true;
      }
      if (filterType === 'date') {
        return selectedDate ? dStr === selectedDate : true;
      }
      if (filterType === 'range') {
        if (startDate && dStr < startDate) return false;
        if (endDate && dStr > endDate) return false;
        return true;
      }
      return true; // 'all'
    });
  }, [sales, filterType, selectedMonth, selectedDate, startDate, endDate]);

  // Extract installments paid within the selected period
  const installmentsPaidInSelectedMonth = useMemo(() => {
    const paidList: {
      sale: SaleRecord;
      installmentNo: number;
      amount: number;
      paidDate: string;
    }[] = [];

    sales.forEach((s) => {
      s.installments?.forEach((inst) => {
        if (inst.status === 'PAID' && inst.paidDate) {
          const pDateStr = inst.paidDate.slice(0, 10);
          let matches = true;

          if (filterType === 'month') {
            matches = selectedMonth ? inst.paidDate.startsWith(selectedMonth) : true;
          } else if (filterType === 'date') {
            matches = selectedDate ? pDateStr === selectedDate : true;
          } else if (filterType === 'range') {
            if (startDate && pDateStr < startDate) matches = false;
            if (endDate && pDateStr > endDate) matches = false;
          }

          if (matches) {
            paidList.push({
              sale: s,
              installmentNo: inst.installmentNo,
              amount: inst.paidAmount || inst.amount,
              paidDate: inst.paidDate,
            });
          }
        }
      });
    });

    return paidList;
  }, [sales, filterType, selectedMonth, selectedDate, startDate, endDate]);

  // Calculations for Selected Month
  const phonesSoldInMonth = salesInSelectedMonth.length;
  const totalSalesValueInMonth = salesInSelectedMonth.reduce((acc, s) => acc + (s.totalContractValue || 0), 0);
  const downPaymentCollectedInMonth = salesInSelectedMonth.reduce((acc, s) => acc + (s.downPaymentAmount || 0), 0);
  const installmentsCollectedInMonth = installmentsPaidInSelectedMonth.reduce((acc, item) => acc + item.amount, 0);
  const totalCashInflowInMonth = downPaymentCollectedInMonth + installmentsCollectedInMonth;

  // Customer Total Remaining Balance across all sales
  const totalRemainingBalanceAllCustomers = useMemo(() => {
    return sales.reduce((acc, s) => {
      if (s.status === 'CANCELLED') return acc;
      const unpaid = s.installments?.reduce((iSum, i) => (i.status !== 'PAID' ? iSum + (i.amount - (i.paidAmount || 0)) : iSum), 0) || 0;
      return acc + unpaid;
    }, 0);
  }, [sales]);

  // Monthly Overview Charts Data (Past 6 months trend)
  const monthlyTrendData = useMemo(() => {
    const monthsMap: Record<string, { month: string; salesCount: number; salesValue: number; downPayments: number; installments: number; totalCash: number }> = {};

    // Sort available months chronologically for chart
    const sortedMonths = [...availableMonths].sort();

    sortedMonths.forEach((mKey) => {
      const [y, m] = mKey.split('-');
      const shortLabel = `${m}/${y.slice(2)}`;

      monthsMap[mKey] = {
        month: shortLabel,
        salesCount: 0,
        salesValue: 0,
        downPayments: 0,
        installments: 0,
        totalCash: 0,
      };
    });

    sales.forEach((s) => {
      if (s.saleDate) {
        const mKey = s.saleDate.slice(0, 7);
        if (monthsMap[mKey]) {
          monthsMap[mKey].salesCount += 1;
          monthsMap[mKey].salesValue += s.totalContractValue || 0;
          monthsMap[mKey].downPayments += s.downPaymentAmount || 0;
          monthsMap[mKey].totalCash += s.downPaymentAmount || 0;
        }
      }

      s.installments?.forEach((inst) => {
        if (inst.status === 'PAID' && inst.paidDate) {
          const mKey = inst.paidDate.slice(0, 7);
          if (monthsMap[mKey]) {
            const amt = inst.paidAmount || inst.amount;
            monthsMap[mKey].installments += amt;
            monthsMap[mKey].totalCash += amt;
          }
        }
      });
    });

    return Object.values(monthsMap);
  }, [sales, availableMonths]);

  // Model sales distribution & top selling models ranking in selected period
  const topSellingModels = useMemo(() => {
    const map: Record<string, { count: number; totalRevenue: number }> = {};
    salesInSelectedMonth.forEach((s) => {
      const modelName = s.phoneModelName || 'Unknown Model';
      if (!map[modelName]) {
        map[modelName] = { count: 0, totalRevenue: 0 };
      }
      map[modelName].count += 1;
      map[modelName].totalRevenue += s.totalContractValue || 0;
    });

    const totalSold = salesInSelectedMonth.length;

    return Object.entries(map)
      .map(([name, { count, totalRevenue }]) => ({
        name,
        count,
        totalRevenue,
        percentage: totalSold > 0 ? Math.round((count / totalSold) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count || b.totalRevenue - a.totalRevenue);
  }, [salesInSelectedMonth]);

  const modelDistributionInMonth = topSellingModels;

  // Staff performance in selected month
  const staffPerformanceInMonth = useMemo(() => {
    const map: Record<string, { staffName: string; salesCount: number; downPaymentCollected: number; totalSalesValue: number }> = {};

    staffList.forEach((st) => {
      map[st.id] = {
        staffName: st.name,
        salesCount: 0,
        downPaymentCollected: 0,
        totalSalesValue: 0,
      };
    });

    salesInSelectedMonth.forEach((s) => {
      const stId = s.staffId || 'UNKNOWN';
      if (!map[stId]) {
        map[stId] = {
          staffName: s.staffName || 'Staff Member',
          salesCount: 0,
          downPaymentCollected: 0,
          totalSalesValue: 0,
        };
      }
      map[stId].salesCount += 1;
      map[stId].downPaymentCollected += s.downPaymentAmount || 0;
      map[stId].totalSalesValue += s.totalContractValue || 0;
    });

    return Object.values(map).filter((item) => item.salesCount > 0 || staffList.length <= 3);
  }, [salesInSelectedMonth, staffList]);

  const PIE_COLORS = ['#F97316', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B', '#06B6D4'];

  return (
    <div className="space-y-6">
      
      {/* Page Header with Title and Compact Date Filter */}
      <div className={`p-3.5 sm:p-4 rounded-2xl border shadow-md relative overflow-hidden transition-all ${
        theme === 'dark'
          ? 'bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 border-slate-800 text-slate-100'
          : 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 border-orange-400 text-white shadow-orange-950/10'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-white/10 backdrop-blur-md shrink-0">
              <PieIcon className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                <span>Monthly Analytics & Financial Summary</span>
              </h2>
              <p className={`text-[11px] font-medium hidden sm:block ${
                theme === 'dark' ? 'text-slate-300' : 'text-orange-100'
              }`}>
                Sales, down payments, installment collections & staff reports
              </p>
            </div>
          </div>

          {/* Compact Date & Period Selection Widget */}
          <div className={`p-2.5 rounded-xl border backdrop-blur-xl flex flex-col space-y-2 shrink-0 max-w-full overflow-hidden ${
            theme === 'dark' 
              ? 'bg-slate-950/80 border-slate-700/80 text-slate-100' 
              : 'bg-slate-950/85 border-slate-800 text-white shadow-lg'
          }`}>
            <div className="flex items-center justify-between gap-2 overflow-x-auto">
              {/* Filter Mode Selector Pills */}
              <div className="flex items-center space-x-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setFilterType('month')}
                  className={`px-2 py-0.5 rounded transition-all text-center ${
                    filterType === 'month'
                      ? 'bg-amber-400 text-slate-950 font-black shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('date')}
                  className={`px-2 py-0.5 rounded transition-all text-center ${
                    filterType === 'date'
                      ? 'bg-amber-400 text-slate-950 font-black shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('range')}
                  className={`px-2 py-0.5 rounded transition-all text-center ${
                    filterType === 'range'
                      ? 'bg-amber-400 text-slate-950 font-black shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Range
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('all')}
                  className={`px-2 py-0.5 rounded transition-all text-center ${
                    filterType === 'all'
                      ? 'bg-amber-400 text-slate-950 font-black shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All
                </button>
              </div>

              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 whitespace-nowrap shrink-0">
                {periodLabel}
              </span>
            </div>

            {/* Dynamic Controls Based on Filter Mode */}
            {filterType === 'month' && (
              <div className="flex flex-wrap items-center gap-1.5 w-full">
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => {
                    if (e.target.value) setSelectedMonth(e.target.value);
                  }}
                  onClick={(e) => {
                    try {
                      if ('showPicker' in e.currentTarget) {
                        (e.currentTarget as any).showPicker();
                      }
                    } catch (err) {}
                  }}
                  className="flex-1 min-w-[100px] px-2 py-1 rounded-lg text-xs font-mono font-bold bg-slate-900 border border-slate-700 text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />

                <select
                  id="analytics-month-selector"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="flex-1 min-w-[85px] px-1.5 py-1 rounded-lg text-xs font-bold bg-slate-900 border border-slate-700 text-slate-200 cursor-pointer focus:outline-none"
                >
                  {availableMonths.map((m) => (
                    <option key={`month-opt-${m}`} value={m}>
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setFilterType('month');
                    const now = new Date();
                    setSelectedMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-yellow-300 text-slate-950 text-xs font-black shrink-0 whitespace-nowrap transition-all active:scale-95 shadow"
                >
                  This Month
                </button>
              </div>
            )}

            {filterType === 'date' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  onClick={(e) => {
                    try {
                      if ('showPicker' in e.currentTarget) {
                        (e.currentTarget as any).showPicker();
                      }
                    } catch (err) {}
                  }}
                  className="w-full px-2 py-1 rounded-lg text-xs font-mono font-bold bg-slate-900 border border-slate-700 text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setFilterType('date');
                    const now = new Date();
                    setSelectedDate(now.toISOString().split('T')[0]);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-yellow-300 text-slate-950 text-xs font-black shrink-0 transition-all active:scale-95 shadow"
                >
                  Today
                </button>
              </div>
            )}

            {filterType === 'range' && (
              <div className="flex items-center space-x-1.5 text-xs">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  onClick={(e) => {
                    try {
                      if ('showPicker' in e.currentTarget) {
                        (e.currentTarget as any).showPicker();
                      }
                    } catch (err) {}
                  }}
                  className="w-full px-2 py-1 rounded-lg text-xs font-mono font-bold bg-slate-900 border border-slate-700 text-amber-300 focus:outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                  placeholder="Start"
                />
                <span className="text-slate-500 font-bold">~</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  onClick={(e) => {
                    try {
                      if ('showPicker' in e.currentTarget) {
                        (e.currentTarget as any).showPicker();
                      }
                    } catch (err) {}
                  }}
                  className="w-full px-2 py-1 rounded-lg text-xs font-mono font-bold bg-slate-900 border border-slate-700 text-amber-300 focus:outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                  placeholder="End"
                />
              </div>
            )}

            {filterType === 'all' && (
              <div className="text-[11px] text-amber-300 font-bold text-center py-0.5 bg-slate-900/80 rounded-lg border border-slate-800">
                Showing all historical sales records & payments.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top 6 Key Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-4">
        
        {/* 1. Phones Sold Count */}
        <div 
          onClick={() => handleCardClick('sales')}
          className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] active:scale-95 hover:shadow-lg ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 hover:border-orange-500' 
              : 'bg-white border-orange-200/90 hover:border-orange-400 shadow-md shadow-orange-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Phones Sold
            </span>
            <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-orange-500/15 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
              <Smartphone className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className={`mt-1.5 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`}>
            {phonesSoldInMonth} Units
          </div>
          <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Sales in {formatMonthLabel(selectedMonth).split(' ')[0]}
          </div>
          <div className="mt-2 sm:mt-3 text-[9px] sm:text-[10px] font-extrabold text-orange-600 dark:text-orange-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span className="flex items-center gap-0.5 sm:gap-1 group-hover:underline">
              <span>View list</span>
              <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

        {/* 2. Total Sales Contract Value */}
        <div 
          onClick={() => handleCardClick('sales')}
          className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] active:scale-95 hover:shadow-lg ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 hover:border-amber-500' 
              : 'bg-white border-amber-200/90 hover:border-amber-400 shadow-md shadow-amber-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Total Sales Value
            </span>
            <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
              <DollarSign className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className={`mt-1.5 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>
            ฿{totalSalesValueInMonth.toLocaleString()}
          </div>
          <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Full contract values
          </div>
          <div className="mt-2 sm:mt-3 text-[9px] sm:text-[10px] font-extrabold text-amber-600 dark:text-amber-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span className="flex items-center gap-0.5 sm:gap-1 group-hover:underline">
              <span>View list</span>
              <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

        {/* 3. Down Payment Collected */}
        <div 
          onClick={() => handleCardClick('sales')}
          className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] active:scale-95 hover:shadow-lg ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 hover:border-emerald-500' 
              : 'bg-white border-emerald-200/90 hover:border-emerald-400 shadow-md shadow-emerald-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Down Payment
            </span>
            <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-700'}`}>
              <TrendingUp className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className={`mt-1.5 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
            ฿{downPaymentCollectedInMonth.toLocaleString()}
          </div>
          <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Upfront collected
          </div>
          <div className="mt-2 sm:mt-3 text-[9px] sm:text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span className="flex items-center gap-0.5 sm:gap-1 group-hover:underline">
              <span>View list</span>
              <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

        {/* 4. Installments Received in Month */}
        <div 
          onClick={() => handleCardClick('payments')}
          className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] active:scale-95 hover:shadow-lg ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 hover:border-blue-500' 
              : 'bg-white border-blue-200/90 hover:border-blue-400 shadow-md shadow-blue-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Installments Paid
            </span>
            <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
              <CreditCard className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className={`mt-1.5 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
            ฿{installmentsCollectedInMonth.toLocaleString()}
          </div>
          <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            {installmentsPaidInSelectedMonth.length} payments collected
          </div>
          <div className="mt-2 sm:mt-3 text-[9px] sm:text-[10px] font-extrabold text-blue-600 dark:text-blue-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span className="flex items-center gap-0.5 sm:gap-1 group-hover:underline">
              <span>View list</span>
              <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

        {/* 5. Total Cash Inflow in Month */}
        <div 
          onClick={() => handleCardClick('payments')}
          className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] active:scale-95 hover:shadow-lg ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 hover:border-purple-500' 
              : 'bg-white border-purple-200/90 hover:border-purple-400 shadow-md shadow-purple-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Total Cash Inflow
            </span>
            <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-purple-500/15 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
              <Receipt className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className={`mt-1.5 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-purple-400' : 'text-purple-700'}`}>
            ฿{totalCashInflowInMonth.toLocaleString()}
          </div>
          <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Down + Installments
          </div>
          <div className="mt-2 sm:mt-3 text-[9px] sm:text-[10px] font-extrabold text-purple-600 dark:text-purple-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span className="flex items-center gap-0.5 sm:gap-1 group-hover:underline">
              <span>View list</span>
              <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

        {/* 6. Total Remaining Balance */}
        <div 
          onClick={() => {
            if (onNavigateTab) onNavigateTab('installments');
            else handleCardClick('payments');
          }}
          className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer group hover:scale-[1.02] active:scale-95 hover:shadow-lg ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 hover:border-rose-500' 
              : 'bg-white border-rose-200/90 hover:border-rose-400 shadow-md shadow-rose-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] sm:text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Total Remain Balance
            </span>
            <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-transform group-hover:scale-110 ${theme === 'dark' ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-100 text-rose-700'}`}>
              <Wallet className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className={`mt-1.5 sm:mt-3 font-mono font-black text-lg sm:text-2xl ${theme === 'dark' ? 'text-rose-400' : 'text-rose-600'}`}>
            ฿{totalRemainingBalanceAllCustomers.toLocaleString()}
          </div>
          <div className={`mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Customer လက်ကျန်ငွေ
          </div>
          <div className="mt-2 sm:mt-3 text-[9px] sm:text-[10px] font-extrabold text-rose-600 dark:text-rose-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span className="flex items-center gap-0.5 sm:gap-1 group-hover:underline">
              <span>View list</span>
              <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

      </div>

      {/* Navigation Sub-Tabs for Deep Dive Analytics */}
      <div className={`flex items-center space-x-2 border-b pb-2 overflow-x-auto no-scrollbar ${
        theme === 'dark' ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
            activeSubTab === 'overview'
              ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
              : theme === 'dark'
                ? 'bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Monthly Trends & Charts</span>
        </button>

        <button
          onClick={() => setActiveSubTab('sales')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
            activeSubTab === 'sales'
              ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
              : theme === 'dark'
                ? 'bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Month Sales Ledger ({salesInSelectedMonth.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('payments')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
            activeSubTab === 'payments'
              ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
              : theme === 'dark'
                ? 'bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Installment Collections ({installmentsPaidInSelectedMonth.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('staff')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap ${
            activeSubTab === 'staff'
              ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
              : theme === 'dark'
                ? 'bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Staff Performance</span>
        </button>
      </div>

      {/* Sub-Tab 1: Overview & Charts */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Month-by-Month Cash Inflow & Sales Trend Chart */}
          <div className={`lg:col-span-2 p-6 rounded-3xl border transition-all ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-orange-200/90 shadow-md shadow-orange-500/5'
          }`}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className={`font-extrabold text-base ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                  Monthly Revenue & Cash Inflow Trend
                </h3>
                <p className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  Comparison of Down Payments collected vs Monthly Installments collected across months.
                </p>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#334155' : '#E2E8F0'} />
                  <XAxis dataKey="month" stroke={theme === 'dark' ? '#94A3B8' : '#64748B'} fontSize={12} />
                  <YAxis stroke={theme === 'dark' ? '#94A3B8' : '#64748B'} fontSize={11} tickFormatter={(v) => `฿${v / 1000}k`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                      borderColor: theme === 'dark' ? '#334155' : '#CBD5E1',
                      borderRadius: '16px',
                      color: theme === 'dark' ? '#F8FAFC' : '#0F172A',
                      fontWeight: 'bold',
                      fontSize: '12px'
                    }}
                    formatter={(val: number) => [`฿${val.toLocaleString()}`, '']}
                  />
                  <Legend />
                  <Bar dataKey="downPayments" name="Down Payment Collection" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="installments" name="Monthly Installments Paid" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Model Distribution Pie Chart & Top Selling Models Ranking */}
          <div className={`p-6 rounded-3xl border transition-all flex flex-col ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-orange-200/90 shadow-md shadow-orange-500/5'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className={`font-extrabold text-base ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                  ရောင်းအားအကောင်းဆုံး ဖုန်း မော်ဒယ်များ (Top Models)
                </h3>
                <p className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  {filterType === 'month' ? formatMonthLabel(selectedMonth) : 'ရွေးချယ်ထားသောကာလ'} - ရောင်းအား အစဉ်လိုက်
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-black">
                Ranked
              </span>
            </div>

            {topSellingModels.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400">
                <Smartphone className="w-12 h-12 stroke-1 text-slate-500 mb-2 opacity-50" />
                <p className="text-xs font-bold">No sales records in this period</p>
              </div>
            ) : (
              <div className="flex flex-col space-y-4">
                {/* Donut Chart */}
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={topSellingModels}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={65}
                        innerRadius={38}
                        paddingAngle={4}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {topSellingModels.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                          borderColor: theme === 'dark' ? '#334155' : '#CBD5E1',
                          borderRadius: '12px',
                          fontWeight: 'bold',
                          fontSize: '12px'
                        }}
                        formatter={(val: number) => [`${val} လုံး (Units)`, 'ရောင်းအား']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Ranked List */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {topSellingModels.map((item, idx) => {
                    const rankBadgeStyles = [
                      'bg-amber-500 text-white shadow-amber-500/30 ring-2 ring-amber-400/30', // #1 Gold
                      'bg-slate-400 text-white shadow-slate-400/30 ring-2 ring-slate-300/30', // #2 Silver
                      'bg-amber-700 text-white shadow-amber-700/30 ring-2 ring-amber-600/30', // #3 Bronze
                    ];
                    const defaultRankStyle = theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-700';

                    return (
                      <div
                        key={`top-model-${item.name}-${idx}`}
                        className={`p-2.5 rounded-2xl border transition-all ${
                          theme === 'dark' ? 'bg-slate-800/50 border-slate-700/60' : 'bg-slate-50 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center space-x-2.5">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shadow-xs ${
                              idx < 3 ? rankBadgeStyles[idx] : defaultRankStyle
                            }`}>
                              #{idx + 1}
                            </span>
                            <div>
                              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                                {item.name}
                              </h4>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                Total: ฿{item.totalRevenue.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-black text-orange-600 dark:text-orange-400">
                              {item.count} လုံး
                            </span>
                            <div className="text-[10px] font-extrabold text-slate-400">
                              {item.percentage}% share
                            </div>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${item.percentage}%`,
                              backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Sub-Tab 2: Sales Ledger in Selected Month */}
      {(activeSubTab === 'sales' || activeSubTab === 'overview') && (
        <div id="analytics-sales-section" className={`p-6 rounded-3xl border transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-orange-200/90 shadow-md shadow-orange-500/5'
        }`}>
          <div 
            onClick={() => setIsSalesListOpen(!isSalesListOpen)}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none group"
          >
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-xl transition-colors ${
                theme === 'dark' ? 'bg-slate-800 group-hover:bg-slate-700 text-orange-400' : 'bg-orange-50 group-hover:bg-orange-100 text-orange-600'
              }`}>
                {isSalesListOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </div>
              <div>
                <h3 className={`font-extrabold text-base flex items-center gap-2 ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                  Sales Contracts in {formatMonthLabel(selectedMonth)}
                </h3>
                <p className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  List of all phone installment contracts registered in this selected month. ({isSalesListOpen ? 'Click to hide list' : 'Click to show list'})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                theme === 'dark' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 'bg-orange-100 text-orange-800 border-orange-200'
              }`}>
                Total Sales: {salesInSelectedMonth.length} Contracts
              </div>
              <div className={`p-1.5 rounded-full border text-xs ${
                theme === 'dark' ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500'
              }`}>
                {isSalesListOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </div>
          </div>

          {isSalesListOpen && (
            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              {salesInSelectedMonth.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Receipt className="w-12 h-12 mx-auto stroke-1 opacity-40 mb-2" />
                  <p className="text-sm font-bold">No sales contracts found for the selected month.</p>
                  <p className="text-xs text-slate-500 mt-1">Please select another period or month from above.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-extrabold ${
                        theme === 'dark' ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
                      }`}>
                        <th className="py-3 px-3">Voucher #</th>
                        <th className="py-3 px-3">Date</th>
                        <th className="py-3 px-3">Customer</th>
                        <th className="py-3 px-3">Phone Model</th>
                        <th className="py-3 px-3">Down Payment</th>
                        <th className="py-3 px-3">Monthly Rate</th>
                        <th className="py-3 px-3">Staff</th>
                        <th className="py-3 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {salesInSelectedMonth.map((s, idx) => {
                        const isCompleted = s.status === 'COMPLETED' || (s.installments && s.installments.length > 0 && s.installments.every((i) => i.status === 'PAID'));
                        return (
                          <tr
                            key={`analytics-sale-${s.id}-${idx}`}
                            className={`transition-colors font-medium ${
                              isCompleted
                                ? theme === 'dark'
                                  ? 'bg-emerald-950/60 hover:bg-emerald-900/50 text-slate-200'
                                  : 'bg-[#d1fadf] hover:bg-[#c3f6d7] text-slate-950 font-medium'
                                : theme === 'dark'
                                  ? 'text-slate-200 hover:bg-slate-800/50'
                                  : 'text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                          <td className="py-3 px-3 font-mono font-bold text-orange-600 dark:text-orange-400">
                            {s.id}
                          </td>
                          <td className="py-3 px-3 font-mono">
                            {new Date(s.saleDate).toLocaleDateString('en-GB')}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold">{s.customerName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{s.customerPhone}</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-extrabold">{s.phoneModelName}</div>
                            <div className="text-[10px] text-slate-400">{s.color} • {s.capacity}</div>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            ฿{s.downPaymentAmount.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                            ฿{s.monthlyInstallmentAmount.toLocaleString()} /mo ({s.durationMonths}m)
                          </td>
                          <td className="py-3 px-3 text-slate-500 font-bold">
                            {s.staffName || 'Admin'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              s.status === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            }`}>
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: Installment Collections in Selected Month */}
      {(activeSubTab === 'payments' || activeSubTab === 'overview') && (
        <div id="analytics-payments-section" className={`p-6 rounded-3xl border transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-orange-200/90 shadow-md shadow-orange-500/5'
        }`}>
          <div 
            onClick={() => setIsPaymentsListOpen(!isPaymentsListOpen)}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none group"
          >
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-xl transition-colors ${
                theme === 'dark' ? 'bg-slate-800 group-hover:bg-slate-700 text-blue-400' : 'bg-blue-50 group-hover:bg-blue-100 text-blue-600'
              }`}>
                {isPaymentsListOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </div>
              <div>
                <h3 className={`font-extrabold text-base flex items-center gap-2 ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                  Installment Payments Collected in {formatMonthLabel(selectedMonth)}
                </h3>
                <p className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  Log of monthly installment payments collected from customers during this month. ({isPaymentsListOpen ? 'Click to hide list' : 'Click to show list'})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                theme === 'dark' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-blue-100 text-blue-800 border-blue-200'
              }`}>
                Collected Amount: ฿{installmentsCollectedInMonth.toLocaleString()}
              </div>
              <div className={`p-1.5 rounded-full border text-xs ${
                theme === 'dark' ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500'
              }`}>
                {isPaymentsListOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </div>
          </div>

          {isPaymentsListOpen && (
            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              {installmentsPaidInSelectedMonth.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <CreditCard className="w-12 h-12 mx-auto stroke-1 opacity-40 mb-2" />
                  <p className="text-sm font-bold">No installment payments collected for this period.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-extrabold ${
                        theme === 'dark' ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
                      }`}>
                        <th className="py-3 px-3">Paid Date</th>
                        <th className="py-3 px-3">Voucher #</th>
                        <th className="py-3 px-3">Customer</th>
                        <th className="py-3 px-3">Phone Model</th>
                        <th className="py-3 px-3">Installment #</th>
                        <th className="py-3 px-3 text-right">Paid Amount</th>
                        <th className="py-3 px-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {installmentsPaidInSelectedMonth.map((item, idx) => (
                        <tr key={`${item.sale.id}-inst-${item.installmentNo}-${idx}`} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors font-medium ${
                          theme === 'dark' ? 'text-slate-200' : 'text-slate-800'
                        }`}>
                          <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {new Date(item.paidDate).toLocaleDateString('en-GB')}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold">
                            {item.sale.id}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold">{item.sale.customerName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{item.sale.customerPhone}</div>
                          </td>
                          <td className="py-3 px-3 font-extrabold">
                            {item.sale.phoneModelName}
                          </td>
                          <td className="py-3 px-3 font-bold">
                            Month {item.installmentNo} of {item.sale.durationMonths}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                            ฿{item.amount.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setDeletingPaymentTarget({
                                sale: item.sale,
                                installmentNo: item.installmentNo,
                                paidDate: item.paidDate,
                                amount: item.amount,
                              })}
                              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              title="Delete this payment record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Delete Payment Confirmation Modal */}
      {deletingPaymentTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className={`w-full max-w-md p-6 rounded-3xl shadow-2xl border ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center space-x-3 text-rose-500 mb-4">
              <div className="p-3 rounded-2xl bg-rose-500/10">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold">Confirm Delete Payment</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Are you sure you want to delete this installment payment record for <strong className="text-slate-900 dark:text-white">Voucher #{deletingPaymentTarget.sale.id}</strong> ({deletingPaymentTarget.sale.customerName})?
            </p>
            <div className={`p-3 rounded-2xl border mb-6 text-xs space-y-1.5 ${
              theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex justify-between">
                <span className="text-slate-400">Installment Term:</span>
                <span className="font-bold">Month {deletingPaymentTarget.installmentNo} of {deletingPaymentTarget.sale.durationMonths}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Paid Amount:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">฿{deletingPaymentTarget.amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Paid Date:</span>
                <span className="font-mono">{new Date(deletingPaymentTarget.paidDate).toLocaleDateString('en-GB')}</span>
              </div>
            </div>
            <div className="flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setDeletingPaymentTarget(null)}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePayment}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 transition-all cursor-pointer"
              >
                Delete Payment Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Staff Performance Breakdown in Selected Month */}
      {(activeSubTab === 'staff' || activeSubTab === 'overview') && (
        <div className={`p-6 rounded-3xl border transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-orange-200/90 shadow-md shadow-orange-500/5'
        }`}>
          <div className="mb-6">
            <h3 className={`font-extrabold text-base ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
              Staff Sales Performance in {formatMonthLabel(selectedMonth)}
            </h3>
            <p className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Sales count and down payment collected per staff member in selected month.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {staffPerformanceInMonth.map((st, idx) => (
              <div key={`staff-perf-${st.staffName}-${idx}`} className={`p-4 rounded-2xl border transition-all ${
                theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/20 text-purple-600 flex items-center justify-center font-black text-sm">
                    {st.staffName.charAt(0)}
                  </div>
                  <div>
                    <h4 className={`font-black text-sm ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                      {st.staffName}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-bold">
                      {st.salesCount} Sales Contracts
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 border-t pt-3 text-xs dark:border-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Down Payment Collected:</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      ฿{st.downPaymentCollected.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Contract Value:</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      ฿{st.totalSalesValue.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
