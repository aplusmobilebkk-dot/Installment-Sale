import React, { useState } from 'react';
import { X, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { StaffAccount } from '../types';

interface ChangePasswordModalProps {
  staffList: StaffAccount[];
  initialStaff?: StaffAccount | null;
  theme: 'light' | 'dark';
  onClose: () => void;
  onUpdateStaff: (updatedStaff: StaffAccount) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  staffList,
  initialStaff,
  theme,
  onClose,
  onUpdateStaff,
}) => {
  const [userName, setUserName] = useState(initialStaff ? initialStaff.name : '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [retypeNewPassword, setRetypeNewPassword] = useState('');

  // Eye toggles for show/hide password
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showRetypePassword, setShowRetypePassword] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!userName.trim()) {
      setError('Please enter user name');
      return;
    }

    // Find staff account by name or ID (case insensitive match)
    const matchedStaff = staffList.find(
      (s) =>
        s.name.toLowerCase().trim() === userName.toLowerCase().trim() ||
        s.id.toLowerCase().trim() === userName.toLowerCase().trim()
    );

    if (!matchedStaff) {
      setError(`Staff account "${userName}" not found. Please check user name.`);
      return;
    }

    // Find if there is any admin pin code for recovery override
    const adminStaff = staffList.find((s) => s.role === 'ADMIN');
    const isAdminOverride = adminStaff && currentPassword === adminStaff.pinCode;

    // Verify current password (must match staff's current pinCode or admin pinCode)
    if (currentPassword !== matchedStaff.pinCode && !isAdminOverride) {
      setError('Current password is incorrect. (Use current PIN or Admin PIN)');
      return;
    }

    if (!newPassword || newPassword.length < 4) {
      setError('New password / PIN must be at least 4 digits or characters');
      return;
    }

    if (newPassword !== retypeNewPassword) {
      setError('New password and Re-type new password do not match');
      return;
    }

    // All valid - update staff
    const updatedStaff: StaffAccount = {
      ...matchedStaff,
      pinCode: newPassword.trim(),
    };

    onUpdateStaff(updatedStaff);
    setSuccess(`Password for ${matchedStaff.name} updated successfully!`);

    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md p-3 sm:p-4">
      <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
        <div
          className={`w-full max-w-md my-auto p-6 sm:p-8 rounded-3xl border shadow-2xl transition-all ${
            theme === 'dark'
              ? 'bg-slate-900 border-slate-800 text-slate-100'
              : 'bg-white border-amber-200 text-slate-900'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-700/20 mb-6">
            <h2 className="text-base sm:text-lg font-black tracking-wider text-orange-500 uppercase">
              CHANGE PASSWORD
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {success ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-500 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="font-extrabold text-sm text-emerald-500">{success}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* USER NAME */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase mb-1.5">
                  USER NAME
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Enter User Name"
                  className={`w-full px-4 py-3 rounded-2xl border text-sm font-semibold outline-none transition-all ${
                    theme === 'dark'
                      ? 'bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-orange-500'
                      : 'bg-slate-50/80 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-orange-500'
                  }`}
                  required
                />
              </div>

              {/* CURRENT PASSWORD */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase mb-1.5">
                  CURRENT PASSWORD
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="current_passcode_field"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    data-1p-ignore="true"
                    data-lpignore="true"
                    style={{ WebkitTextSecurity: showCurrentPassword ? 'none' : 'disc' } as React.CSSProperties}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className={`w-full pl-4 pr-11 py-3 rounded-2xl border text-sm font-semibold outline-none transition-all ${
                      theme === 'dark'
                        ? 'bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-orange-500'
                        : 'bg-slate-50/80 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-orange-500'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* NEW PASSWORD */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase mb-1.5">
                  NEW PASSWORD
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="new_passcode_field"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    data-1p-ignore="true"
                    data-lpignore="true"
                    style={{ WebkitTextSecurity: showNewPassword ? 'none' : 'disc' } as React.CSSProperties}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className={`w-full pl-4 pr-11 py-3 rounded-2xl border text-sm font-semibold outline-none transition-all ${
                      theme === 'dark'
                        ? 'bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-orange-500'
                        : 'bg-slate-50/80 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-orange-500'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* RE-TYPE NEW PASSWORD */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase mb-1.5">
                  RE-TYPE NEW PASSWORD
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="retype_passcode_field"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    data-1p-ignore="true"
                    data-lpignore="true"
                    style={{ WebkitTextSecurity: showRetypePassword ? 'none' : 'disc' } as React.CSSProperties}
                    value={retypeNewPassword}
                    onChange={(e) => setRetypeNewPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className={`w-full pl-4 pr-11 py-3 rounded-2xl border text-sm font-semibold outline-none transition-all ${
                      theme === 'dark'
                        ? 'bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-orange-500'
                        : 'bg-slate-50/80 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-orange-500'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowRetypePassword(!showRetypePassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showRetypePassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className={`w-full py-3 rounded-2xl border font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md shadow-orange-500/30"
                >
                  SAVE CHANGES
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
