import React, { useState } from 'react';
import { 
  Search, 
  Eye, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  User, 
  Phone, 
  Calendar, 
  Smartphone, 
  Trash2,
  Edit3,
  X
} from 'lucide-react';
import { SaleRecord } from '../types';

interface SalesListProps {
  sales: SaleRecord[];
  theme: 'light' | 'dark';
  isAdmin: boolean;
  pendingSyncCount: number;
  onSyncAllPending: () => void;
  onViewVoucher: (sale: SaleRecord) => void;
  onDeleteSale?: (saleId: string) => void;
  onUpdateSale?: (sale: SaleRecord) => void;
  onRecordInstallmentPayment: (sale: SaleRecord) => void;
}

export const SalesList: React.FC<SalesListProps> = ({
  sales,
  theme,
  isAdmin,
  pendingSyncCount,
  onSyncAllPending,
  onViewVoucher,
  onDeleteSale,
  onUpdateSale,
  onRecordInstallmentPayment,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'PENDING_OFFLINE'>('ALL');
  const [deletingSale, setDeletingSale] = useState<SaleRecord | null>(null);

  // Edit Sale modal state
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

    const rawDate = sale.saleDate ? sale.saleDate.substring(0, 10) : new Date().toISOString().substring(0, 10);
    setEditSaleDate(rawDate);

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
    if (!editingSale || !onUpdateSale) return;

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

  const filteredSales = sales.filter((s) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      s.customerName.toLowerCase().includes(query) ||
      s.customerPhone.includes(searchQuery) ||
      s.phoneModelName.toLowerCase().includes(query) ||
      s.id.toLowerCase().includes(query) ||
      (s.imei && s.imei.toLowerCase().includes(query)) ||
      (s.serialNo && s.serialNo.toLowerCase().includes(query));

    if (statusFilter === 'ALL') return matchesSearch;
    if (statusFilter === 'PENDING_OFFLINE') return matchesSearch && s.syncStatus === 'PENDING_OFFLINE';
    return matchesSearch && s.status === statusFilter;
  });

  return (
    <div className="space-y-2.5 sm:space-y-6">
      
      {/* Top Header & Actions Bar */}
      <div className={`p-2 sm:p-5 rounded-lg sm:rounded-2xl border transition-all ${
        theme === 'dark' ? 'bg-slate-900/80 border-slate-800 text-white' : 'bg-white border-amber-200/90 shadow-xs text-slate-900'
      }`}>
        {/* Search & Status Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 sm:gap-2.5">
          <div className="md:col-span-6 relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-2.5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-600'}`} />
            <input
              id="sales-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, phone, model, S/N, IMEI or voucher no..."
              className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-[11px] sm:text-xs border outline-none font-bold transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800/80 border-slate-700 text-slate-100 focus:border-orange-500'
                  : 'bg-white border-amber-300 text-slate-900 focus:border-orange-500'
              }`}
            />
          </div>

          <div className="md:col-span-6 flex items-center space-x-1 overflow-x-auto no-scrollbar py-0.5 justify-start md:justify-end">
            {[
              { id: 'ALL', label: 'All Sales' },
              { id: 'ACTIVE', label: 'Active Contracts' },
              { id: 'COMPLETED', label: 'Fully Paid' },
              { id: 'PENDING_OFFLINE', label: `Pending Sync (${pendingSyncCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md transition-all whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-orange-600 text-white shadow-xs'
                    : theme === 'dark'
                    ? 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    : 'bg-amber-100/90 text-amber-950 hover:bg-orange-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sales Records Table & Mobile View */}
      <div className={`rounded-2xl border overflow-hidden transition-all ${
        theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-amber-200 shadow-sm'
      }`}>
        
        {/* Mobile View Card Grid (Phone Screens) */}
        <div className="block lg:hidden p-1.5 sm:p-2.5 space-y-1.5">
          {filteredSales.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs font-medium">
              No sales records found.
            </div>
          ) : (
            filteredSales.map((sale, idx) => {
              const paidCount = sale.installments.filter((i) => i.status === 'PAID').length;
              const totalCount = sale.installments.length;
              const isFullyPaid = paidCount === totalCount && totalCount > 0;
              const todayStr = new Date().toISOString().substring(0, 10);
              const isOverdue = sale.installments.some((i) => i.status !== 'PAID' && i.dueDate && i.dueDate < todayStr);

              return (
                <div
                  key={`mobile-sale-${sale.id}-${idx}`}
                  className={`p-2 sm:p-2.5 rounded-xl border-2 transition-all ${
                    isOverdue
                      ? theme === 'dark'
                        ? 'bg-rose-950/50 border-rose-500/80 ring-2 ring-rose-500/50 animate-pulse shadow-md'
                        : 'bg-rose-50/90 border-rose-500 ring-2 ring-rose-400/50 animate-pulse shadow-md'
                      : isFullyPaid
                      ? theme === 'dark'
                        ? 'bg-emerald-950/80 border-emerald-500 shadow-xs text-slate-100'
                        : 'bg-[#d1fadf] border-[#10b981] text-slate-900 shadow-xs hover:border-[#059669]'
                      : theme === 'dark'
                        ? 'bg-slate-800/60 border-slate-700/60'
                        : 'bg-amber-50/40 border-amber-800/80 text-slate-900 shadow-xs'
                  }`}
                >
                  <div className={`flex items-center justify-between gap-1 mb-1 pb-1 border-b ${
                    theme === 'dark' ? 'border-slate-700/40' : 'border-amber-800/30'
                  }`}>
                    <div className="flex items-center space-x-1">
                      <span className={`font-mono font-black text-[10px] px-1 py-0.2 rounded border ${
                        theme === 'dark' ? 'text-orange-400 bg-orange-500/10 border-orange-500/20' : 'text-amber-950 bg-amber-100 border-amber-800/40'
                      }`}>
                        {sale.id}
                      </span>
                      <div className="flex flex-col text-left">
                        <span className={`text-[9px] font-mono font-black ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                          {new Date(sale.saleDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {sale.syncStatus === 'SYNCED' ? (
                      <span className={`inline-flex items-center space-x-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                        theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      }`}>
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Synced</span>
                      </span>
                    ) : (
                      <span className={`inline-flex items-center space-x-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                        theme === 'dark' ? 'bg-amber-500/15 text-amber-400' : 'bg-yellow-100 text-yellow-900 border border-yellow-300'
                      }`}>
                        <Clock className="w-2.5 h-2.5 animate-pulse" />
                        <span>Pending</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1 mb-1">
                    <div>
                      <h4 className={`font-black text-xs ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>{sale.customerName}</h4>
                      <p className={`text-[9px] flex items-center gap-0.5 font-mono font-bold mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        <Phone className="w-2.5 h-2.5 text-slate-500" />
                        {sale.customerPhone}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className={`font-extrabold text-[11px] ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>{sale.phoneModelName}</div>
                      <p className={`text-[9px] font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        {sale.capacity} • {sale.color}
                      </p>
                    </div>
                  </div>

                  <div className={`grid grid-cols-3 gap-0.5 p-1 rounded-lg border text-center mb-1 ${
                    theme === 'dark' ? 'bg-slate-900/40 border-slate-800/60' : 'bg-white border-amber-800/40'
                  }`}>
                    <div>
                      <span className="text-[8px] text-slate-500 font-bold block">Down Pay</span>
                      <span className={`font-mono font-black text-[10px] ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        ฿{sale.downPaymentAmount.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] text-orange-600 font-bold block">Monthly</span>
                      <span className={`font-mono font-bold text-[10px] ${theme === 'dark' ? 'text-orange-300' : 'text-orange-700'}`}>
                        ฿{sale.monthlyInstallmentAmount.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] text-purple-600 font-bold block">Progress</span>
                      <span className={`font-mono font-bold text-[10px] ${theme === 'dark' ? 'text-purple-300' : 'text-purple-700'}`}>
                        {paidCount}/{totalCount} Paid
                      </span>
                    </div>
                  </div>

                  <div className={`flex items-center justify-between text-[9px] mb-1 font-bold ${
                    theme === 'dark' ? 'text-slate-400' : 'text-slate-700'
                  }`}>
                    <span>Staff: <strong className={theme === 'dark' ? 'text-slate-200' : 'text-slate-950 font-black'}>{sale.staffName}</strong></span>
                    <span>Plan: <strong className={theme === 'dark' ? 'text-purple-400' : 'text-purple-700 font-black'}>{sale.durationMonths} Months</strong></span>
                  </div>

                  <div className={`flex items-center space-x-1 pt-1 border-t ${
                    theme === 'dark' ? 'border-slate-700/40' : 'border-amber-800/30'
                  }`}>
                    <button
                      id={`mobile-view-voucher-btn-${sale.id}`}
                      onClick={() => onViewVoucher(sale)}
                      className={`flex-1 py-1 rounded-lg font-extrabold text-[10px] flex items-center justify-center space-x-0.5 transition-all border ${
                        theme === 'dark' ? 'bg-orange-600/20 text-orange-400 border-orange-500/20 hover:bg-orange-600 hover:text-white' : 'bg-amber-100 text-amber-950 border-amber-800/40 hover:bg-amber-200'
                      }`}
                    >
                      <Eye className="w-2.5 h-2.5" />
                      <span>Voucher</span>
                    </button>

                    <button
                      id={`mobile-record-payment-btn-${sale.id}`}
                      onClick={() => onRecordInstallmentPayment(sale)}
                      className="flex-1 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-black text-[10px] flex items-center justify-center space-x-0.5 transition-all shadow-xs"
                    >
                      <span>Pay Term</span>
                    </button>

                    {onDeleteSale && (
                      <button
                        id={`mobile-delete-sale-btn-${sale.id}`}
                        onClick={() => setDeletingSale(sale)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-600 hover:text-white transition-all border border-rose-300 cursor-pointer"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className={`${
                theme === 'dark' ? 'bg-slate-800/90 text-slate-200 border-slate-700/50' : 'bg-amber-100/90 text-slate-950 border-amber-300'
              } border-b uppercase font-black tracking-wider`}>
                <th className="py-3.5 px-4">Voucher No</th>
                <th className="py-3.5 px-4">Date & Time (စာရင်းသွင်းချိန်)</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Phone Model</th>
                <th className="py-3.5 px-4 text-center">Plan</th>
                <th className="py-3.5 px-4 text-right">Down Payment (฿)</th>
                <th className="py-3.5 px-4 text-right">Monthly (฿)</th>
                <th className="py-3.5 px-4 text-center">Sales Staff</th>
                <th className="py-3.5 px-4 text-center">Sheet Sync</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className={`divide-y ${theme === 'dark' ? 'divide-slate-800/40' : 'divide-amber-200/60'}`}>
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 font-medium">
                    No sales records found.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale, idx) => {
                  const paidCount = sale.installments.filter((i) => i.status === 'PAID').length;
                  const totalCount = sale.installments.length;
                  const isFullyPaid = paidCount === totalCount && totalCount > 0;
                  const todayStr = new Date().toISOString().substring(0, 10);
                  const isOverdue = sale.installments.some((i) => i.status !== 'PAID' && i.dueDate && i.dueDate < todayStr);

                  return (
                    <tr
                      key={`desktop-sale-${sale.id}-${idx}`}
                      className={`transition-colors ${
                        isOverdue
                          ? theme === 'dark'
                            ? 'bg-rose-950/60 hover:bg-rose-900/70 text-slate-100 animate-pulse font-medium'
                            : 'bg-rose-100/90 hover:bg-rose-200/90 text-slate-900 animate-pulse font-medium'
                          : isFullyPaid
                          ? theme === 'dark'
                            ? 'bg-emerald-950/60 hover:bg-emerald-900/50 text-slate-200 font-medium'
                            : 'bg-[#d1fadf] hover:bg-[#c3f6d7] text-slate-950 font-medium'
                          : theme === 'dark'
                            ? 'hover:bg-slate-800/50'
                            : 'hover:bg-amber-50/90'
                      }`}
                    >
                      {/* Voucher ID */}
                      <td className={`py-3 px-4 font-mono font-black ${
                        theme === 'dark' ? 'text-orange-400' : 'text-orange-700'
                      }`}>
                        {sale.id}
                      </td>

                      {/* Date & Time */}
                      <td className={`py-3 px-4 font-bold whitespace-nowrap ${
                        theme === 'dark' ? 'text-slate-300' : 'text-slate-800'
                      }`}>
                        <div className="font-mono text-xs font-black">
                          {new Date(sale.saleDate).toLocaleDateString()}
                        </div>
                        <div className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 font-bold ${
                          theme === 'dark' ? 'text-amber-400' : 'text-amber-700'
                        }`}>
                          <Clock className="w-3 h-3 text-amber-500" />
                          <span>{new Date(sale.saleDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                        </div>
                      </td>

                      {/* Customer Info */}
                      <td className="py-3 px-4">
                        <div className={`font-black text-sm ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>{sale.customerName}</div>
                        <div className={`text-[11px] font-mono font-bold flex items-center gap-1 ${
                          theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
                        }`}>
                          <Phone className="w-3 h-3 text-slate-500" />
                          {sale.customerPhone}
                        </div>
                      </td>

                      {/* Phone Model */}
                      <td className="py-3 px-4">
                        <div className={`font-bold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>{sale.phoneModelName}</div>
                        <div className={`text-[11px] font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                          {sale.capacity} • {sale.color}
                        </div>
                        {(sale.serialNo || sale.imei) && (
                          <div className={`text-[10px] font-mono font-bold mt-1 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-800'}`}>
                            {sale.serialNo && <span>S/N: {sale.serialNo}</span>}
                            {sale.serialNo && sale.imei && <span className="mx-1">•</span>}
                            {sale.imei && <span>IMEI: {sale.imei}</span>}
                          </div>
                        )}
                      </td>

                      {/* Duration & Progress */}
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full font-extrabold border mb-1 ${
                          theme === 'dark' ? 'bg-purple-500/15 text-purple-400 border-purple-500/20' : 'bg-purple-100 text-purple-800 border-purple-300'
                        }`}>
                          {sale.durationMonths} Months
                        </span>
                        <div className={`text-[10px] font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                          {paidCount}/{totalCount} Paid
                        </div>
                      </td>

                      {/* Down Payment */}
                      <td className={`py-3 px-4 text-right font-mono font-black ${
                        theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
                      }`}>
                        ฿{sale.downPaymentAmount.toLocaleString()}
                      </td>

                      {/* Monthly Payment */}
                      <td className={`py-3 px-4 text-right font-mono font-extrabold ${
                        theme === 'dark' ? 'text-orange-400' : 'text-orange-700'
                      }`}>
                        ฿{sale.monthlyInstallmentAmount.toLocaleString()}
                      </td>

                      {/* Staff Name */}
                      <td className={`py-3 px-4 text-center font-bold ${
                        theme === 'dark' ? 'text-slate-300' : 'text-slate-800'
                      }`}>
                        {sale.staffName}
                      </td>

                      {/* Sync Status Badge */}
                      <td className="py-3 px-4 text-center">
                        {sale.syncStatus === 'SYNCED' ? (
                          <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Synced</span>
                          </span>
                        ) : (
                          <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            theme === 'dark' ? 'bg-amber-500/15 text-amber-400' : 'bg-yellow-100 text-yellow-900 border border-yellow-300'
                          }`}>
                            <Clock className="w-3 h-3 animate-pulse" />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            id={`view-voucher-btn-${sale.id}`}
                            onClick={() => onViewVoucher(sale)}
                            className={`p-1.5 rounded-lg font-bold transition-all ${
                              theme === 'dark' ? 'bg-orange-600/20 text-orange-400 hover:bg-orange-600 hover:text-white' : 'bg-orange-100 text-orange-900 hover:bg-orange-200'
                            }`}
                            title="View Voucher & Contract"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {onUpdateSale && (
                            <button
                              id={`edit-sale-btn-${sale.id}`}
                              onClick={() => handleOpenEditModal(sale)}
                              className={`p-1.5 rounded-lg font-bold transition-all ${
                                theme === 'dark' ? 'bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white' : 'bg-blue-100 text-blue-900 hover:bg-blue-200'
                              }`}
                              title="Edit Sale & Due Dates"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            id={`record-payment-btn-${sale.id}`}
                            onClick={() => onRecordInstallmentPayment(sale)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-extrabold text-[11px] transition-all shadow-sm"
                            title="Pay Installment"
                          >
                            Pay Term
                          </button>

                          {onDeleteSale && (
                            <button
                              id={`delete-sale-btn-${sale.id}`}
                              onClick={() => setDeletingSale(sale)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                <h3 className="font-black text-base">Delete Sale Record?</h3>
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

      {/* Edit Customer & Contract Info Modal */}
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
                        <div key={`edit-list-inst-${inst.installmentNo}`} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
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

    </div>
  );
};
