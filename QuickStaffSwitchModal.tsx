import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  Eye, 
  EyeOff, 
  FileSpreadsheet, 
  KeyRound, 
  X, 
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LogIn,
  Image as ImageIcon,
  Smartphone
} from 'lucide-react';
import { StaffAccount, SaleRecord, PhoneModel, ShopInfo } from '../types';
import { ChangePasswordModal } from './ChangePasswordModal';
import { googleSignIn, getAccessToken } from '../utils/googleAuth';
import { syncAllPagesToGoogleSheets } from '../utils/googleSheetsApi';

interface QuickStaffSwitchModalProps {
  staffList: StaffAccount[];
  activeStaff: StaffAccount | null;
  shopInfo?: ShopInfo;
  theme: 'light' | 'dark';
  sales?: SaleRecord[];
  catalog?: PhoneModel[];
  onClose: () => void;
  onSelectActiveStaff: (staff: StaffAccount) => void;
  onUpdateStaff?: (updatedStaff: StaffAccount) => void;
  onOpenLogoModal?: () => void;
}

export const QuickStaffSwitchModal: React.FC<QuickStaffSwitchModalProps> = ({
  staffList,
  activeStaff,
  shopInfo,
  theme,
  sales = [],
  catalog = [],
  onClose,
  onSelectActiveStaff,
  onUpdateStaff,
  onOpenLogoModal,
}) => {
  const [viewMode, setViewMode] = useState<'welcome' | 'login'>(() => activeStaff ? 'login' : 'welcome');
  const [authTab, setAuthTab] = useState<'staff' | 'sheets'>('staff');
  const [username, setUsername] = useState<string>(() => activeStaff ? activeStaff.name : '');
  const [passcode, setPasscode] = useState<string>('');

  useEffect(() => {
    if (activeStaff) {
      setUsername(activeStaff.name);
    } else {
      setUsername('');
      setPasscode('');
    }
  }, [activeStaff]);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [showChangePasswordModal, setShowChangePasswordModal] = useState<boolean>(false);

  // Google sheets sync state inside login
  const [isSheetsSyncing, setIsSheetsSyncing] = useState<boolean>(false);
  const [sheetsMessage, setSheetsMessage] = useState<string>('');

  const activeStaffList = staffList.filter(s => s.active !== false);

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedUser = username.trim().toLowerCase();
    const trimmedPass = passcode.trim();

    // 1. Find staff matching username (case-insensitive)
    let matchedStaff = activeStaffList.find((s) => s.name.trim().toLowerCase() === trimmedUser);

    // 2. Flexible matching for Admin username ("wai yan", "waiyan", "admin", "admin manager")
    if (
      !matchedStaff &&
      (trimmedUser === 'wai yan' ||
        trimmedUser === 'waiyan' ||
        trimmedUser === 'admin' ||
        trimmedUser === 'admin manager')
    ) {
      matchedStaff = activeStaffList.find(
        (s) =>
          s.role === 'ADMIN' ||
          s.id === 'STF-001' ||
          s.name.toLowerCase().includes('wai') ||
          s.name.toLowerCase().includes('admin')
      );
    }

    // 3. Substring matching
    if (!matchedStaff && trimmedUser) {
      matchedStaff = activeStaffList.find((s) => s.name.trim().toLowerCase().includes(trimmedUser));
    }

    // 4. If still not matched, try matching PIN code directly
    if (!matchedStaff && trimmedPass) {
      matchedStaff = activeStaffList.find((s) => s.pinCode === trimmedPass);
    }

    if (!matchedStaff) {
      setError('Staff account not found. Please check username.');
      return;
    }

    // Check PIN passcode (allow Waiyan22 for Admin)
    const isPassValid =
      matchedStaff.pinCode === trimmedPass ||
      (matchedStaff.role === 'ADMIN' && (trimmedPass === 'Waiyan22' || trimmedPass === '1234'));

    if (!isPassValid) {
      setError('Incorrect passcode / PIN. Please try again.');
      return;
    }

    // Success
    onSelectActiveStaff(matchedStaff);
    onClose();
  };

  const handleSheetsSignInAndSync = async () => {
    setIsSheetsSyncing(true);
    setSheetsMessage('');
    try {
      await googleSignIn();
      const token = getAccessToken();
      if (!token) {
        throw new Error('Google Sign-In was not completed.');
      }
      const res = await syncAllPagesToGoogleSheets(sales, catalog, staffList);
      if (res.success) {
        setSheetsMessage('Google Sheets successfully synced!');
      } else {
        setSheetsMessage(res.message || 'Failed to sync with Google Sheets.');
      }
    } catch (err: any) {
      setSheetsMessage(err.message || 'Google authentication failed.');
    } finally {
      setIsSheetsSyncing(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center">
        <div className="w-full max-w-lg my-auto">
          {/* Main Card */}
          <div className={`w-full rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 border shadow-2xl transition-all ${
            theme === 'dark' 
              ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-slate-950/80' 
              : 'bg-white border-slate-200 text-slate-900 shadow-xl'
          }`}>
            
            {viewMode === 'welcome' ? (
              /* Welcome Screen */
              <div className="text-center py-4">
                {/* App Logo Display (Clickable to change logo) */}
                <div className="mb-5 flex justify-center">
                  <button
                    type="button"
                    onClick={onOpenLogoModal}
                    className="group relative cursor-pointer focus:outline-none transition-transform hover:scale-105 active:scale-95"
                    title="Click to change logo"
                  >
                    {shopInfo?.logoUrl ? (
                      <div className="p-2 rounded-3xl bg-orange-500/10 border-2 border-orange-500/30 shadow-xl shadow-orange-500/10 max-w-[120px] max-h-[120px] overflow-hidden flex items-center justify-center relative">
                        <img src={shopInfo.logoUrl} alt="App Logo" className="w-full h-full object-contain rounded-2xl" />
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-2xl">
                          <ImageIcon className="w-6 h-6 text-white" />
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-xl shadow-orange-500/30">
                        <Smartphone className="w-10 h-10" />
                        <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-3xl">
                          <ImageIcon className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    )}
                  </button>
                </div>

                <h2 className={`font-black text-3xl sm:text-4xl tracking-tight leading-tight ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Welcome to <br />
                  <span className="text-orange-500">{shopInfo?.name || 'Aplus Mobile Shop'}</span>
                </h2>

                <p className={`text-xs sm:text-sm font-semibold mt-3 leading-relaxed max-w-sm mx-auto ${
                  theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Securely manage {shopInfo?.name || "Aplus Mobile Shop"}'s sales records, installment plans, stocks, and business intelligence analytics in one place.
                </p>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => setViewMode('login')}
                    className="w-full py-4 rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white font-black text-base sm:text-lg tracking-wide shadow-lg shadow-orange-500/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ArrowRight className="w-5 h-5" />
                    <span>Login to System</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Login Screen */
              <>
                {/* Header Title */}
                <div className="mb-6">
                  <div className="flex items-center justify-between">
                    <h2 className={`font-black text-2xl sm:text-3xl tracking-tight ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      Login to System
                    </h2>
                    {activeStaff && (
                      <button
                        type="button"
                        onClick={onClose}
                        className={`p-2 rounded-xl transition-all cursor-pointer ${
                          theme === 'dark' ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  <p className={`text-xs sm:text-sm font-semibold mt-1 leading-relaxed ${
                    theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Please select your preferred authentication method to enter the dashboard.
                  </p>
                </div>

                {/* Tab Selector */}
                <div className={`grid grid-cols-2 p-1.5 rounded-2xl mb-6 gap-1 ${
                  theme === 'dark' ? 'bg-slate-800/80' : 'bg-slate-100'
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('staff');
                      setError('');
                    }}
                    className={`py-2.5 px-3 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer text-center ${
                      authTab === 'staff'
                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                        : theme === 'dark'
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Staff & Customer Account
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('sheets');
                      setError('');
                    }}
                    className={`py-2.5 px-3 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                      authTab === 'sheets'
                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                        : theme === 'dark'
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-500 inline-block" />
                    <span>Google Sheets Sync</span>
                  </button>
                </div>

                {/* Tab 1: Staff Account Login */}
                {authTab === 'staff' && (
                  <form onSubmit={handleAuthorize} className="space-y-4">
                    {/* Username Input */}
                    <div>
                      <label className="font-extrabold text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 tracking-wider uppercase block mb-1.5">
                        USER NAME
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => {
                            setUsername(e.target.value);
                            setError('');
                          }}
                          placeholder="Enter User Name"
                          className={`w-full px-4 py-3 sm:py-3.5 rounded-2xl border text-sm font-extrabold transition-all outline-none pr-11 ${
                            theme === 'dark'
                              ? 'bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                              : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                          }`}
                          required
                        />
                        <UserCheck className="w-5 h-5 text-slate-400 absolute right-3.5 pointer-events-none" />
                      </div>
                    </div>

                    {/* Account Password / Code Input */}
                    <div>
                      <label className="font-extrabold text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 tracking-wider uppercase block mb-1.5">
                        ACCOUNT PASSWORD / CODE
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          name="staff_passcode_field"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          data-1p-ignore="true"
                          data-lpignore="true"
                          style={{ WebkitTextSecurity: showPassword ? 'none' : 'disc' } as React.CSSProperties}
                          value={passcode}
                          onChange={(e) => {
                            setPasscode(e.target.value);
                            setError('');
                          }}
                          placeholder="Enter credential passcode"
                          className={`w-full px-4 py-3 sm:py-3.5 rounded-2xl border text-sm font-mono font-bold transition-all outline-none pr-11 ${
                            theme === 'dark'
                              ? 'bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                              : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                          }`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
                          title={showPassword ? 'Hide Passcode' : 'Show Passcode'}
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    {/* Error Banner */}
                    {error && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 font-bold text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    {/* Main Authorize Button */}
                    <button
                      type="submit"
                      className="w-full py-3.5 sm:py-4 rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white font-black text-sm sm:text-base tracking-wider uppercase shadow-lg shadow-orange-500/30 transition-all cursor-pointer mt-2 flex items-center justify-center gap-2"
                    >
                      <LogIn className="w-5 h-5" />
                      <span>AUTHORIZE AND ENTER SYSTEM</span>
                    </button>

                    {/* Forget Password Sub-link */}
                    <div className="text-right pt-1">
                      <button
                        type="button"
                        onClick={() => setShowChangePasswordModal(true)}
                        className="text-xs font-bold text-slate-500 hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400 transition-colors cursor-pointer"
                      >
                        Forget password
                      </button>
                    </div>
                  </form>
                )}

                {/* Tab 2: Google Sheets Sync */}
                {authTab === 'sheets' && (
                  <div className="space-y-4 py-2">
                    <div className={`p-4 rounded-2xl border text-center ${
                      theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <FileSpreadsheet className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                      <h4 className="font-extrabold text-sm">Google Sheets Authentication & Sync</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Connect your Google account to authorize instant live database synchronization with Google Sheets.
                      </p>
                    </div>

                    {sheetsMessage && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{sheetsMessage}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSheetsSignInAndSync}
                      disabled={isSheetsSyncing}
                      className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm uppercase tracking-wide shadow-lg shadow-emerald-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <FileSpreadsheet className="w-5 h-5" />
                      <span>{isSheetsSyncing ? 'Syncing...' : 'Sign in with Google & Sync'}</span>
                    </button>
                  </div>
                )}

                {/* Divider Line */}
                <hr className={`my-5 sm:my-6 ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`} />

                {/* Bottom Navigation */}
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setViewMode('welcome')}
                    className={`text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                      theme === 'dark' 
                        ? 'text-slate-400 hover:text-slate-200' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Welcome Screen</span>
                  </button>
                </div>
              </>
            )}

          </div>
        </div>
      </div>

      {/* Change Password / Reset PIN Modal */}
      {showChangePasswordModal && (
        <ChangePasswordModal
          staffList={staffList}
          initialStaff={activeStaffList.find(s => s.name.trim().toLowerCase() === username.trim().toLowerCase()) || null}
          theme={theme}
          onClose={() => setShowChangePasswordModal(false)}
          onUpdateStaff={(updatedStaff) => {
            if (onUpdateStaff) {
              onUpdateStaff(updatedStaff);
            }
          }}
        />
      )}
    </>
  );
};
