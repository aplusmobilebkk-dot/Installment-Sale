import React, { useState } from 'react';
import { Users, UserPlus, KeyRound, Shield, Check, Lock, Phone, UserCheck, Award, Edit3, Trash2, X, Power, UserX } from 'lucide-react';
import { StaffAccount, SaleRecord } from '../types';

interface StaffManagerProps {
  staffList: StaffAccount[];
  activeStaff: StaffAccount | null;
  sales: SaleRecord[];
  theme: 'light' | 'dark';
  isAdmin: boolean;
  onSelectActiveStaff: (staff: StaffAccount) => void;
  onAddStaff?: (newStaff: Omit<StaffAccount, 'id' | 'createdAt'>) => void;
  onUpdateStaff?: (updatedStaff: StaffAccount) => void;
  onDeleteStaff?: (staffId: string) => void;
  onToggleStaffStatus?: (staffId: string) => void;
}

export const StaffManager: React.FC<StaffManagerProps> = ({
  staffList,
  activeStaff,
  sales,
  theme,
  isAdmin,
  onSelectActiveStaff,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onToggleStaffStatus,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffAccount | null>(null);
  const [pinAuthStaff, setPinAuthStaff] = useState<StaffAccount | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Add Staff form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffAccount['role']>('SALE_STAFF');
  const [pinCode, setPinCode] = useState('');
  const [phone, setPhone] = useState('');
  const [addError, setAddError] = useState('');

  // Edit Staff form state
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<StaffAccount['role']>('SALE_STAFF');
  const [editPinCode, setEditPinCode] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [editError, setEditError] = useState('');

  const getRoleInfo = (r: StaffAccount['role']) => {
    if (r === 'ADMIN') {
      return {
        label: 'Admin',
        badgeClass: theme === 'dark' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'bg-purple-100 text-purple-900 border border-purple-300',
        avatarClass: theme === 'dark' ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30' : 'bg-purple-100 text-purple-900 border border-purple-300',
        icon: '👑'
      };
    }
    if (r === 'ACCOUNTANT') {
      return {
        label: 'Accountant',
        badgeClass: theme === 'dark' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30' : 'bg-teal-100 text-teal-900 border border-teal-300',
        avatarClass: theme === 'dark' ? 'bg-teal-600/20 text-teal-400 border border-teal-500/30' : 'bg-teal-100 text-teal-900 border border-teal-300',
        icon: '📊'
      };
    }
    return {
      label: 'Sale Staff',
      badgeClass: theme === 'dark' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-amber-100 text-amber-900 border border-amber-300',
      avatarClass: theme === 'dark' ? 'bg-orange-600/20 text-orange-400 border border-orange-500/30' : 'bg-orange-100 text-orange-900 border border-orange-300',
      icon: '👤'
    };
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinAuthStaff) return;

    if (enteredPin === pinAuthStaff.pinCode) {
      onSelectActiveStaff(pinAuthStaff);
      setPinAuthStaff(null);
      setEnteredPin('');
      setPinError('');
    } else {
      setPinError('Incorrect PIN code. Please try again.');
    }
  };

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');

    if (!name.trim()) {
      setAddError('Please enter staff name');
      return;
    }
    if (!pinCode || pinCode.length < 4) {
      setAddError('PIN Code must be at least 4 digits');
      return;
    }

    if (onAddStaff) {
      onAddStaff({
        name: name.trim(),
        role,
        pinCode: pinCode.trim(),
        phone: phone.trim(),
        active: true,
      });
    }

    setShowAddModal(false);
    setName('');
    setRole('SALE_STAFF');
    setPinCode('');
    setPhone('');
  };

  const handleOpenEditModal = (staff: StaffAccount) => {
    setEditingStaff(staff);
    setEditName(staff.name);
    setEditRole(staff.role);
    setEditPinCode(staff.pinCode);
    setEditPhone(staff.phone || '');
    setEditActive(staff.active !== false);
    setEditError('');
  };

  const handleEditStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !onUpdateStaff) return;
    setEditError('');

    if (!editName.trim()) {
      setEditError('Please enter staff name');
      return;
    }
    if (!editPinCode || editPinCode.length < 4) {
      setEditError('PIN Code must be at least 4 digits');
      return;
    }

    onUpdateStaff({
      ...editingStaff,
      name: editName.trim(),
      role: editRole,
      pinCode: editPinCode.trim(),
      phone: editPhone.trim(),
      active: editActive,
    });

    setEditingStaff(null);
  };

  const handleDeleteStaffClick = (staffId: string) => {
    if (onDeleteStaff) {
      onDeleteStaff(staffId);
    }
    setEditingStaff(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className={`p-5 sm:p-6 rounded-2xl border transition-all ${
        theme === 'dark' ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-amber-200/90 shadow-sm'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black flex items-center gap-2">
              <Users className="w-6 h-6 text-purple-600" />
              Staff Accounts & Sales Performance
            </h2>
            <p className={`text-xs mt-1 font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>
              Switch between sales agent accounts using 4-digit PINs, create new accounts, or edit existing staff details.
            </p>
          </div>

          {onAddStaff && (
            <button
              id="add-staff-account-btn"
              type="button"
              onClick={() => {
                setName('');
                setRole('SALE_STAFF');
                setPinCode('');
                setPhone('');
                setAddError('');
                setShowAddModal(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs flex items-center space-x-2 shadow-md shadow-purple-500/20 transition-all shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Create Staff Account</span>
            </button>
          )}
        </div>
      </div>

      {/* Staff Accounts Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {staffList.map((staff, idx) => {
          const isActiveLoggedIn = activeStaff?.id === staff.id;
          
          // Calculate staff sales stats
          const staffSales = sales.filter(
            (s) =>
              s.staffId === staff.id ||
              (s.staffName && staff.name && s.staffName.trim().toLowerCase() === staff.name.trim().toLowerCase())
          );
          const totalSalesCount = staffSales.length;
          const totalDownPaymentCollected = staffSales.reduce((acc, s) => acc + s.downPaymentAmount, 0);

          return (
            <div
              key={`staff-${staff.id}-${idx}`}
              className={`p-5 rounded-2xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                isActiveLoggedIn
                  ? theme === 'dark'
                    ? 'border-orange-500/60 bg-orange-500/10 shadow-lg shadow-orange-500/10'
                    : 'border-orange-400 bg-orange-50 shadow-md shadow-orange-500/10'
                  : theme === 'dark'
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-amber-200 shadow-sm'
              }`}
            >
              <div>
                {/* Header row in card */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    {(() => {
                      const roleInfo = getRoleInfo(staff.role);
                      return (
                        <>
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg shrink-0 ${roleInfo.avatarClass}`}>
                            {staff.name.slice(0, 2).toUpperCase()}
                          </div>

                          <div>
                            <h3 className={`font-black text-sm flex items-center gap-1.5 ${
                              theme === 'dark' ? 'text-slate-100' : 'text-slate-900'
                            }`}>
                              {staff.name}
                            </h3>
                            <div className="flex items-center space-x-2 mt-0.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-black border flex items-center gap-1 ${roleInfo.badgeClass}`}>
                                <span>{roleInfo.icon}</span>
                                <span>{roleInfo.label}</span>
                              </span>
                              <span className={`text-xs font-mono font-bold ${
                                theme === 'dark' ? 'text-slate-400' : 'text-slate-700'
                              }`}>{staff.id}</span>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Actions: Edit and Delete */}
                  <div className="flex items-center space-x-1.5">
                    {onUpdateStaff && (
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(staff)}
                        className={`p-2 rounded-lg border text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                          theme === 'dark'
                            ? 'bg-slate-800 hover:bg-slate-700 text-purple-300 border-slate-700'
                            : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-200'
                        }`}
                        title="Edit staff account details"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">Edit</span>
                      </button>
                    )}

                    {onDeleteStaff && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete staff account "${staff.name}" (${staff.id})?`)) {
                            onDeleteStaff(staff.id);
                          }
                        }}
                        className={`p-2 rounded-lg border text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                          theme === 'dark'
                            ? 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border-rose-800/60'
                            : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                        }`}
                        title="Delete staff account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Status indicator if active logged in or inactive */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {isActiveLoggedIn && (
                    <span className="bg-orange-500/20 text-orange-400 border border-orange-500/30 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                      <UserCheck className="w-3 h-3" /> Active Logged In
                    </span>
                  )}
                  {staff.active === false && (
                    <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                      <UserX className="w-3 h-3" /> Inactive
                    </span>
                  )}
                  <span className={`text-[11px] font-mono font-bold flex items-center gap-1 px-2 py-0.5 rounded border ${
                    theme === 'dark' ? 'bg-slate-800 text-purple-300 border-slate-700' : 'bg-purple-50 text-purple-800 border-purple-200'
                  }`}>
                    <KeyRound className="w-3 h-3 text-purple-500" />
                    PIN: <span className="font-black text-amber-500">{staff.pinCode}</span>
                  </span>
                  {staff.phone && (
                    <span className={`text-[11px] font-mono font-semibold flex items-center gap-1 ${
                      theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      <Phone className="w-3 h-3 text-slate-400" />
                      {staff.phone}
                    </span>
                  )}
                </div>

                {/* Performance Stats */}
                <div className={`mt-4 pt-3 border-t grid grid-cols-2 gap-2 text-center text-xs ${
                  theme === 'dark' ? 'border-slate-800/60' : 'border-amber-200'
                }`}>
                  <div className={`p-2 rounded-xl ${
                    theme === 'dark' ? 'bg-slate-800/40' : 'bg-orange-50/80 border border-orange-200'
                  }`}>
                    <span className={`text-[10px] font-bold block ${
                      theme === 'dark' ? 'text-slate-400' : 'text-orange-950'
                    }`}>Sales Recorded</span>
                    <span className={`font-black font-mono text-sm ${
                      theme === 'dark' ? 'text-orange-400' : 'text-orange-800'
                    }`}>{totalSalesCount}</span>
                  </div>
                  <div className={`p-2 rounded-xl ${
                    theme === 'dark' ? 'bg-slate-800/40' : 'bg-emerald-50/80 border border-emerald-200'
                  }`}>
                    <span className={`text-[10px] font-bold block ${
                      theme === 'dark' ? 'text-slate-400' : 'text-emerald-950'
                    }`}>Down Payments Collected</span>
                    <span className={`font-black font-mono text-sm ${
                      theme === 'dark' ? 'text-emerald-400' : 'text-emerald-800'
                    }`}>฿{totalDownPaymentCollected.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Switch / Login Button */}
              <div className="mt-4 pt-2">
                {!isActiveLoggedIn ? (
                  <button
                    id={`login-staff-btn-${staff.id}`}
                    type="button"
                    onClick={() => {
                      setPinAuthStaff(staff);
                      setEnteredPin('');
                      setPinError('');
                    }}
                    className={`w-full py-2 rounded-xl font-black text-xs flex items-center justify-center space-x-1.5 transition-all border cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                    <span>Switch to Account (Enter PIN)</span>
                  </button>
                ) : (
                  <div className={`w-full py-2 text-center font-black text-xs rounded-xl border ${
                    theme === 'dark'
                      ? 'text-orange-400 bg-orange-500/10 border-orange-500/20'
                      : 'text-orange-950 bg-orange-100 border-orange-300'
                  }`}>
                    Currently Active User
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PIN Authentication Modal */}
      {pinAuthStaff && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md p-2 sm:p-4">
          <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
            <div className={`w-full max-w-sm my-auto p-6 rounded-3xl border shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-amber-300 text-slate-900 shadow-xl'
            }`}>
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 mx-auto flex items-center justify-center mb-3">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className={`font-black text-base ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{pinAuthStaff.name}</h3>
                <p className={`text-xs mt-1 font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>Enter 4-digit PIN to switch active user</p>
              </div>

              <form onSubmit={handlePinSubmit} className="mt-5 space-y-4 text-xs">
                <div>
                  <input
                    type="text"
                    name="staff_pin_code_field"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    data-1p-ignore="true"
                    data-lpignore="true"
                    style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
                    value={enteredPin}
                    onChange={(e) => setEnteredPin(e.target.value)}
                    placeholder="PIN / Passcode"
                    className={`w-full p-3 rounded-xl border text-center font-mono font-black text-lg tracking-widest outline-none ${
                      theme === 'dark'
                        ? 'bg-transparent border-slate-700 text-white focus:border-amber-400'
                        : 'bg-white border-amber-300 text-slate-900 focus:border-amber-500'
                    }`}
                    autoFocus
                    required
                  />
                </div>

                {pinError && (
                  <p className="text-rose-600 text-center font-bold text-[11px]">{pinError}</p>
                )}

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPinAuthStaff(null)}
                    className={`px-4 py-2 rounded-xl font-bold cursor-pointer ${
                      theme === 'dark' ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
                  >
                    Confirm Login
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add New Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md p-2 sm:p-4">
          <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
            <div className={`w-full max-w-md my-auto p-6 rounded-3xl border shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-amber-300 text-slate-900 shadow-xl'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className={`font-black text-base flex items-center gap-2 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  <UserPlus className="w-5 h-5 text-purple-600" />
                  Create New Staff Account
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddStaffSubmit} className="space-y-4 text-xs">
                {addError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
                    {addError}
                  </div>
                )}

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Staff Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Somchai Srisuk"
                    className={`w-full p-2.5 rounded-xl border font-bold ${
                      theme === 'dark' ? 'bg-transparent border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Account Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className={`w-full p-2.5 rounded-xl border font-bold ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                  >
                    <option value="ADMIN" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>
                      👑 Admin (Full System Access)
                    </option>
                    <option value="ACCOUNTANT" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>
                      📊 Accountant (Finance & Reports Access)
                    </option>
                    <option value="SALE_STAFF" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>
                      👤 Sale Staff (Daily Sales Entry)
                    </option>
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>4-Digit PIN Code *</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="1234"
                    className={`w-full p-2.5 rounded-xl border font-mono font-black ${
                      theme === 'dark' ? 'bg-transparent border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081-234-5678"
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold ${
                      theme === 'dark' ? 'bg-transparent border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                  />
                </div>

                <div className={`flex justify-end space-x-2 pt-3 border-t ${
                  theme === 'dark' ? 'border-slate-700/40' : 'border-amber-200'
                }`}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className={`px-4 py-2 rounded-xl font-bold cursor-pointer ${
                      theme === 'dark' ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black cursor-pointer shadow-md"
                  >
                    Create Account
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md p-2 sm:p-4">
          <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
            <div className={`w-full max-w-md my-auto p-6 rounded-3xl border shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-amber-300 text-slate-900 shadow-xl'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className={`font-black text-base flex items-center gap-2 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  <Edit3 className="w-5 h-5 text-purple-600" />
                  Edit Staff Account ({editingStaff.id})
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditStaffSubmit} className="space-y-4 text-xs">
                {editError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
                    {editError}
                  </div>
                )}

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Staff Name *</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-bold ${
                      theme === 'dark' ? 'bg-transparent border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Account Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as any)}
                    className={`w-full p-2.5 rounded-xl border font-bold ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                  >
                    <option value="ADMIN" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>
                      👑 Admin (Full System Access)
                    </option>
                    <option value="ACCOUNTANT" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>
                      📊 Accountant (Finance & Reports Access)
                    </option>
                    <option value="SALE_STAFF" className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 font-bold'}>
                      👤 Sale Staff (Daily Sales Entry)
                    </option>
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>4-Digit PIN Code *</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={editPinCode}
                    onChange={(e) => setEditPinCode(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-mono font-black ${
                      theme === 'dark' ? 'bg-transparent border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block mb-1 font-extrabold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Phone Number</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold ${
                      theme === 'dark' ? 'bg-transparent border-slate-700 text-white' : 'bg-white border-amber-300 text-slate-900'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl border bg-slate-800/30 border-slate-700/50">
                  <span className={`font-bold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                    Account Status
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditActive(!editActive)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                      editActive
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {editActive ? 'Active' : 'Inactive'}
                  </button>
                </div>

                <div className={`flex items-center justify-between pt-3 border-t ${
                  theme === 'dark' ? 'border-slate-700/40' : 'border-amber-200'
                }`}>
                  {onDeleteStaff && (
                    <button
                      type="button"
                      onClick={() => handleDeleteStaffClick(editingStaff.id)}
                      className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs flex items-center gap-1 cursor-pointer transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}

                  <div className="flex items-center space-x-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setEditingStaff(null)}
                      className={`px-4 py-2 rounded-xl font-bold cursor-pointer ${
                        theme === 'dark' ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black cursor-pointer shadow-md"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
