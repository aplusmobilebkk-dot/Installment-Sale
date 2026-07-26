import React, { useState } from 'react';
import { Search, Plus, ShoppingBag, Edit, Package, Filter, Smartphone, Trash2, AlertTriangle, FileSpreadsheet, ExternalLink, RefreshCw } from 'lucide-react';
import { PhoneModel, GoogleSheetsConfig, StaffRole } from '../types';
import { DEFAULT_SPREADSHEET_ID } from '../utils/googleSheetsApi';

interface CatalogTableProps {
  catalog: PhoneModel[];
  theme: 'light' | 'dark';
  isAdmin: boolean;
  userRole?: StaffRole;
  sheetsConfig?: GoogleSheetsConfig;
  onSelectForSale: (phone: PhoneModel) => void;
  onUpdatePhoneModel?: (updatedPhone: PhoneModel) => void;
  onAddPhoneModel?: (newPhone: Omit<PhoneModel, 'id'>) => void;
  onDeletePhoneModel?: (phoneId: number) => void;
  onOpenSyncModal?: () => void;
}

export const CatalogTable: React.FC<CatalogTableProps> = ({
  catalog,
  theme,
  isAdmin,
  userRole,
  sheetsConfig,
  onSelectForSale,
  onUpdatePhoneModel,
  onAddPhoneModel,
  onDeletePhoneModel,
  onOpenSyncModal,
}) => {
  const canAccessSheets = isAdmin || userRole === 'ACCOUNTANT';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCapacity, setSelectedCapacity] = useState<string>('ALL');
  const [selectedModelSeries, setSelectedModelSeries] = useState<string>('ALL');

  const spreadsheetId = sheetsConfig?.spreadsheetId || DEFAULT_SPREADSHEET_ID;
  const gsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // Editing state
  const [editingPhone, setEditingPhone] = useState<PhoneModel | null>(null);
  const [deletingPhone, setDeletingPhone] = useState<PhoneModel | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New Phone Form state
  const [newModel, setNewModel] = useState('');
  const [newCapacity, setNewCapacity] = useState('128 GB');
  const [newDownPayment, setNewDownPayment] = useState('');
  const [newMonthly6m, setNewMonthly6m] = useState('');
  const [newMonthly3m, setNewMonthly3m] = useState('');
  const [newStock, setNewStock] = useState('10');

  // Series options for quick filter chips
  const seriesOptions = ['ALL', '11', '12', '13', '14', '15', '16', '17'];

  // Filter catalog based on query and capacity
  const filteredCatalog = catalog.filter((item) => {
    const matchesSearch =
      item.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.capacity.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCapacity =
      selectedCapacity === 'ALL' || item.capacity === selectedCapacity;

    const matchesSeries =
      selectedModelSeries === 'ALL' ||
      item.model.includes(`iPhone ${selectedModelSeries}`) ||
      item.model.endsWith(` ${selectedModelSeries}`);

    return matchesSearch && matchesCapacity && matchesSeries;
  });

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPhone && onUpdatePhoneModel) {
      onUpdatePhoneModel(editingPhone);
      setEditingPhone(null);
    }
  };

  const handleCreateNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModel || !newDownPayment || !onAddPhoneModel) return;

    onAddPhoneModel({
      model: newModel.startsWith('iPhone') ? newModel : `iPhone ${newModel}`,
      capacity: newCapacity,
      downPayment: parseFloat(newDownPayment) || 0,
      monthly6m: parseFloat(newMonthly6m) || 0,
      monthly3m: parseFloat(newMonthly3m) || 0,
      stockCount: parseInt(newStock, 10) || 5,
    });

    setShowAddModal(false);
    setNewModel('');
    setNewDownPayment('');
    setNewMonthly6m('');
    setNewMonthly3m('');
  };

  return (
    <div className="space-y-6">
      
      {/* Header Controls & Filter */}
      <div className={`p-2 sm:p-4 rounded-lg sm:rounded-2xl border transition-all ${
        theme === 'dark' ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-amber-200/90 shadow-xs'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 sm:pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1 font-black text-xs sm:text-sm text-slate-800 dark:text-slate-100">
            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500" />
            <span>Stock Catalog</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {canAccessSheets && (
              <a
                id="open-stock-gsheet-direct-btn"
                href={gsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center justify-center space-x-1 px-2 py-1 rounded-md sm:rounded-lg font-extrabold text-[11px] sm:text-xs transition-all border ${
                  theme === 'dark'
                    ? 'bg-emerald-600/20 hover:bg-emerald-600/35 border-emerald-500/40 text-emerald-300'
                    : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-700 text-white shadow-xs'
                }`}
                title="Google Sheets"
              >
                <FileSpreadsheet className="w-3 h-3 text-emerald-200 dark:text-emerald-400" />
                <span>GSheet</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-90" />
              </a>
            )}

            {canAccessSheets && onOpenSyncModal && (
              <button
                id="sync-gsheet-btn-catalog"
                onClick={onOpenSyncModal}
                className={`inline-flex items-center justify-center space-x-1 px-2 py-1 rounded-md sm:rounded-lg font-bold text-[11px] sm:text-xs transition-all border ${
                  theme === 'dark'
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800 shadow-xs'
                }`}
                title="Sync from Google Sheets"
              >
                <RefreshCw className="w-3 h-3 text-emerald-600" />
                <span>Sync</span>
              </button>
            )}

            {isAdmin && onAddPhoneModel && (
              <button
                id="add-phone-model-btn"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center justify-center space-x-1 px-2 py-1 rounded-md sm:rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-black text-[11px] sm:text-xs transition-all shadow-xs"
              >
                <Plus className="w-3 h-3" />
                <span>Add Model</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="mt-2 sm:mt-5 grid grid-cols-1 md:grid-cols-12 gap-1.5 sm:gap-3">
          
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-2.5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`} />
            <input
              id="catalog-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search model or storage (e.g. 14 Pro Max, 256 GB)..."
              className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-[11px] sm:text-xs border outline-none font-medium transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800/80 border-slate-700 text-slate-100 focus:border-orange-500'
                  : 'bg-white border-amber-300 text-slate-900 focus:border-orange-500'
              }`}
            />
          </div>

          {/* Model Series Chips */}
          <div className="md:col-span-4 flex items-center space-x-1 overflow-x-auto no-scrollbar py-0.5">
            <span className={`text-[10px] font-bold mr-0.5 shrink-0 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>
              Series:
            </span>
            {seriesOptions.map((series) => (
              <button
                key={series}
                onClick={() => setSelectedModelSeries(series)}
                className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all shrink-0 ${
                  selectedModelSeries === series
                    ? 'bg-orange-600 text-white shadow-xs'
                    : theme === 'dark'
                    ? 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    : 'bg-amber-100/80 text-amber-950 hover:bg-orange-100'
                }`}
              >
                {series === 'ALL' ? 'All' : `iPhone ${series}`}
              </button>
            ))}
          </div>

          {/* Capacity Filter */}
          <div className="md:col-span-3 flex items-center space-x-1 justify-start md:justify-end">
            <Filter className={`w-3 h-3 mr-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
            {['ALL', '128 GB', '256 GB'].map((cap) => (
              <button
                key={cap}
                onClick={() => setSelectedCapacity(cap)}
                className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${
                  selectedCapacity === cap
                    ? 'bg-purple-600 text-white shadow-xs'
                    : theme === 'dark'
                    ? 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    : 'bg-amber-100/80 text-amber-950 hover:bg-purple-100'
                }`}
              >
                {cap === 'ALL' ? 'All Storage' : cap}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Catalog Table / Mobile Cards */}
      <div className={`rounded-2xl border-2 overflow-hidden transition-all ${
        theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-800 shadow-sm'
      }`}>
        
        {/* Mobile View Card Grid (Phone Screens) */}
        <div className="block lg:hidden p-1.5 sm:p-2.5 space-y-1.5">
          {filteredCatalog.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs font-medium">
              No phone models matching search parameters.
            </div>
          ) : (
            filteredCatalog.map((item, idx) => (
              <div
                key={`mobile-catalog-${item.id}-${idx}`}
                className={`p-2 sm:p-2.5 rounded-xl border-2 transition-all ${
                  theme === 'dark'
                    ? 'bg-slate-800/60 border-slate-700/60'
                    : 'bg-amber-50/40 border-slate-800 shadow-xs'
                }`}
              >
                {/* Header info */}
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center space-x-1.5 min-w-0">
                    <div className={`p-1 rounded-lg shrink-0 ${theme === 'dark' ? 'bg-orange-500/10 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
                      <Smartphone className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 flex-wrap">
                        <h3 className={`font-bold text-xs sm:text-sm truncate ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>{item.model}</h3>
                        <span className={`inline-block px-1 py-0.2 rounded font-mono text-[9px] font-bold ${
                          item.capacity === '256 GB'
                            ? theme === 'dark' ? 'bg-purple-500/15 text-purple-300 border border-purple-500/20' : 'bg-purple-100 text-purple-800 border border-purple-300'
                            : theme === 'dark' ? 'bg-orange-500/15 text-orange-300 border border-orange-500/20' : 'bg-orange-100 text-orange-800 border border-orange-300'
                        }`}>
                          {item.capacity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className={`inline-block whitespace-nowrap px-1.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${
                    item.stockCount > 5
                      ? theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : item.stockCount > 0
                      ? theme === 'dark' ? 'bg-amber-500/15 text-amber-400' : 'bg-yellow-100 text-yellow-900 border border-yellow-300'
                      : theme === 'dark' ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-100 text-rose-800 border border-rose-300'
                  }`}>
                    {item.stockCount > 0 ? `${item.stockCount} Stock` : 'Out of Stock'}
                  </span>
                </div>

                {/* Price Matrix Grid */}
                <div className={`grid grid-cols-3 gap-0.5 p-1 rounded-lg border text-center mb-1.5 ${
                  theme === 'dark' ? 'bg-slate-900/50 border-slate-800/80' : 'bg-white border-slate-800'
                }`}>
                  <div>
                    <span className="text-[8px] text-slate-500 font-bold block">Down Pay</span>
                    <span className={`font-mono font-black text-[11px] ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'}`}>
                      ฿{item.downPayment.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] text-orange-600 font-bold block">6 Months</span>
                    <span className={`font-mono font-bold text-[11px] ${theme === 'dark' ? 'text-orange-300' : 'text-orange-700'}`}>
                      ฿{item.monthly6m.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] text-purple-600 font-bold block">3 Months</span>
                    <span className={`font-mono font-bold text-[11px] ${theme === 'dark' ? 'text-purple-300' : 'text-purple-700'}`}>
                      ฿{item.monthly3m.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center space-x-1">
                  <button
                    id={`mobile-sale-btn-${item.id}`}
                    onClick={() => onSelectForSale(item)}
                    disabled={item.stockCount <= 0}
                    className={`flex-1 py-1 rounded-lg font-extrabold text-[11px] flex items-center justify-center space-x-1 transition-all ${
                      item.stockCount > 0
                        ? 'bg-orange-600 hover:bg-orange-500 text-white shadow-xs active:scale-95'
                        : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>Sell</span>
                  </button>

                  <button
                    id={`mobile-edit-phone-btn-${item.id}`}
                    onClick={() => setEditingPhone(item)}
                    className={`p-1 rounded-lg border flex items-center justify-center gap-1 font-bold text-xs ${
                      theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                        : 'bg-amber-100 text-amber-900 border-slate-800 hover:bg-amber-200'
                    }`}
                    title="Edit Model, Price or Stock"
                  >
                    <Edit className="w-3 h-3" />
                  </button>

                  <button
                    id={`mobile-delete-phone-btn-${item.id}`}
                    onClick={() => setDeletingPhone(item)}
                    className={`p-1 rounded-lg border flex items-center justify-center gap-1 font-bold text-xs ${
                      theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-rose-400 hover:bg-slate-700'
                        : 'bg-rose-100 text-rose-800 border-slate-800 hover:bg-rose-200'
                    }`}
                    title="Delete Phone Model"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            
            {/* Table Header with double duration groups matching sheet image */}
            <thead>
              <tr className={`${
                theme === 'dark' ? 'bg-slate-800/90 text-slate-200 border-slate-700' : 'bg-amber-100/90 text-slate-900 border-slate-800'
              } border-b-2 uppercase font-extrabold tracking-wider`}>
                <th className={`py-3.5 px-4 text-center w-12 border-r ${theme === 'dark' ? 'border-slate-700' : 'border-slate-800'}`}>No</th>
                <th className={`py-3.5 px-4 border-r ${theme === 'dark' ? 'border-slate-700' : 'border-slate-800'}`}>Phone Model</th>
                <th className={`py-3.5 px-4 text-center border-r ${theme === 'dark' ? 'border-slate-700' : 'border-slate-800'}`}>Capacity</th>
                <th className={`py-3.5 px-4 text-right border-r ${theme === 'dark' ? 'border-slate-700 text-emerald-400' : 'border-slate-800 text-emerald-800'}`}>
                  Down Payment (฿)
                </th>
                
                {/* 6 Months Group */}
                <th className={`py-3.5 px-4 text-center border-r ${
                  theme === 'dark' ? 'bg-orange-500/10 border-slate-700 text-orange-400' : 'bg-orange-500/15 border-slate-800 text-orange-950 font-black'
                }`}>
                  Duration
                </th>
                <th className={`py-3.5 px-4 text-right border-r font-black ${
                  theme === 'dark' ? 'bg-orange-500/10 border-slate-700 text-orange-400' : 'bg-orange-500/15 border-slate-800 text-orange-950'
                }`}>
                  Monthly (6 Months)
                </th>

                {/* 3 Months Group */}
                <th className={`py-3.5 px-4 text-center border-r ${
                  theme === 'dark' ? 'bg-purple-500/10 border-slate-700 text-purple-400' : 'bg-purple-500/15 border-slate-800 text-purple-950 font-black'
                }`}>
                  Duration
                </th>
                <th className={`py-3.5 px-4 text-right border-r font-black ${
                  theme === 'dark' ? 'bg-purple-500/10 border-slate-700 text-purple-400' : 'bg-purple-500/15 border-slate-800 text-purple-950'
                }`}>
                  Monthly (3 Months)
                </th>

                <th className={`py-3.5 px-4 text-center border-r ${theme === 'dark' ? 'border-slate-700' : 'border-slate-800'}`}>Stock</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody className={`divide-y-2 ${theme === 'dark' ? 'divide-slate-800' : 'divide-slate-800'}`}>
              {filteredCatalog.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 font-medium">
                    No phone models matching search parameters.
                  </td>
                </tr>
              ) : (
                filteredCatalog.map((item, idx) => (
                  <tr
                    key={`desktop-catalog-${item.id}-${idx}`}
                    className={`transition-colors ${
                      theme === 'dark' ? 'hover:bg-slate-800/50' : 'hover:bg-amber-50/90'
                    }`}
                  >
                    {/* No */}
                    <td className={`py-3 px-4 text-center font-mono font-bold border-r ${
                      theme === 'dark' ? 'text-slate-400 border-slate-700' : 'text-slate-800 border-slate-800'
                    }`}>
                      {idx + 1}
                    </td>

                    {/* Phone Model */}
                    <td className={`py-3 px-4 font-bold border-r ${
                      theme === 'dark' ? 'border-slate-700 text-slate-100' : 'border-slate-800 text-slate-900'
                    }`}>
                      <div className="flex items-center space-x-2">
                        <Smartphone className="w-4 h-4 text-orange-500 shrink-0" />
                        <span className="text-sm font-bold">{item.model}</span>
                      </div>
                    </td>

                    {/* Capacity */}
                    <td className={`py-3 px-4 text-center border-r ${
                      theme === 'dark' ? 'border-slate-700' : 'border-slate-800'
                    }`}>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full font-mono font-bold text-[11px] ${
                        item.capacity === '256 GB'
                          ? theme === 'dark' ? 'bg-purple-500/15 text-purple-400 border border-purple-500/20' : 'bg-purple-100 text-purple-800 border border-purple-300'
                          : theme === 'dark' ? 'bg-orange-500/15 text-orange-400 border border-orange-500/20' : 'bg-orange-100 text-orange-800 border border-orange-300'
                      }`}>
                        {item.capacity}
                      </span>
                    </td>

                    {/* Down Payment */}
                    <td className={`py-3 px-4 text-right font-mono font-black text-sm border-r ${
                      theme === 'dark' ? 'text-emerald-400 border-slate-700' : 'text-emerald-800 border-slate-800'
                    }`}>
                      ฿{item.downPayment.toLocaleString()}
                    </td>

                    {/* 6 Months Duration */}
                    <td className={`py-3 px-4 text-center font-bold border-r ${
                      theme === 'dark' ? 'bg-orange-500/5 border-slate-700 text-slate-300' : 'bg-orange-50/60 border-slate-800 text-orange-950'
                    }`}>
                      6 months
                    </td>

                    {/* 6 Months Monthly Installment */}
                    <td className={`py-3 px-4 text-right font-mono font-extrabold text-sm border-r ${
                      theme === 'dark' ? 'bg-orange-500/5 border-slate-700 text-orange-400' : 'bg-orange-50/60 border-slate-800 text-orange-800'
                    }`}>
                      ฿{item.monthly6m.toLocaleString()}
                    </td>

                    {/* 3 Months Duration */}
                    <td className={`py-3 px-4 text-center font-bold border-r ${
                      theme === 'dark' ? 'bg-purple-500/5 border-slate-700 text-slate-300' : 'bg-purple-50/60 border-slate-800 text-purple-950'
                    }`}>
                      3 months
                    </td>

                    {/* 3 Months Monthly Installment */}
                    <td className={`py-3 px-4 text-right font-mono font-extrabold text-sm border-r ${
                      theme === 'dark' ? 'bg-purple-500/5 border-slate-700 text-purple-400' : 'bg-purple-50/60 border-slate-800 text-purple-800'
                    }`}>
                      ฿{item.monthly3m.toLocaleString()}
                    </td>

                    {/* Stock Status */}
                    <td className={`py-3 px-4 text-center border-r ${
                      theme === 'dark' ? 'border-slate-700' : 'border-slate-800'
                    }`}>
                      <span className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-extrabold ${
                        item.stockCount > 5
                          ? theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : item.stockCount > 0
                          ? theme === 'dark' ? 'bg-amber-500/15 text-amber-400' : 'bg-yellow-100 text-yellow-900 border border-yellow-300'
                          : theme === 'dark' ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}>
                        {item.stockCount > 0 ? `${item.stockCount} Units` : 'Out of Stock'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          id={`sale-btn-${item.id}`}
                          onClick={() => onSelectForSale(item)}
                          disabled={item.stockCount <= 0}
                          className={`px-3 py-1.5 rounded-lg font-black text-[11px] flex items-center space-x-1.5 transition-all ${
                            item.stockCount > 0
                              ? 'bg-orange-600 hover:bg-orange-500 text-white shadow-md shadow-orange-500/20'
                              : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Sell</span>
                        </button>

                        <button
                          id={`edit-phone-btn-${item.id}`}
                          onClick={() => setEditingPhone(item)}
                          className={`px-2 py-1.5 rounded-lg border transition-colors flex items-center gap-1 font-bold text-[11px] ${
                            theme === 'dark' 
                              ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' 
                              : 'bg-amber-100 border-slate-800 text-amber-950 hover:bg-amber-200'
                          }`}
                          title="Edit Phone Model"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          id={`delete-phone-btn-${item.id}`}
                          onClick={() => setDeletingPhone(item)}
                          className={`px-2 py-1.5 rounded-lg border transition-colors flex items-center gap-1 font-bold text-[11px] ${
                            theme === 'dark' 
                              ? 'bg-slate-800 border-slate-700 text-rose-400 hover:bg-slate-700' 
                              : 'bg-rose-100 border-slate-800 text-rose-950 hover:bg-rose-200'
                          }`}
                          title="Delete Phone Model"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Phone Modal */}
      {editingPhone && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-2 sm:p-4">
          <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
            <div className={`w-full max-w-md my-auto p-6 rounded-2xl border shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Edit className="w-5 h-5 text-amber-500" />
              Edit Phone Model
            </h3>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block mb-1 font-bold">Phone Model</label>
                <input
                  type="text"
                  value={editingPhone.model}
                  onChange={(e) => setEditingPhone({ ...editingPhone, model: e.target.value })}
                  className="w-full p-2.5 rounded-xl border bg-transparent font-bold"
                  required
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">Storage Capacity</label>
                <select
                  value={editingPhone.capacity}
                  onChange={(e) => setEditingPhone({ ...editingPhone, capacity: e.target.value })}
                  className={`w-full p-2.5 rounded-xl border bg-transparent font-bold ${
                    theme === 'dark' ? 'bg-slate-900' : 'bg-white'
                  }`}
                >
                  <option value="128 GB">128 GB</option>
                  <option value="256 GB">256 GB</option>
                  <option value="512 GB">512 GB</option>
                  <option value="1 TB">1 TB</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-bold">Down Payment (฿)</label>
                <input
                  type="number"
                  value={editingPhone.downPayment}
                  onChange={(e) => setEditingPhone({ ...editingPhone, downPayment: parseFloat(e.target.value) || 0 })}
                  className="w-full p-2.5 rounded-xl border bg-transparent font-mono font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-bold">6 Months Monthly (฿)</label>
                  <input
                    type="number"
                    value={editingPhone.monthly6m}
                    onChange={(e) => setEditingPhone({ ...editingPhone, monthly6m: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 rounded-xl border bg-transparent font-mono font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block mb-1 font-bold">3 Months Monthly (฿)</label>
                  <input
                    type="number"
                    value={editingPhone.monthly3m}
                    onChange={(e) => setEditingPhone({ ...editingPhone, monthly3m: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 rounded-xl border bg-transparent font-mono font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Stock Inventory (Units)</label>
                <input
                  type="number"
                  value={editingPhone.stockCount}
                  onChange={(e) => setEditingPhone({ ...editingPhone, stockCount: parseInt(e.target.value, 10) || 0 })}
                  className="w-full p-2.5 rounded-xl border bg-transparent font-mono font-bold"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-700/40">
                <button
                  type="button"
                  onClick={() => setEditingPhone(null)}
                  className={`px-4 py-2 rounded-xl font-bold ${
                    theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )}

      {/* Delete Confirmation Modal */}
      {deletingPhone && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-2 sm:p-4 flex items-center justify-center">
          <div className={`w-full max-w-sm p-6 rounded-2xl border shadow-2xl ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-center mb-2">Delete Phone Model?</h3>
            <p className="text-xs text-center text-slate-500 dark:text-slate-400 mb-6">
              <strong className="text-slate-900 dark:text-white">{deletingPhone.model} ({deletingPhone.capacity})</strong> ဖုန်းမော်ဒယ်ကို စတော့စာရင်းမှ ဖျက်ပစ်ရန် သေချာပါသလား?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeletingPhone(null)}
                className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${
                  theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeletePhoneModel) {
                    onDeletePhoneModel(deletingPhone.id);
                  }
                  setDeletingPhone(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-600/20"
              >
                Delete Model
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Phone Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-2 sm:p-4">
          <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
            <div className={`w-full max-w-md my-auto p-6 rounded-2xl border shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-500" />
              Add New Phone Model
            </h3>

            <form onSubmit={handleCreateNew} className="space-y-4 text-xs">
              <div>
                <label className="block mb-1 font-medium">Phone Model (e.g. iPhone 17 Pro Max)</label>
                <input
                  type="text"
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  placeholder="iPhone Model Name"
                  className="w-full p-2.5 rounded-xl border bg-transparent"
                  required
                />
              </div>

              <div>
                <label className="block mb-1 font-medium">Storage Capacity</label>
                <select
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                  className="w-full p-2.5 rounded-xl border bg-transparent"
                >
                  <option value="128 GB">128 GB</option>
                  <option value="256 GB">256 GB</option>
                  <option value="512 GB">512 GB</option>
                  <option value="1 TB">1 TB</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-medium">Down Payment (฿)</label>
                <input
                  type="number"
                  value={newDownPayment}
                  onChange={(e) => setNewDownPayment(e.target.value)}
                  placeholder="3300"
                  className="w-full p-2.5 rounded-xl border bg-transparent font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">6 Months Monthly (฿)</label>
                  <input
                    type="number"
                    value={newMonthly6m}
                    onChange={(e) => setNewMonthly6m(e.target.value)}
                    placeholder="1480"
                    className="w-full p-2.5 rounded-xl border bg-transparent font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">3 Months Monthly (฿)</label>
                  <input
                    type="number"
                    value={newMonthly3m}
                    onChange={(e) => setNewMonthly3m(e.target.value)}
                    placeholder="2900"
                    className="w-full p-2.5 rounded-xl border bg-transparent font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-medium">Initial Stock Count</label>
                <input
                  type="number"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="w-full p-2.5 rounded-xl border bg-transparent font-mono"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-700/40">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-700 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  Add Model
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )}

    </div>
  );
};
