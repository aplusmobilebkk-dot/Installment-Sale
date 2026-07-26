import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  X, 
  User, 
  Phone, 
  FileText, 
  MapPin, 
  Smartphone, 
  ShieldCheck, 
  Gift, 
  Share2, 
  Hash, 
  Camera, 
  Trash2, 
  Upload, 
  UserCheck, 
  MessageCircle,
  HardDrive,
  Layers,
  Calendar,
  Clock
} from 'lucide-react';
import { PhoneModel, SaleRecord, InstallmentDuration, StaffAccount, PaymentInstallment } from '../types';

interface NewSaleModalProps {
  selectedPhone: PhoneModel | null;
  catalog: PhoneModel[];
  theme: 'light' | 'dark';
  activeStaff: StaffAccount | null;
  onClose: () => void;
  onSubmitSale: (newSale: Omit<SaleRecord, 'id' | 'syncStatus'>) => void;
}

export const NewSaleModal: React.FC<NewSaleModalProps> = ({
  selectedPhone,
  catalog,
  theme,
  activeStaff,
  onClose,
  onSubmitSale,
}) => {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);

  const [phone, setPhone] = useState<PhoneModel | null>(selectedPhone || catalog[0] || null);
  const [saleDate, setSaleDate] = useState(todayStr);
  const [saleTime, setSaleTime] = useState(timeStr);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNrc, setCustomerNrc] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [color, setColor] = useState('Space Grey');
  const [serialNo, setSerialNo] = useState('');
  const [imei, setImei] = useState('');
  const [gift, setGift] = useState('Case + Screen Protector + Fast Charger');
  const [socialMedia, setSocialMedia] = useState('');
  const [lineId, setLineId] = useState('');
  const [saleStaff, setSaleStaff] = useState(activeStaff?.name || 'Admin');

  useEffect(() => {
    if (activeStaff?.name) {
      setSaleStaff(activeStaff.name);
    }
  }, [activeStaff]);
  const [durationMonths, setDurationMonths] = useState<InstallmentDuration>(6);
  const [paymentMethod, setPaymentMethod] = useState('PromptPay');
  const [notes, setNotes] = useState('');

  // 2 Customer Document Photos
  const [docPhoto1, setDocPhoto1] = useState<string>('');
  const [docPhoto2, setDocPhoto2] = useState<string>('');

  if (!phone) return null;

  // Calculate rate based on chosen duration
  const monthlyRate = durationMonths === 6 ? phone.monthly6m : phone.monthly3m;
  const totalContract = phone.downPayment + monthlyRate * durationMonths;

  // Generate Installment Schedule Dates
  const generateSchedule = (): PaymentInstallment[] => {
    const installments: PaymentInstallment[] = [];
    const baseDate = saleDate ? new Date(`${saleDate}T${saleTime || '00:00'}`) : new Date();

    for (let i = 1; i <= durationMonths; i++) {
      const dueDate = new Date(baseDate);
      dueDate.setMonth(dueDate.getMonth() + i);

      installments.push({
        installmentNo: i,
        dueDate: dueDate.toISOString().slice(0, 10),
        amount: monthlyRate,
        paidAmount: 0,
        status: 'PENDING',
      });
    }

    return installments;
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, photoIndex: 1 | 2) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        alert('Photo size is too large. Please choose an image smaller than 8MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (photoIndex === 1) setDocPhoto1(result);
        else setDocPhoto2(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      alert('Please enter customer name and phone number.');
      return;
    }

    const docPhotos: string[] = [];
    if (docPhoto1) docPhotos.push(docPhoto1);
    if (docPhoto2) docPhotos.push(docPhoto2);

    let finalSaleIso = new Date().toISOString();
    try {
      if (saleDate) {
        const dateTimeStr = `${saleDate}T${saleTime || '00:00'}`;
        const d = new Date(dateTimeStr);
        if (!isNaN(d.getTime())) {
          finalSaleIso = d.toISOString();
        }
      }
    } catch {
      finalSaleIso = new Date().toISOString();
    }

    const newSaleData: Omit<SaleRecord, 'id' | 'syncStatus'> = {
      saleDate: finalSaleIso,
      customerName,
      customerPhone,
      customerNrc,
      customerAddress,
      phoneModelId: phone.id,
      phoneModelName: phone.model,
      capacity: phone.capacity,
      color,
      serialNo: serialNo || `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      imei: imei || `IMEI-${Math.floor(100000000000000 + Math.random() * 900000000000000)}`,
      gift,
      socialMedia,
      lineId,
      customerDocPhotos: docPhotos,
      durationMonths,
      downPaymentAmount: phone.downPayment,
      monthlyInstallmentAmount: monthlyRate,
      totalContractValue: totalContract,
      installments: generateSchedule(),
      status: 'ACTIVE',
      staffId: activeStaff?.id || 'STF-000',
      staffName: saleStaff || activeStaff?.name || 'Staff',
      notes,
    };

    onSubmitSale(newSaleData);
  };

  const labelClass = `block mb-1 font-bold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`;
  const inputClass = `w-full pl-10 pr-3 py-2.5 rounded-xl border font-bold text-xs outline-none transition-colors ${
    theme === 'dark' 
      ? 'border-slate-700 bg-slate-900/80 text-slate-100 placeholder-slate-500 focus:border-blue-500' 
      : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-blue-600 shadow-sm'
  }`;
  const inputClassNoIcon = `w-full px-3 py-2.5 rounded-xl border font-bold text-xs outline-none transition-colors ${
    theme === 'dark' 
      ? 'border-slate-700 bg-slate-900/80 text-slate-100 placeholder-slate-500 focus:border-blue-500' 
      : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-blue-600 shadow-sm'
  }`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md p-2 sm:p-4">
      <div className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6">
        <div className={`w-full max-w-3xl my-auto p-5 sm:p-8 rounded-3xl border shadow-2xl transition-all ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}>
        
        {/* Modal Header */}
        <div className={`flex items-center justify-between pb-4 border-b ${
          theme === 'dark' ? 'border-slate-800' : 'border-slate-200'
        }`}>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-blue-600/20 text-blue-500">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Create New Sale Contract</h2>
              <p className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                Complete customer details, phone specs, gifts, social media & document photos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors ${
              theme === 'dark' ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6 text-xs">
          
          {/* Phone Model & Storage Selection Section */}
          <div className={`p-4 sm:p-5 rounded-2xl border ${
            theme === 'dark' ? 'bg-slate-800/60 border-slate-700/60' : 'bg-blue-50/70 border-blue-200 shadow-sm'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <label className={`font-extrabold uppercase tracking-wider text-[11px] flex items-center gap-1.5 ${
                theme === 'dark' ? 'text-blue-400' : 'text-blue-800'
              }`}>
                <Smartphone className="w-4 h-4 text-blue-500" />
                Phone Model & Storage Options
              </label>
              <span className={`text-[11px] font-bold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                Storage: <strong className="text-blue-600 dark:text-blue-400 font-mono text-xs">{phone.capacity}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Phone Model *</label>
                <select
                  value={phone.id}
                  onChange={(e) => {
                    const found = catalog.find((p) => p.id === parseInt(e.target.value, 10));
                    if (found) setPhone(found);
                  }}
                  className={inputClassNoIcon}
                >
                  {catalog.map((p, idx) => (
                    <option key={`cat-opt-${p.id}-${idx}`} value={p.id} className={theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                      {p.model} ({p.capacity}) - Down: ฿{p.downPayment.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              {/* Installment Plan Toggle */}
              <div>
                <label className={labelClass}>Installment Duration</label>
                <div className={`flex rounded-xl p-1 border ${
                  theme === 'dark' ? 'bg-slate-950/80 border-slate-700' : 'bg-slate-200/90 border-slate-300'
                }`}>
                  <button
                    type="button"
                    onClick={() => setDurationMonths(6)}
                    className={`flex-1 py-2 text-center rounded-lg font-extrabold text-xs transition-all ${
                      durationMonths === 6
                        ? 'bg-blue-600 text-white shadow-md'
                        : theme === 'dark' ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-800 hover:text-slate-900 hover:bg-slate-300/80'
                    }`}
                  >
                    6 Months
                  </button>
                  <button
                    type="button"
                    onClick={() => setDurationMonths(3)}
                    className={`flex-1 py-2 text-center rounded-lg font-extrabold text-xs transition-all ${
                      durationMonths === 3
                        ? 'bg-indigo-600 text-white shadow-md'
                        : theme === 'dark' ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-800 hover:text-slate-900 hover:bg-slate-300/80'
                    }`}
                  >
                    3 Months
                  </button>
                </div>
              </div>
            </div>

            {/* Calculated Plan Box */}
            <div className={`mt-4 grid grid-cols-3 gap-3 pt-3 border-t text-center ${
              theme === 'dark' ? 'border-slate-700/60' : 'border-blue-200'
            }`}>
              <div>
                <span className={`block text-[11px] font-bold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Downpayment</span>
                <span className="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                  ฿{phone.downPayment.toLocaleString()}
                </span>
              </div>
              <div>
                <span className={`block text-[11px] font-bold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Monthly ({durationMonths} Mo)</span>
                <span className="text-base sm:text-lg font-extrabold text-blue-600 dark:text-blue-400 font-mono">
                  ฿{monthlyRate.toLocaleString()} /mo
                </span>
              </div>
              <div>
                <span className={`block text-[11px] font-bold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Total Contract Value</span>
                <span className="text-base sm:text-lg font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
                  ฿{totalContract.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Contract Date & Time Section */}
          <div className={`p-4 sm:p-5 rounded-2xl border ${
            theme === 'dark' ? 'bg-slate-800/40 border-slate-700/60' : 'bg-slate-50 border-slate-200'
          }`}>
            <h3 className={`font-extrabold text-xs mb-3 flex items-center gap-2 uppercase tracking-wider ${
              theme === 'dark' ? 'text-amber-400' : 'text-amber-800'
            }`}>
              <Calendar className="w-4 h-4 text-amber-500" />
              Contract Date & Time (စာချုပ်နေ့စွဲနှင့် အချိန်)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sale Date */}
              <div>
                <label className={labelClass}>Contract Date (နေ့စွဲ) *</label>
                <div className="relative">
                  <Calendar className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {/* Sale Time */}
              <div>
                <label className={labelClass}>Contract Time (အချိန်) *</label>
                <div className="relative">
                  <Clock className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="time"
                    value={saleTime}
                    onChange={(e) => setSaleTime(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Customer Profile Section */}
          <div>
            <h3 className={`font-extrabold text-xs mb-3 flex items-center gap-2 uppercase tracking-wider ${
              theme === 'dark' ? 'text-blue-400' : 'text-blue-800'
            }`}>
              <User className="w-4 h-4 text-blue-500" />
              Customer Profile & Contact
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Customer Name */}
              <div>
                <label className={labelClass}>Customer Name *</label>
                <div className="relative">
                  <User className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. U Than Naing / Mg Aung"
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {/* Cus Phone */}
              <div>
                <label className={labelClass}>Cus Phone *</label>
                <div className="relative">
                  <Phone className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 081-234-5678 / 09-12345678"
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {/* Social Media (TikTok & Facebook) */}
              <div>
                <label className={labelClass}>Social Media (TikTok & Facebook)</label>
                <div className="relative">
                  <Share2 className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={socialMedia}
                    onChange={(e) => setSocialMedia(e.target.value)}
                    placeholder="FB: Kyaw Kyaw / TikTok: @kyaw_tech"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Line ID */}
              <div>
                <label className={labelClass}>Line ID</label>
                <div className="relative">
                  <MessageCircle className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={lineId}
                    onChange={(e) => setLineId(e.target.value)}
                    placeholder="e.g. @somchai_line / line_user123"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Thai ID Card / Passport No */}
              <div>
                <label className={labelClass}>Thai ID / Passport / NRC No.</label>
                <div className="relative">
                  <FileText className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={customerNrc}
                    onChange={(e) => setCustomerNrc(e.target.value)}
                    placeholder="e.g. 1-1002-34567-89-0"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label className={labelClass}>Address</label>
                <div className="relative">
                  <MapPin className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="e.g. Bangkok / Chiang Mai Address"
                    className={inputClass}
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Hardware & Contract Specifics */}
          <div>
            <h3 className={`font-extrabold text-xs mb-3 flex items-center gap-2 uppercase tracking-wider ${
              theme === 'dark' ? 'text-indigo-400' : 'text-indigo-800'
            }`}>
              <Layers className="w-4 h-4 text-indigo-500" />
              Device Identifiers, Gifts & Sale Staff
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              {/* Color */}
              <div>
                <label className={labelClass}>Color</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="e.g. Natural Titanium / Black"
                  className={inputClassNoIcon}
                />
              </div>

              {/* Serial No */}
              <div>
                <label className={labelClass}>Serial No</label>
                <div className="relative">
                  <Hash className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={serialNo}
                    onChange={(e) => setSerialNo(e.target.value)}
                    placeholder="e.g. F17X9082KL"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              {/* IMEI */}
              <div>
                <label className={labelClass}>IMEI</label>
                <div className="relative">
                  <Smartphone className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={imei}
                    onChange={(e) => setImei(e.target.value)}
                    placeholder="352348123456789"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              {/* Gift */}
              <div>
                <label className={labelClass}>Gift / Included Promotion Items</label>
                <div className="relative">
                  <Gift className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={gift}
                    onChange={(e) => setGift(e.target.value)}
                    placeholder="e.g. Case + Tempered Glass + 20W Charger"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Sale Staff */}
              <div>
                <label className={labelClass}>Sale Staff</label>
                <div className="relative">
                  <UserCheck className={`w-4 h-4 absolute left-3 top-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
                  <input
                    type="text"
                    value={saleStaff}
                    onChange={(e) => setSaleStaff(e.target.value)}
                    placeholder="Staff Representative Name"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className={labelClass}>Downpayment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={inputClassNoIcon}
                >
                  <option value="PromptPay" className={theme === 'dark' ? 'bg-slate-900' : 'bg-white'}>PromptPay QR</option>
                  <option value="TrueMoney" className={theme === 'dark' ? 'bg-slate-900' : 'bg-white'}>TrueMoney Wallet</option>
                  <option value="Bank Transfer" className={theme === 'dark' ? 'bg-slate-900' : 'bg-white'}>Bank Transfer (Kasikorn/SCB/BBL)</option>
                  <option value="Cash" className={theme === 'dark' ? 'bg-slate-900' : 'bg-white'}>Cash</option>
                  <option value="Credit Card" className={theme === 'dark' ? 'bg-slate-900' : 'bg-white'}>Credit / Debit Card</option>
                </select>
              </div>

            </div>
          </div>

          {/* Customer Document Photos (2 Photos Upload) */}
          <div className={`p-4 rounded-2xl border ${
            theme === 'dark' ? 'bg-slate-800/40 border-slate-700/60' : 'bg-slate-50 border-slate-200'
          }`}>
            <h3 className={`font-extrabold text-xs mb-1 flex items-center gap-2 uppercase tracking-wider ${
              theme === 'dark' ? 'text-emerald-400' : 'text-emerald-800'
            }`}>
              <Camera className="w-4 h-4 text-emerald-500" />
              Customer Documents (Max 2 Photos)
            </h3>
            <p className={`text-[11px] font-medium mb-3 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
              Upload 2 customer verification photos (e.g., Photo 1: ID Card/Passport, Photo 2: Proof of Residence or Selfie)
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Photo 1 Dropzone */}
              <div className="flex flex-col items-center">
                <span className={`text-[11px] font-bold mb-1.5 ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Document Photo 1 (ID / Passport)</span>
                {docPhoto1 ? (
                  <div className="relative w-full h-36 rounded-xl overflow-hidden border border-emerald-500/40 group">
                    <img src={docPhoto1} alt="Doc 1" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setDocPhoto1('')}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600/90 text-white hover:bg-red-700 transition-colors shadow-md"
                      title="Remove Photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className={`w-full h-36 rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center p-3 cursor-pointer group ${
                    theme === 'dark'
                      ? 'border-slate-600/80 hover:border-emerald-500/60 bg-slate-900/40'
                      : 'border-slate-300 hover:border-emerald-600 bg-white'
                  }`}>
                    <Upload className="w-6 h-6 text-slate-500 group-hover:text-emerald-600 mb-2 transition-colors" />
                    <span className={`text-[11px] font-bold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Click or Drag Photo 1</span>
                    <span className={`text-[10px] font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>JPG, PNG, WEBP</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload(e, 1)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Photo 2 Dropzone */}
              <div className="flex flex-col items-center">
                <span className={`text-[11px] font-bold mb-1.5 ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Document Photo 2 (Address / Customer)</span>
                {docPhoto2 ? (
                  <div className="relative w-full h-36 rounded-xl overflow-hidden border border-emerald-500/40 group">
                    <img src={docPhoto2} alt="Doc 2" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setDocPhoto2('')}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600/90 text-white hover:bg-red-700 transition-colors shadow-md"
                      title="Remove Photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className={`w-full h-36 rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center p-3 cursor-pointer group ${
                    theme === 'dark'
                      ? 'border-slate-600/80 hover:border-emerald-500/60 bg-slate-900/40'
                      : 'border-slate-300 hover:border-emerald-600 bg-white'
                  }`}>
                    <Upload className="w-6 h-6 text-slate-500 group-hover:text-emerald-600 mb-2 transition-colors" />
                    <span className={`text-[11px] font-bold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Click or Drag Photo 2</span>
                    <span className={`text-[10px] font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>JPG, PNG, WEBP</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload(e, 2)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

            </div>
          </div>

          {/* Submit Action Bar */}
          <div className={`pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            theme === 'dark' ? 'border-slate-800' : 'border-slate-200'
          }`}>
            <div className={`flex items-center space-x-2 font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>
                Sales Agent Signature: <strong className={theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}>{saleStaff}</strong>
              </span>
            </div>

            <div className="flex items-center space-x-3 justify-end">
              <button
                type="button"
                onClick={onClose}
                className={`px-5 py-2.5 rounded-xl font-bold transition-colors ${
                  theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                }`}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold shadow-lg shadow-orange-500/25 transition-all flex items-center space-x-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Confirm Contract & Generate Sale</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  </div>
);
};
