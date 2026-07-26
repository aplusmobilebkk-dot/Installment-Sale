import React, { useState, useRef } from 'react';
import { X, Image as ImageIcon, Upload, RefreshCw, Check, Smartphone, Sparkles, AlertCircle } from 'lucide-react';
import { ShopInfo } from '../types';

interface AppLogoSettingsModalProps {
  shopInfo: ShopInfo;
  theme: 'light' | 'dark';
  onClose: () => void;
  onSaveShopInfo: (updatedShopInfo: ShopInfo) => void;
}

export const AppLogoSettingsModal: React.FC<AppLogoSettingsModalProps> = ({
  shopInfo,
  theme,
  onClose,
  onSaveShopInfo,
}) => {
  const [logoUrl, setLogoUrl] = useState<string>(shopInfo.logoUrl || '');
  const [shopName, setShopName] = useState<string>(shopInfo.name || 'Aplus Mobile');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle local image file selection & conversion to Base64 data URL
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WEBP, SVG).');
      return;
    }

    // Limit size to ~3MB to ensure fast local storage performance
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg('Image file size must be less than 3MB.');
      return;
    }

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
        setSuccessMsg('Image selected successfully.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveShopInfo({
      ...shopInfo,
      name: shopName.trim() || 'Aplus Mobile',
      logoText: shopName.trim() || 'Aplus Mobile',
      logoUrl: logoUrl.trim(),
    });
    setSuccessMsg('App logo and shop title saved successfully.');
    setTimeout(() => {
      onClose();
    }, 600);
  };

  const handleReset = () => {
    setLogoUrl('');
    setSuccessMsg('Reset to default logo.');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center">
      <div className={`w-full max-w-lg my-auto rounded-[2rem] p-6 sm:p-8 border shadow-2xl transition-all ${
        theme === 'dark'
          ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-slate-950/90'
          : 'bg-white border-orange-200/90 text-slate-900 shadow-xl'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-700/30 mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-orange-500/20 text-orange-500">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
                App Logo Settings
                <Sparkles className="w-4 h-4 text-amber-500" />
              </h2>
              <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                Customize app logo and shop title
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              theme === 'dark' ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Messages */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Logo Live Preview */}
          <div className="text-center">
            <label className={`block text-xs font-extrabold uppercase tracking-wider mb-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              Logo Preview
            </label>
            <div className="flex items-center justify-center gap-4">
              {/* Light background preview */}
              <div className="p-3 rounded-2xl bg-slate-100 border border-slate-300 flex flex-col items-center justify-center w-28 h-28 shadow-sm">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo preview" className="w-16 h-16 object-contain rounded-lg" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm">
                    <Smartphone className="w-6 h-6" />
                  </div>
                )}
                <span className="text-[10px] font-bold text-slate-500 mt-1">Light Mode</span>
              </div>

              {/* Dark background preview */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center w-28 h-28 shadow-sm">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo preview" className="w-16 h-16 object-contain rounded-lg" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm">
                    <Smartphone className="w-6 h-6" />
                  </div>
                )}
                <span className="text-[10px] font-bold text-slate-400 mt-1">Dark Mode</span>
              </div>
            </div>
          </div>

          {/* Option 1: Upload Image File */}
          <div className={`p-4 rounded-2xl border ${
            theme === 'dark' ? 'bg-slate-800/50 border-slate-700/60' : 'bg-slate-50 border-slate-200'
          }`}>
            <label className={`block text-xs font-extrabold mb-1.5 ${
              theme === 'dark' ? 'text-slate-200' : 'text-slate-800'
            }`}>
              1. Upload Image File
            </label>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-4 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 text-orange-600 dark:text-orange-400 font-extrabold text-xs border border-orange-500/30 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Choose Logo File</span>
            </button>
          </div>

          {/* Option 2: Image Web URL */}
          <div>
            <label className={`block text-xs font-extrabold mb-1.5 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              2. Image Web Link (URL)
            </label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => {
                setErrorMsg('');
                setLogoUrl(e.target.value);
              }}
              placeholder="https://example.com/my-shop-logo.png"
              className={`w-full px-4 py-3 rounded-xl border text-xs font-mono transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border-slate-700 text-white focus:border-orange-500'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
              }`}
            />
          </div>

          {/* Shop Name */}
          <div>
            <label className={`block text-xs font-extrabold mb-1.5 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              Shop Name
            </label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Aplus Mobile Shop"
              className={`w-full px-4 py-3 rounded-xl border text-xs font-bold transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border-slate-700 text-white focus:border-orange-500'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
              }`}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            {logoUrl && (
              <button
                type="button"
                onClick={handleReset}
                className={`py-3 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  theme === 'dark'
                    ? 'border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
                title="Reset to default logo icon"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
            )}

            <button
              type="submit"
              className="flex-1 py-3.5 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-xs sm:text-sm tracking-wide shadow-md shadow-orange-500/25 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Save Logo</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
