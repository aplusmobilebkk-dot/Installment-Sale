import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  X, 
  RefreshCw, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle,
  Database,
  Layers,
  Users,
  Boxes,
  ClipboardList,
  LogIn,
  Download,
  PlusCircle,
  Edit3,
  PieChart,
  UserCheck
} from 'lucide-react';
import { SaleRecord, PhoneModel, StaffAccount, GoogleSheetsConfig } from '../types';
import { 
  syncAllPagesToGoogleSheets, 
  fetchDataFromGoogleSheets, 
  mergeSalesArrays, 
  mergeCatalogArrays, 
  mergeStaffArrays, 
  createNewGoogleSpreadsheet,
  DEFAULT_SPREADSHEET_ID 
} from '../utils/googleSheetsApi';
import { googleSignIn, getAccessToken, initAuth } from '../utils/googleAuth';
import { User } from 'firebase/auth';

interface GoogleSheetSyncModalProps {
  theme: 'light' | 'dark';
  sales: SaleRecord[];
  catalog: PhoneModel[];
  staffList: StaffAccount[];
  sheetsConfig?: GoogleSheetsConfig;
  activeStaff?: StaffAccount | null;
  onClose: () => void;
  onUpdateData?: (sales: SaleRecord[], catalog: PhoneModel[], staffList: StaffAccount[]) => void;
  onUpdateSheetsConfig?: (config: GoogleSheetsConfig) => void;
}

