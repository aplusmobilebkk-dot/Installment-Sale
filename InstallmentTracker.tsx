import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  CreditCard, 
  Search, 
  Phone, 
  Smartphone, 
  ShieldCheck, 
  X,
  Receipt,
  ChevronDown,
  ChevronUp,
  Layers,
  Calendar,
  Hourglass,
  Edit3,
  Trash2,
  Siren,
  BellRing
} from 'lucide-react';
import { SaleRecord, PaymentInstallment, StaffAccount } from '../types';

interface InstallmentTrackerProps {
  sales: SaleRecord[];
  theme: 'light' | 'dark';
  activeStaff: StaffAccount | null;
  onUpdateSale: (updatedSale: SaleRecord) => void;
  onViewVoucher: (sale: SaleRecord) => void;
  onDeleteSale?: (saleId: string) => void;
}

export const InstallmentTracker: React.FC<InstallmentTrackerProps> = ({
  sales,
  theme,
  activeStaff,
  onUpdateSale,
  onViewVoucher,
  onDeleteSale,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'ACTIVE' | 'OVERDUE' | 'DUE' | 'COMPLETED'>('ALL');

  // Track expanded contract sale IDs
  const [expandedSaleIds, setExpandedSaleIds] = useState<Set<string>>(new Set());

  // Selected Installment Modal State for recording a payment
  const [activePaymentSale, setActivePaymentSale] = useState<SaleRecord | null>(null);
  const [selectedInstallment, setSelectedInstallment] = useState<PaymentInstallment | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('PromptPay');
  const [transactionRef, setTransactionRef] = useState('');

  // Delete modal state
  const [deletingSale, setDeletingSale] = useState<SaleRecord | null>(null);
  const [deletingPaymentTarget, setDeletingPaymentTarget] = useState<{
    sale: SaleRecord;
    installmentNo: number;
    amount: number;
    paidDate?: string;
  } | null>(null);

  const handleConfirmDeletePayment = () => {
    if (!deletingPaymentTarget) return;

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

  // Edit Customer Modal state
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNrc, setEditNrc] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editLineId, setEditLineId] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editSerialNo, setEditSerialNo] = useState('');
  const [editImei, setEditImei] = useState('');
  const [editSaleDate, setEditSaleDate] = useState('');
  const [editDueDates, setEditDueDates] = useState<{ [key: number]: string }>({});

  const today = new Date().toISOString().slice(0, 10);

  const handleOpenEditModal = (sale: SaleRecord) => {
    setEditingSale(sale);
    setEditName(sale.customerName || '');
    setEditPhone(sale.customerPhone || '');
    setEditNrc(sale.customerNrc || '');
    setEditAddress(sale.customerAddress || '');
    setEditLineId(sale.lineId || sale.socialMedia || '');
    setEditColor(sale.color || '');
    setEditSerialNo(sale.serialNo || '');
    setEditImei(sale.imei || '');

    // Format saleDate for input type="date"
    const rawDate = sale.saleDate ? sale.saleDate.substring(0, 10) : new Date().toISOString().substring(0, 10);
    setEditSaleDate(rawDate);

    // Extract installment due dates
    const dueDatesMap: { [key: number]: string } = {};
    if (sale.installments && sale.installments.length > 0) {
      sale.installments.forEach((inst) => {
        dueDatesMap[inst.installmentNo] = inst.dueDate ? inst.dueDate.substring(0, 10) : '';
      });
    }
    setEditDueDates(dueDatesMap);
  };

  const handleRecalculateDueDates = (baseDateStr: string) => {
    if (!baseDateStr || !editingSale) return;
    const baseDate = new Date(baseDateStr);
    if (isNaN(baseDate.getTime())) return;

    const newMap: { [key: number]: string } = {};
    editingSale.installments.forEach((inst) => {
      const d = new Date(baseDate);
      d.setMonth(d.getMonth() + inst.installmentNo);
      newMap[inst.installmentNo] = d.toISOString().substring(0, 10);
    });
    setEditDueDates(newMap);
  };

  const handleSaveEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;

    const updatedInstallments = editingSale.installments.map((inst) => {
      const newDueDate = editDueDates[inst.installmentNo];
      return {
        ...inst,
        dueDate: newDueDate || inst.dueDate,
      };
    });

    const updatedSale: SaleRecord = {
      ...editingSale,
      saleDate: editSaleDate || editingSale.saleDate,
      customerName: editName.trim() || editingSale.customerName,
      customerPhone: editPhone.trim() || editingSale.customerPhone,
      customerNrc: editNrc.trim(),
      customerAddress: editAddress.trim(),
      lineId: editLineId.trim(),
      color: editColor.trim() || editingSale.color,
      serialNo: editSerialNo.trim(),
      imei: editImei.trim(),
      installments: updatedInstallments,
    };

    onUpdateSale(updatedSale);
    setEditingSale(null);
  };

  const toggleExpandSale = (saleId: string) => {
    setExpandedSaleIds((prev) => {
      const next = new Set(prev);
      if (next.has(saleId)) {
        next.delete(saleId);
      } else {
        next.add(saleId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedSaleIds(new Set(sales.map((s) => s.id)));
  };

  const collapseAll = () => {
    setExpandedSaleIds(new Set());
  };

  // Filter sales based on search query and status tab
  const filteredSales = sales.filter((sale) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      sale.customerName.toLowerCase().includes(q) ||
      sale.customerPhone.includes(searchQuery) ||
      sale.id.toLowerCase().includes(q) ||
      sale.phoneModelName.toLowerCase().includes(q) ||
      (sale.imei && sale.imei.toLowerCase().includes(q)) ||
      (sale.serialNo && sale.serialNo.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    const hasOverdue = sale.installments.some((i) => i.status !== 'PAID' && i.dueDate < today);
    const isCompleted = sale.installments.every((i) => i.status === 'PAID');
    const hasUnpaid = sale.installments.some((i) => i.status !== 'PAID');

    if (filterType === 'ACTIVE') return hasUnpaid;
    if (filterType === 'OVERDUE') return hasOverdue;
    if (filterType === 'DUE') return hasUnpaid && !hasOverdue;
    if (filterType === 'COMPLETED') return isCompleted;

    return true;
  });

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePaymentSale || !selectedInstallment) return;

    // Update the installment status to PAID
    const updatedInstallments = activePaymentSale.installments.map((inst) => {
      if (inst.installmentNo === selectedInstallment.installmentNo) {
        return {
          ...inst,
          paidAmount: inst.amount,
          paidDate: new Date().toISOString(),
          status: 'PAID' as const,
          recordedByStaffId: activeStaff?.id || 'STF-000',
          recordedByStaffName: activeStaff?.name || 'Staff',
          paymentMethod,
          transactionRef,
        };
      }
      return inst;
    });

    // Check if all installments are paid
    const allPaid = updatedInstallments.every((i) => i.status === 'PAID');

    const updatedSale: SaleRecord = {
      ...activePaymentSale,
      installments: updatedInstallments,
      status: allPaid ? 'COMPLETED' : 'ACTIVE',
      syncStatus: 'PENDING_OFFLINE', // Re-sync to Google Sheet with updated payments
    };

    onUpdateSale(updatedSale);
    setActivePaymentSale(null);
    setSelectedInstallment(null);
  };

  // Calculate current month installment collection metrics for top KPI summary
  const currentMonthKey = new Date().toISOString().substring(0, 7);
  const currentMonthLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  let currentMonthCollectedAmount = 0;
  let currentMonthCollectedCount = 0;
  let totalOutstandingDebt = 0;
  let activeContractsCount = 0;

  sales.forEach((s) => {
    if (s.status !== 'CANCELLED') {
      let hasUnpaid = false;
      (s.installments || []).forEach((inst) => {
        if (inst.status === 'PAID') {
          const pMonth = (inst.paidDate || s.saleDate || '').substring(0, 7);
          if (pMonth === currentMonthKey) {
            currentMonthCollectedAmount += inst.paidAmount || inst.amount || 0;
            currentMonthCollectedCount += 1;
          }
        } else {
          hasUnpaid = true;
          totalOutstandingDebt += inst.amount - (inst.paidAmount || 0);
        }
      });
      if (hasUnpaid) {
        activeContractsCount += 1;
      }
    }
  });

  return (
    <div className="space-y-6">
      
      {/* Top KPI Summary Bar - 3 Columns on Mobile for ultra compact height */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
        <div className={`p-2 sm:p-4 rounded-lg sm:rounded-2xl border transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-blue-50/90 border-blue-300 shadow-xs'
        }`}>
          <div className="text-[9px] sm:text-[11px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center justify-between">
            <span className="truncate">Collected</span>
            <span className="p-0.5 sm:p-1 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
              <CreditCard className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
          </div>
          <div className="text-xs min-[380px]:text-sm sm:text-xl font-mono font-black text-blue-700 dark:text-blue-400 mt-1">
            ฿{currentMonthCollectedAmount.toLocaleString()}
          </div>
          <div className="hidden sm:block text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-400 font-bold mt-0.5">
            {currentMonthCollectedCount} payments
          </div>
        </div>

        <div className={`p-2 sm:p-4 rounded-lg sm:rounded-2xl border transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-amber-50/90 border-amber-300 shadow-xs'
        }`}>
          <div className="text-[9px] sm:text-[11px] font-black text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center justify-between">
            <span className="truncate">Debt Balance</span>
            <span className="p-0.5 sm:p-1 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
          </div>
          <div className="text-xs min-[380px]:text-sm sm:text-xl font-mono font-black text-amber-700 dark:text-amber-400 mt-1">
            ฿{totalOutstandingDebt.toLocaleString()}
          </div>
          <div className="hidden sm:block text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-400 font-bold mt-0.5">
            {activeContractsCount} contracts
          </div>
        </div>

        <div className={`p-2 sm:p-4 rounded-lg sm:rounded-2xl border transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-emerald-50/90 border-emerald-300 shadow-xs'
        }`}>
          <div className="text-[9px] sm:text-[11px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center justify-between">
            <span className="truncate">Active Contracts</span>
            <span className="p-0.5 sm:p-1 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
          </div>
          <div className="text-xs min-[380px]:text-sm sm:text-xl font-mono font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {activeContractsCount} Total
          </div>
          <div className="hidden sm:block text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-400 font-bold mt-0.5">
            {sales.length} registered
          </div>
        </div>
      </div>
      
      {/* Top Header Card / Filter Toolbar */}
      <div className={`p-1.5 sm:p-4 rounded-lg sm:rounded-2xl border transition-all ${
        theme === 'dark' ? 'bg-slate-900/80 border-slate-800 text-white' : 'bg-white border-slate-200 shadow-xs text-slate-900'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 sm:gap-2">
          <div className="md:col-span-6 relative">
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1.5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-600'}`} />
            <input
              id="installment-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, voucher..."
              className={`w-full pl-8 pr-2.5 py-1 rounded-lg text-[11px] sm:text-xs border outline-none font-bold transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800/80 border-slate-700 text-slate-100 focus:border-orange-500'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-blue-500'
              }`}
            />
          </div>

          <div className="md:col-span-6 flex items-center space-x-1 overflow-x-auto no-scrollbar py-0.5 justify-start md:justify-end">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'ACTIVE', label: 'Active' },
              { id: 'OVERDUE', label: 'Overdue' },
              { id: 'DUE', label: 'Due Soon' },
              { id: 'COMPLETED', label: 'Done' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id as any)}
                className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md transition-all whitespace-nowrap ${
                  filterType === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : theme === 'dark'
                    ? 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Individual Customer Contract Cards Stack */}
      <div className="space-y-1.5 sm:space-y-3.5">

        {filteredSales.length === 0 ? (
          <div className={`py-16 text-center text-slate-500 text-xs font-medium rounded-2xl border ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            No customer installment contracts found matching search parameters.
          </div>
        ) : (
          filteredSales.map((sale, saleIndex) => {
            const totalTerms = sale.installments.length;
            const paidTerms = sale.installments.filter((i) => i.status === 'PAID').length;
            const remainingTerms = totalTerms - paidTerms; // Remain Period
            const durationMonths = sale.durationMonths; // Installment Period

            const remainingDebt = sale.installments
              .filter((i) => i.status !== 'PAID')
              .reduce((acc, i) => acc + i.amount, 0);

            const hasOverdue = sale.installments.some((i) => i.status !== 'PAID' && i.dueDate < today);
            const isCompleted = paidTerms === totalTerms || remainingTerms === 0;
            const isExpanded = expandedSaleIds.has(sale.id);

            return (
              <div
                key={`contract-card-${sale.id}-${saleIndex}`}
                className={`rounded-2xl border-2 transition-all duration-200 overflow-hidden ${
                  hasOverdue
                    ? theme === 'dark'
                      ? 'bg-rose-950/50 border-rose-500 ring-2 ring-rose-500/60 animate-pulse shadow-lg shadow-rose-500/20'
                      : 'bg-rose-50/90 border-rose-500 ring-2 ring-rose-400/60 animate-pulse shadow-md shadow-rose-500/20'
                    : isCompleted
                    ? theme === 'dark'
                      ? 'bg-emerald-950/80 border-emerald-500 shadow-xs ring-1 ring-emerald-500/40 text-slate-100'
                      : 'bg-[#d1fadf] border-[#10b981] text-slate-900 shadow-xs hover:border-[#059669]'
                    : isExpanded
                    ? theme === 'dark'
                      ? 'bg-slate-900 border-yellow-400 shadow-md ring-2 ring-yellow-400/30'
                      : 'bg-white border-amber-800 shadow-md ring-2 ring-amber-800/20'
                    : theme === 'dark'
                      ? 'bg-slate-900 border-yellow-400/90 shadow-sm hover:border-yellow-300 hover:shadow-md'
                      : 'bg-white border-amber-800/90 shadow-xs hover:border-amber-900 hover:shadow-md'
                }`}
              >
                {/* Summary Bar Header (Clickable Row) */}
                <div
                  onClick={() => toggleExpandSale(sale.id)}
                  className={`p-2 sm:p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-1.5 sm:gap-3 cursor-pointer transition-all ${
                    hasOverdue
                      ? theme === 'dark' ? 'hover:bg-rose-900/40' : 'hover:bg-rose-100/70'
                      : isCompleted
                      ? theme === 'dark' ? 'hover:bg-emerald-900/30' : 'hover:bg-emerald-200/50'
                      : theme === 'dark' ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'
                  }`}
                >
                  {/* Left Customer & Voucher Info */}
                  <div className="flex items-start space-x-1.5 flex-1 min-w-[180px]">
                    <div className={`p-1 rounded-lg shrink-0 mt-0.5 ${
                      hasOverdue
                        ? 'bg-rose-600 text-white animate-bounce shadow-md shadow-rose-500/30'
                        : isCompleted
                        ? theme === 'dark' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : theme === 'dark' ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </div>

                    <div className="space-y-0.5">
                      {/* Line 1: Voucher ID, Customer Name, Phone, and OVERDUE ALARM Badge */}
                      <div className="flex items-center flex-wrap gap-1">
                        <span className={`font-mono font-black text-[10px] px-1 py-0.2 rounded border whitespace-nowrap ${
                          theme === 'dark' ? 'text-blue-400 bg-blue-500/15 border-blue-500/30' : 'text-blue-800 bg-blue-100 border-blue-300'
                        }`}>
                          {sale.id}
                        </span>
                        <span className={`font-black text-xs sm:text-sm px-1 py-0.2 rounded border ${
                          theme === 'dark' ? 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30' : 'text-indigo-900 bg-indigo-50 border-indigo-200'
                        }`}>
                          {sale.customerName}
                        </span>
                        <a
                          href={`tel:${sale.customerPhone.replace(/[^0-9+]/g, '')}`}
                          onClick={(e) => e.stopPropagation()}
                          className={`text-[9px] sm:text-xs font-mono font-bold flex items-center gap-0.5 px-1 py-0.2 rounded border transition-all ${
                            theme === 'dark'
                              ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30 hover:bg-emerald-500/30'
                              : 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                          }`}
                          title={`Call ${sale.customerName} (${sale.customerPhone})`}
                        >
                          <Phone className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                          <span>{sale.customerPhone}</span>
                        </a>

                        {/* Overdue Flashing Red Alarm Badge */}
                        {hasOverdue && (
                          <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white font-black text-[9px] flex items-center gap-0.5 shadow-md shadow-rose-600/40 animate-pulse border border-rose-400 shrink-0">
                            <Siren className="w-2.5 h-2.5 animate-bounce text-yellow-300" />
                            <span>OVERDUE</span>
                          </span>
                        )}
                      </div>

                      {/* Line 2: Device Model & Specs */}
                      <div className={`text-[10px] font-extrabold flex items-center gap-0.5 px-1 py-0.2 rounded border w-fit ${
                        theme === 'dark' ? 'text-purple-300 bg-purple-500/15 border-purple-500/30' : 'text-purple-900 bg-purple-50 border-purple-200'
                      }`}>
                        <Smartphone className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                        <span>{sale.phoneModelName} ({sale.capacity}) • {sale.color}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle Parameters: Installment Period, Remain Period & Remaining Debt */}
                  <div className="grid grid-cols-3 gap-1 w-full lg:w-auto lg:min-w-[360px] shrink-0 items-stretch">
                    
                    {/* Installment Period */}
                    <div className={`p-1 sm:p-1.5 rounded-lg border text-center flex flex-col justify-between ${
                      theme === 'dark' ? 'bg-slate-800/60 border-slate-700/60' : 'bg-purple-100 border-purple-300 shadow-xs'
                    }`}>
                      <span className={`text-[8px] font-extrabold block ${
                        theme === 'dark' ? 'text-slate-400' : 'text-purple-900'
                      }`}>
                        Plan
                      </span>
                      <span className={`font-black text-[10px] sm:text-xs block ${
                        theme === 'dark' ? 'text-purple-300' : 'text-purple-950'
                      }`}>
                        {durationMonths} M
                      </span>
                    </div>

                    {/* Remain Period */}
                    <div className={`p-1 sm:p-1.5 rounded-lg border text-center flex flex-col justify-between ${
                      remainingTerms === 0
                        ? theme === 'dark' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-100 border-emerald-300 shadow-xs'
                        : hasOverdue
                        ? theme === 'dark' ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-100 border-rose-300 shadow-xs'
                        : theme === 'dark' ? 'bg-sky-500/10 border-sky-500/20' : 'bg-sky-100 border-sky-300 shadow-xs'
                    }`}>
                      <span className={`text-[8px] font-extrabold block ${
                        theme === 'dark' ? 'text-slate-400' : 'text-slate-800'
                      }`}>
                        Remain
                      </span>
                      <span className={`font-black text-[10px] sm:text-xs block ${
                        remainingTerms === 0
                          ? theme === 'dark' ? 'text-emerald-400' : 'text-emerald-950'
                          : hasOverdue
                          ? theme === 'dark' ? 'text-rose-400' : 'text-rose-950'
                          : theme === 'dark' ? 'text-sky-400' : 'text-sky-950'
                      }`}>
                        {remainingTerms === 0 ? 'Paid' : `${remainingTerms}/${totalTerms} M`}
                      </span>
                    </div>

                    {/* Remaining Debt Balance */}
                    <div className={`p-1 sm:p-1.5 rounded-lg border text-center flex flex-col justify-between ${
                      theme === 'dark' ? 'bg-rose-500/10 border-rose-500/30' : 'bg-rose-100 border-rose-300 shadow-xs'
                    }`}>
                      <span className={`text-[8px] font-extrabold block ${
                        theme === 'dark' ? 'text-rose-300' : 'text-rose-950'
                      }`}>Remaining</span>
                      <span className={`font-mono font-black text-[10px] sm:text-xs block ${
                        theme === 'dark' ? 'text-rose-400' : 'text-rose-800'
                      }`}>
                        ฿{remainingDebt.toLocaleString()}
                      </span>
                    </div>

                  </div>

                  {/* Right Actions & Expand Button */}
                  <div className={`flex items-center justify-between sm:justify-end space-x-1.5 pt-1.5 lg:pt-0 border-t lg:border-t-0 ${
                    theme === 'dark' ? 'border-slate-800/60' : 'border-slate-100'
                  }`}>
                    
                    {isCompleted ? (
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-black border ${
                        theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>Paid</span>
                      </span>
                    ) : hasOverdue ? (
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-black border ${
                        theme === 'dark' ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-bounce" />
                        <span>Overdue</span>
                      </span>
                    ) : (
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-black border ${
                        theme === 'dark' ? 'bg-blue-500/15 text-blue-400 border-blue-500/30' : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>Active</span>
                      </span>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditModal(sale);
                      }}
                      className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg font-extrabold text-[10px] sm:text-xs flex items-center space-x-1 transition-all cursor-pointer border ${
                        theme === 'dark'
                          ? 'bg-slate-800 text-blue-400 border-slate-700 hover:bg-slate-700 hover:text-blue-300'
                          : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 hover:border-blue-300'
                      }`}
                      title="Edit Customer Info"
                    >
                      <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                      <span>Edit</span>
                    </button>

                    {onDeleteSale && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingSale(sale);
                        }}
                        className={`p-1 sm:p-1.5 rounded-lg font-extrabold text-[10px] sm:text-xs flex items-center justify-center transition-all cursor-pointer border ${
                          theme === 'dark'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                        title="Delete Sale Record"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      </button>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpandSale(sale.id);
                      }}
                      className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg font-black text-[10px] sm:text-xs flex items-center space-x-1 transition-all cursor-pointer shadow-md ${
                        isExpanded
                          ? theme === 'dark'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                            : 'bg-orange-100 text-orange-950 border border-orange-300 hover:bg-orange-200'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white'
                      }`}
                    >
                      <span>{isExpanded ? 'Hide' : `Terms (${remainingTerms})`}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                  </div>
                </div>

                {/* Expanded Monthly Payment Schedule Drawer */}
                {isExpanded && (
                  <div className={`px-4 pb-5 pt-2 sm:px-6 border-t ${
                    isCompleted
                      ? theme === 'dark' ? 'border-emerald-800/60 bg-emerald-950/40' : 'border-emerald-200 bg-emerald-100/50'
                      : theme === 'dark' ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-50/60'
                  }`}>
                    <div className="flex items-center justify-between mb-3 pt-2">
                      <h4 className={`font-black text-xs uppercase tracking-wider flex items-center gap-1.5 ${
                        theme === 'dark' ? 'text-blue-400' : 'text-blue-900'
                      }`}>
                        <Layers className="w-4 h-4 text-blue-600" />
                        Monthly Payment Schedule ({sale.customerName} • {sale.phoneModelName})
                      </h4>
                      
                      <span className={`text-[11px] font-mono font-bold ${
                        theme === 'dark' ? 'text-slate-400' : 'text-slate-700'
                      }`}>
                        Monthly Installment Rate: <strong className={theme === 'dark' ? 'text-blue-400' : 'text-blue-800 font-black'}>฿{sale.monthlyInstallmentAmount.toLocaleString()} / mo</strong>
                      </span>
                    </div>

                    {/* Desktop Terms Table */}
                    <div className={`hidden sm:block overflow-x-auto rounded-xl border ${
                      theme === 'dark' ? 'border-slate-800' : 'border-slate-200 bg-white'
                    }`}>
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`${
                            theme === 'dark' ? 'bg-slate-900 text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-700 border-slate-200'
                          } uppercase text-[10px] font-black border-b`}>
                            <th className="py-2.5 px-4">Term No</th>
                            <th className="py-2.5 px-4">Due Date</th>
                            <th className="py-2.5 px-4 text-right">Monthly Amount (฿)</th>
                            <th className="py-2.5 px-4 text-center">Status</th>
                            <th className="py-2.5 px-4">Paid Date</th>
                            <th className="py-2.5 px-4">Collected Agent</th>
                            <th className="py-2.5 px-4 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${theme === 'dark' ? 'divide-slate-800/50' : 'divide-slate-200/60'}`}>
                          {sale.installments.map((inst) => {
                            const isPaid = inst.status === 'PAID';
                            const isOverdue = !isPaid && inst.dueDate < today;

                            return (
                              <tr key={`term-${sale.id}-${inst.installmentNo}`} className={`transition-colors ${
                                theme === 'dark' ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'
                              }`}>
                                <td className={`py-3 px-4 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>
                                  Term {inst.installmentNo} of {sale.durationMonths}
                                </td>
                                <td className={`py-3 px-4 font-mono font-extrabold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-800'}`}>
                                  {inst.dueDate}
                                </td>
                                <td className={`py-3 px-4 text-right font-mono font-black text-sm ${
                                  theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                                }`}>
                                  ฿{inst.amount.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  {isPaid ? (
                                    <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                      theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    }`}>
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Paid</span>
                                    </span>
                                  ) : isOverdue ? (
                                    <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                      theme === 'dark' ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}>
                                      <AlertTriangle className="w-3 h-3 animate-bounce" />
                                      <span>Overdue</span>
                                    </span>
                                  ) : (
                                    <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                      theme === 'dark' ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-700 border border-blue-200'
                                    }`}>
                                      <Clock className="w-3 h-3" />
                                      <span>Pending</span>
                                    </span>
                                  )}
                                </td>
                                <td className={`py-3 px-4 font-mono font-bold text-[11px] ${
                                  theme === 'dark' ? 'text-slate-400' : 'text-slate-700'
                                }`}>
                                  {inst.paidDate ? new Date(inst.paidDate).toLocaleDateString('en-GB') : '-'}
                                </td>
                                <td className={`py-3 px-4 font-bold text-[11px] ${
                                  theme === 'dark' ? 'text-slate-400' : 'text-slate-800'
                                }`}>
                                  {inst.recordedByStaffName || '-'}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  {!isPaid ? (
                                    <button
                                      id={`collect-term-btn-${sale.id}-${inst.installmentNo}`}
                                      onClick={() => {
                                        setActivePaymentSale(sale);
                                        setSelectedInstallment(inst);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] shadow-md shadow-emerald-500/20 transition-all flex items-center space-x-1 mx-auto cursor-pointer"
                                    >
                                      <CreditCard className="w-3.5 h-3.5" />
                                      <span>Collect Payment</span>
                                    </button>
                                  ) : (
                                    <div className="flex items-center justify-center space-x-2">
                                      <span className="text-emerald-600 text-[11px] font-extrabold italic">Completed</span>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingPaymentTarget({
                                          sale,
                                          installmentNo: inst.installmentNo,
                                          amount: inst.paidAmount || inst.amount,
                                          paidDate: inst.paidDate,
                                        })}
                                        className="p-1 rounded text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                        title="Delete/Undo payment record"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Terms Grid (For Small Phone Screens) */}
                    <div className="block sm:hidden space-y-2">
                      {sale.installments.map((inst) => {
                        const isPaid = inst.status === 'PAID';
                        const isOverdue = !isPaid && inst.dueDate < today;

                        return (
                          <div
                            key={`mobile-term-${sale.id}-${inst.installmentNo}`}
                            className={`p-3 rounded-xl border flex items-center justify-between ${
                              theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
                            }`}
                          >
                            <div>
                              <div className={`font-bold text-xs ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>
                                Term {inst.installmentNo}/{sale.durationMonths}
                              </div>
                              <div className={`text-[11px] font-mono ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                                Due: {inst.dueDate}
                              </div>
                              <div className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs mt-0.5">
                                ฿{inst.amount.toLocaleString()}
                              </div>
                            </div>

                            <div className="text-right space-y-1">
                              {isPaid ? (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 text-[10px] font-bold border border-emerald-200 dark:border-transparent">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Paid</span>
                                </span>
                              ) : isOverdue ? (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400 text-[10px] font-bold border border-rose-200 dark:border-transparent">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>Overdue</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400 text-[10px] font-bold border border-blue-200 dark:border-transparent">
                                  <Clock className="w-3 h-3" />
                                  <span>Pending</span>
                                </span>
                              )}

                              {!isPaid && (
                                <div>
                                  <button
                                    id={`mobile-collect-btn-${sale.id}-${inst.installmentNo}`}
                                    onClick={() => {
                                      setActivePaymentSale(sale);
                                      setSelectedInstallment(inst);
                                    }}
                                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer"
                                  >
                                    Collect
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>
                )}

              </div>
            );
          })
        )}
      </div>

      {/* Record Monthly Payment Modal */}
      {activePaymentSale && selectedInstallment && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md p-2 sm:p-4">
          <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
            <div className={`w-full max-w-md my-auto p-6 rounded-3xl border shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-amber-300 text-slate-900 shadow-xl'
            }`}>
            
            <div className={`flex items-center justify-between pb-3 border-b ${
              theme === 'dark' ? 'border-slate-700/30' : 'border-amber-200'
            }`}>
              <h3 className={`font-black text-base flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                <CreditCard className="w-5 h-5 text-purple-600" />
                Record Installment Payment
              </h3>
              <button
                onClick={() => {
                  setActivePaymentSale(null);
                  setSelectedInstallment(null);
                }}
                className={`p-1 rounded-lg transition-colors ${
                  theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="mt-4 space-y-4 text-xs">
              
              {/* Info Card */}
              <div className={`p-3.5 rounded-2xl border space-y-1.5 ${
                theme === 'dark' ? 'bg-slate-800/60 border-slate-700/60' : 'bg-amber-50/80 border-amber-200'
              }`}>
                <div className="flex justify-between">
                  <span className={`font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>Customer:</span>
                  <span className={`font-extrabold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{activePaymentSale.customerName} ({activePaymentSale.customerPhone})</span>
                </div>
                <div className="flex justify-between">
                  <span className={`font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>Phone Model:</span>
                  <span className={`font-extrabold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{activePaymentSale.phoneModelName}</span>
                </div>
                <div className="flex justify-between">
                  <span className={`font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>Term:</span>
                  <span className={`font-black ${theme === 'dark' ? 'text-purple-400' : 'text-purple-700'}`}>
                    Term {selectedInstallment.installmentNo} of {activePaymentSale.durationMonths}
                  </span>
                </div>
                <div className={`flex justify-between pt-2 border-t ${
                  theme === 'dark' ? 'border-slate-700/30' : 'border-amber-200'
                }`}>
                  <span className={`font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>Amount Due:</span>
                  <span className={`font-mono font-black text-sm ${
                    theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
                  }`}>
                    ฿{selectedInstallment.amount.toLocaleString()}
                  </span>
                </div>
              </div>

              <div>
                <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border font-bold ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                  }`}
                >
                  <option value="PromptPay" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>PromptPay QR</option>
                  <option value="TrueMoney" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>TrueMoney Wallet</option>
                  <option value="Bank Transfer" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>Bank Transfer (Kasikorn/SCB/BBL)</option>
                  <option value="Cash" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>Cash</option>
                  <option value="Credit Card" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>Credit / Debit Card</option>
                </select>
              </div>

              <div>
                <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Transaction Reference No. (Optional)</label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="Txn ID: 2026072212345"
                  className={`w-full p-2.5 rounded-xl border font-mono font-bold ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                  }`}
                />
              </div>

              <div className={`flex items-center space-x-2 pt-1 font-bold ${
                theme === 'dark' ? 'text-slate-400' : 'text-slate-700'
              }`}>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  Collector Agent: <strong className={theme === 'dark' ? 'text-slate-200' : 'text-slate-950 font-black'}>{activeStaff?.name || 'Staff'}</strong>
                </span>
              </div>

              <div className={`flex justify-end space-x-2 pt-3 border-t ${
                theme === 'dark' ? 'border-slate-700/40' : 'border-amber-200'
              }`}>
                <button
                  type="button"
                  onClick={() => {
                    setActivePaymentSale(null);
                    setSelectedInstallment(null);
                  }}
                  className={`px-4 py-2 rounded-xl font-bold ${
                    theme === 'dark' ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black shadow-md shadow-orange-500/20"
                >
                  Confirm Payment
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>
    )}

    {/* Edit Customer Info Modal */}
    {editingSale && (
      <div 
        onClick={() => setEditingSale(null)}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in cursor-pointer"
      >
        <div 
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-lg rounded-2xl border shadow-2xl p-5 sm:p-6 transition-all max-h-[90vh] overflow-y-auto cursor-default ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-black text-base flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Edit3 className="w-5 h-5" />
              Edit Customer & Contract Info ({editingSale.id})
            </h3>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setEditingSale(null);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title="Close Edit Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveEditSubmit} className="mt-4 space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-blue-500 ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-blue-500 ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">NRC / ID Card No.</label>
                <input
                  type="text"
                  value={editNrc}
                  onChange={(e) => setEditNrc(e.target.value)}
                  placeholder="e.g. 12/MAYANA(N)123456"
                  className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-blue-500 ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">Line ID / Social Media</label>
                <input
                  type="text"
                  value={editLineId}
                  onChange={(e) => setEditLineId(e.target.value)}
                  placeholder="e.g. line_id_123"
                  className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-blue-500 ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">Customer Address</label>
              <input
                type="text"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                placeholder="Address detail"
                className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-blue-500 ${
                  theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            {/* Contract Dates Section (Sale Date & Due Dates) */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-500 dark:text-slate-400 uppercase text-[10px] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-500" />
                  Contract & Due Dates (ရက်စွဲများ ပြင်ဆင်ရန်)
                </span>
                {editSaleDate && (
                  <button
                    type="button"
                    onClick={() => handleRecalculateDueDates(editSaleDate)}
                    className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline cursor-pointer"
                    title="Auto-fill due dates spaced 1 month apart from sale date"
                  >
                    Auto +1 Mo. Due Dates
                  </button>
                )}
              </div>

              <div>
                <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">
                  ဝယ်ယူသွားသော Date (Sale / Purchase Date) *
                </label>
                <input
                  type="date"
                  required
                  value={editSaleDate}
                  onChange={(e) => setEditSaleDate(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border font-bold font-mono outline-none focus:border-blue-500 [&::-webkit-calendar-picker-indicator]:cursor-pointer ${
                    theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                  style={{ colorScheme: theme === 'dark' ? 'dark' : 'normal' }}
                />
              </div>

              {editingSale.installments && editingSale.installments.length > 0 && (
                <div>
                  <label className="block mb-1.5 font-extrabold text-slate-700 dark:text-slate-300">
                    Due Dates (အရစ်ကျ ပေးသွင်းရမည့် ရက်စွဲများ)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                    {editingSale.installments.map((inst) => (
                      <div key={`edit-inst-${inst.installmentNo}`} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                        theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <span className="font-bold text-slate-600 dark:text-slate-300 text-[11px] shrink-0">
                          Term {inst.installmentNo} Due:
                        </span>
                        <input
                          type="date"
                          value={editDueDates[inst.installmentNo] || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditDueDates((prev) => ({ ...prev, [inst.installmentNo]: val }));
                          }}
                          className={`p-1.5 rounded-lg border font-mono font-bold text-xs outline-none focus:border-blue-500 [&::-webkit-calendar-picker-indicator]:cursor-pointer ${
                            theme === 'dark' ? 'bg-slate-900 border-slate-700 text-white [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                          style={{ colorScheme: theme === 'dark' ? 'dark' : 'normal' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="block mb-2 font-black text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                Device Details ({editingSale.phoneModelName} - {editingSale.capacity})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">Color</label>
                  <input
                    type="text"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-blue-500 ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">Serial No. (S/N)</label>
                  <input
                    type="text"
                    value={editSerialNo}
                    onChange={(e) => setEditSerialNo(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-blue-500 ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-extrabold text-slate-700 dark:text-slate-300">IMEI No.</label>
                  <input
                    type="text"
                    value={editImei}
                    onChange={(e) => setEditImei(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-blue-500 ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                className={`px-4 py-2 rounded-xl font-bold cursor-pointer ${
                  theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black shadow-md shadow-blue-500/20 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Custom Delete Sale Confirmation Modal */}
    {deletingSale && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
        <div className={`w-full max-w-md rounded-2xl border shadow-2xl p-6 transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className="flex items-center space-x-3 text-rose-500 mb-3">
            <div className="p-3 rounded-full bg-rose-500/10 border border-rose-500/20">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-base">Delete Sale Contract?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Voucher No: <span className="font-mono font-bold text-rose-500">{deletingSale.id}</span></p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
            Are you sure you want to permanently delete the contract record for <strong className="font-bold text-slate-900 dark:text-white">{deletingSale.customerName}</strong> ({deletingSale.phoneModelName})? This action cannot be undone.
          </p>

          <div className="flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={() => setDeletingSale(null)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (onDeleteSale) {
                  onDeleteSale(deletingSale.id);
                }
                setDeletingSale(null);
              }}
              className="px-5 py-2 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 transition-all cursor-pointer"
            >
              Delete Record
            </button>
          </div>
        </div>
      </div>
    )}

    {/* Delete Payment Confirmation Modal */}
    {deletingPaymentTarget && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
        <div className={`w-full max-w-md p-6 rounded-3xl shadow-2xl border ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className="flex items-center space-x-3 text-rose-500 mb-4">
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20">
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
            {deletingPaymentTarget.paidDate && (
              <div className="flex justify-between">
                <span className="text-slate-400">Paid Date:</span>
                <span className="font-mono">{new Date(deletingPaymentTarget.paidDate).toLocaleDateString('en-GB')}</span>
              </div>
            )}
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

    </div>
  );
};