export const GoogleSheetSyncModal: React.FC<GoogleSheetSyncModalProps> = ({
  theme,
  sales,
  catalog,
  staffList,
  sheetsConfig,
  activeStaff,
  onClose,
  onUpdateData,
  onUpdateSheetsConfig,
}) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(!!getAccessToken());
  const [currentSpreadsheetId, setCurrentSpreadsheetId] = useState<string>(
    sheetsConfig?.spreadsheetId || DEFAULT_SPREADSHEET_ID
  );
  const [isEditingId, setIsEditingId] = useState(false);
  const [customIdInput, setCustomIdInput] = useState(currentSpreadsheetId);

  const [syncStatus, setSyncStatus] = useState<{
    success?: boolean;
    message?: string;
    timestamp?: string;
  } | null>(null);

  useEffect(() => {
    initAuth(
      (authUser) => {
        setUser(authUser);
        setHasToken(!!getAccessToken());
      },
      () => {
        setHasToken(!!getAccessToken());
      }
    );
  }, []);

  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${currentSpreadsheetId}/edit`;
  const canAccessSheets = activeStaff?.role === 'ADMIN' || activeStaff?.role === 'ACCOUNTANT';

  const handleSaveCustomId = () => {
    let cleanId = customIdInput.trim();
    const match = cleanId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      cleanId = match[1];
    }
    if (!cleanId) {
      cleanId = DEFAULT_SPREADSHEET_ID;
    }
    setCurrentSpreadsheetId(cleanId);
    setIsEditingId(false);
    if (onUpdateSheetsConfig && sheetsConfig) {
      onUpdateSheetsConfig({
        ...sheetsConfig,
        spreadsheetId: cleanId,
      });
    }
  };

  const handleSyncWithAuth = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      let token = getAccessToken();
      if (!token) {
        try {
          const authResult = await googleSignIn();
          token = authResult.accessToken;
          setUser(authResult.user);
          setHasToken(true);
        } catch (authErr: any) {
          console.warn('Google Sign-In notice:', authErr?.message);
          setSyncStatus({
            success: false,
            message: authErr?.message || 'Google Sign-In failed. Please ensure popup blocker is disabled and try again.',
            timestamp: new Date().toLocaleString(),
          });
          setIsSyncing(false);
          return;
        }
      }

      const result = await syncAllPagesToGoogleSheets(
        sales, 
        catalog, 
        staffList, 
        currentSpreadsheetId, 
        token
      );
      setSyncStatus(result);

      if (result.success) {
        if (onUpdateSheetsConfig && sheetsConfig) {
          onUpdateSheetsConfig({
            ...sheetsConfig,
            spreadsheetId: currentSpreadsheetId,
            lastSyncedAt: new Date().toLocaleString(),
          });
        }
        if (result.mergedSales && onUpdateData) {
          onUpdateData(result.mergedSales, result.mergedCatalog || catalog, result.mergedStaff || staffList);
        }
      }
    } catch (err: any) {
      setSyncStatus({
        success: false,
        message: err.message || 'Authentication or sync failed.',
        timestamp: new Date().toLocaleString(),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullData = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const token = getAccessToken() || undefined;
      const fetched = await fetchDataFromGoogleSheets(currentSpreadsheetId, token);
      if (fetched.success) {
        const updatedSales = mergeSalesArrays(fetched.sales, sales);
        const updatedCatalog = mergeCatalogArrays(fetched.catalog, catalog);
        const updatedStaff = mergeStaffArrays(fetched.staffList, staffList);

        if (onUpdateData) {
          onUpdateData(updatedSales, updatedCatalog, updatedStaff);
        }

        setSyncStatus({
          success: true,
          message: `Google Sheet မှ စာရင်းများကို အောင်မြင်စွာ ရယူနိုင်ခဲ့ပါသည်! (${fetched.sales.length} sales, ${fetched.catalog.length} stock models loaded)`,
          timestamp: new Date().toLocaleString(),
        });
      } else {
        setSyncStatus({
          success: false,
          message: fetched.message || 'Google Sheet မှ စာရင်းများ ဖတ်ယူ၍ မရပါ။ Sheet ID နှင့် Share Permissions စစ်ဆေးပေးပါ။',
          timestamp: new Date().toLocaleString(),
        });
      }
    } catch (err: any) {
      setSyncStatus({
        success: false,
        message: err.message || 'Google Sheet မှ စာရင်းများ ရယူရာတွင် အမှားအယွင်း ရှိနေပါသည်။',
        timestamp: new Date().toLocaleString(),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleManualSignIn = async () => {
    setIsSyncing(true);
    try {
      const authResult = await googleSignIn();
      setUser(authResult.user);
      setHasToken(true);
      setSyncStatus({
        success: true,
        message: `Signed in as ${authResult.user.email || authResult.user.displayName}. Ready to sync.`,
        timestamp: new Date().toLocaleString(),
      });
    } catch (err: any) {
      setSyncStatus({
        success: false,
        message: err.message || 'Google sign-in was cancelled or failed.',
        timestamp: new Date().toLocaleString(),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const totalInstallmentRows = sales.reduce((acc, s) => acc + (s.installments?.length || 0), 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-fade-in">
      <div className="flex min-h-full items-center justify-center py-6">
        <div className={`w-full max-w-xl my-auto p-6 sm:p-8 rounded-3xl border shadow-2xl transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          
          {/* Modal Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-700/30">
            <div className="flex items-center space-x-3">
              {/* Title and icon removed per user request */}
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-6 space-y-5 text-xs">
            
            {/* Target Sheet Card */}
            <div className={`p-4 rounded-2xl border ${
              theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-emerald-50/80 border-emerald-200'
            }`}>
              <div className="flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-xs uppercase tracking-wider">
                      Target Google Spreadsheet
                    </span>
                  </div>

                  {canAccessSheets && (
                    <a
                      href={spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center space-x-1.5 shadow-md transition-all shrink-0 cursor-pointer"
                    >
                      <span>Open Sheet</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {!isEditingId ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      ID: {currentSpreadsheetId}
                    </p>
                    {canAccessSheets && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomIdInput(currentSpreadsheetId);
                          setIsEditingId(true);
                        }}
                        className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Change ID</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={customIdInput}
                      onChange={(e) => setCustomIdInput(e.target.value)}
                      placeholder="Paste Google Sheet URL or ID (ရှိပြီးသား Sheet Link / ID)..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCustomId}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Account Status / Google Sign-In Badge */}
            <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
              theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center border border-slate-200 shadow-xs shrink-0">
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                </div>
                <div>
                  <div className="font-extrabold text-xs text-slate-900 dark:text-white">
                    {user ? user.email || user.displayName : 'Google Workspace Account'}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {hasToken ? 'Google Access Token Active' : 'Sign in to grant Google Sheets write permission'}
                  </div>
                </div>
              </div>

              {!hasToken && (
                <button
                  type="button"
                  onClick={handleManualSignIn}
                  disabled={isSyncing}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-bold text-xs flex items-center space-x-1.5 hover:opacity-90 transition-all cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </div>

            {/* Pages & Tabs Summary Grid */}
            <div>
              <h3 className="font-extrabold text-xs text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-orange-500" />
                <span>Sheets & Staff Tabs Synchronized</span>
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                  theme === 'dark' ? 'bg-slate-800/50 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <ClipboardList className="w-4 h-4 text-orange-500 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px]">Sales Contracts</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{sales.length} Records</div>
                  </div>
                </div>

                <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                  theme === 'dark' ? 'bg-slate-800/50 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <Layers className="w-4 h-4 text-teal-500 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px]">Payment History</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{totalInstallmentRows} Items</div>
                  </div>
                </div>

                <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                  theme === 'dark' ? 'bg-slate-800/50 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <Boxes className="w-4 h-4 text-cyan-500 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px]">Phone Stock</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{catalog.length} Stock</div>
                  </div>
                </div>

                <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                  theme === 'dark' ? 'bg-slate-800/50 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <Users className="w-4 h-4 text-rose-500 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px]">Staff Accounts</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{staffList.length} Members</div>
                  </div>
                </div>

                <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                  theme === 'dark' ? 'bg-slate-800/50 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <PieChart className="w-4 h-4 text-purple-500 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px]">Monthly Analytics</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Monthly Summary</div>
                  </div>
                </div>

                <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                  theme === 'dark' ? 'bg-slate-800/50 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <UserCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-[11px]">Staff - [Name]</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Individual Tabs</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sync Feedback Message */}
            {syncStatus && (
              <div className={`p-3.5 rounded-2xl border font-bold flex items-start space-x-2.5 transition-all ${
                syncStatus.success
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
              }`}>
                {syncStatus.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p>{syncStatus.message}</p>
                  {syncStatus.timestamp && (
                    <p className="text-[10px] opacity-75 mt-0.5 font-normal">Last Synced: {syncStatus.timestamp}</p>
                  )}
                </div>
              </div>
            )}

            {/* Main Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                id="modal-sync-all-gsheet-btn"
                type="button"
                onClick={handleSyncWithAuth}
                disabled={isSyncing}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center space-x-2.5 shadow-xl shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>
                  {isSyncing 
                    ? 'Syncing All Pages & Staff Sheets...' 
                    : hasToken 
                      ? 'Sync All Pages to Google Sheet' 
                      : 'Sign in with Google & Sync Data'
                  }
                </span>
              </button>

              <button
                type="button"
                onClick={handlePullData}
                disabled={isSyncing}
                className={`w-full py-3 px-5 rounded-2xl border font-extrabold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white'
                    : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
                }`}
              >
                <Download className="w-4 h-4 text-orange-500" />
                <span>Import / Fetch Records from Google Sheet</span>
              </button>
            </div>

          </div>

          {/* Footer Close */}
          <div className="mt-6 pt-4 border-t border-slate-700/30 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className={`px-5 py-2 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
                theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              Close
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
