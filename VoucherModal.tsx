import React, { useRef, useState, useEffect } from 'react';
import { 
  X, 
  Download, 
  Smartphone, 
  ShieldCheck, 
  CheckCircle2, 
  Edit3, 
  Save, 
  Calendar, 
  Upload, 
  Trash2,
  Image as ImageIcon 
} from 'lucide-react';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import { SaleRecord, ShopInfo } from '../types';

interface VoucherModalProps {
  sale: SaleRecord;
  shopInfo: ShopInfo;
  theme: 'light' | 'dark';
  onClose: () => void;
  onUpdateSale?: (updatedSale: SaleRecord) => void;
}

export const VoucherModal: React.FC<VoucherModalProps> = ({
  sale,
  shopInfo,
  theme,
  onClose,
  onUpdateSale,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const [currentSale, setCurrentSale] = useState<SaleRecord>(sale);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Edit Form States
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNrc, setEditNrc] = useState('');
  const [editSocialMedia, setEditSocialMedia] = useState('');
  const [editLineId, setEditLineId] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPhoneModelName, setEditPhoneModelName] = useState('');
  const [editCapacity, setEditCapacity] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editSerialNo, setEditSerialNo] = useState('');
  const [editImei, setEditImei] = useState('');
  const [editGift, setEditGift] = useState('');
  const [editStaffName, setEditStaffName] = useState('');
  const [editSaleDate, setEditSaleDate] = useState('');
  const [editDownPayment, setEditDownPayment] = useState<number>(0);
  const [editMonthlyInstallment, setEditMonthlyInstallment] = useState<number>(0);
  const [editTotalAmount, setEditTotalAmount] = useState<number>(0);
  const [editDocPhoto1Url, setEditDocPhoto1Url] = useState('');
  const [editDocPhoto2Url, setEditDocPhoto2Url] = useState('');
  const [editDueDates, setEditDueDates] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    setCurrentSale(sale);
  }, [sale]);

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isEditing) {
          setIsEditing(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isEditing]);

  const handleOpenEdit = () => {
    setEditName(currentSale.customerName || '');
    setEditPhone(currentSale.customerPhone || '');
    setEditNrc(currentSale.customerNrc || '');
    setEditSocialMedia(currentSale.socialMedia || '');
    setEditLineId(currentSale.lineId || '');
    setEditAddress(currentSale.customerAddress || '');
    setEditPhoneModelName(currentSale.phoneModelName || '');
    setEditCapacity(currentSale.capacity || '');
    setEditColor(currentSale.color || '');
    setEditSerialNo(currentSale.serialNo || '');
    setEditImei(currentSale.imei || '');
    setEditGift(currentSale.gift || '');
    setEditStaffName(currentSale.staffName || '');
    
    const rawDate = currentSale.saleDate ? currentSale.saleDate.split('T')[0] : '';
    setEditSaleDate(rawDate);
    
    setEditDownPayment(currentSale.downPaymentAmount || 0);
    setEditMonthlyInstallment(currentSale.monthlyInstallmentAmount || 0);
    setEditTotalAmount(currentSale.totalContractValue || 0);

    const photos = currentSale.customerDocPhotos || [];
    setEditDocPhoto1Url(photos[0] || '');
    setEditDocPhoto2Url(photos[1] || '');

    const dueDatesMap: { [key: number]: string } = {};
    if (currentSale.installments) {
      currentSale.installments.forEach((inst) => {
        dueDatesMap[inst.installmentNo] = inst.dueDate || '';
      });
    }
    setEditDueDates(dueDatesMap);
    setIsEditing(true);
  };

  const handleRecalculateDueDates = (baseDateStr: string) => {
    if (!baseDateStr) return;
    const newMap: { [key: number]: string } = {};
    const baseDate = new Date(baseDateStr);
    (currentSale.installments || []).forEach((inst) => {
      const d = new Date(baseDate);
      d.setMonth(d.getMonth() + inst.installmentNo);
      newMap[inst.installmentNo] = d.toISOString().split('T')[0];
    });
    setEditDueDates(newMap);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, photoIndex: 1 | 2) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (photoIndex === 1) setEditDocPhoto1Url(reader.result);
        else setEditDocPhoto2Url(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedInstallments = (currentSale.installments || []).map((inst) => {
      const newDueDate = editDueDates[inst.installmentNo];
      return newDueDate ? { ...inst, dueDate: newDueDate } : inst;
    });

    const photos: string[] = [];
    if (editDocPhoto1Url.trim()) photos.push(editDocPhoto1Url.trim());
    if (editDocPhoto2Url.trim()) photos.push(editDocPhoto2Url.trim());

    const updatedSale: SaleRecord = {
      ...currentSale,
      customerName: editName.trim() || currentSale.customerName,
      customerPhone: editPhone.trim() || currentSale.customerPhone,
      customerNrc: editNrc.trim(),
      socialMedia: editSocialMedia.trim(),
      lineId: editLineId.trim(),
      customerAddress: editAddress.trim(),
      phoneModelName: editPhoneModelName.trim() || currentSale.phoneModelName,
      capacity: editCapacity.trim() || currentSale.capacity,
      color: editColor.trim() || currentSale.color,
      serialNo: editSerialNo.trim(),
      imei: editImei.trim(),
      gift: editGift.trim(),
      staffName: editStaffName.trim() || currentSale.staffName,
      saleDate: editSaleDate ? `${editSaleDate}T00:00:00` : currentSale.saleDate,
      downPaymentAmount: Number(editDownPayment) || 0,
      monthlyInstallmentAmount: Number(editMonthlyInstallment) || 0,
      totalContractValue: Number(editTotalAmount) || currentSale.totalContractValue,
      customerDocPhotos: photos,
      installments: updatedInstallments,
    };

    setCurrentSale(updatedSale);
    if (onUpdateSale) {
      onUpdateSale(updatedSale);
    }
    setIsEditing(false);
  };

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr) return new Date().toLocaleDateString('en-GB');
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-GB');
    }
    const parts = dateStr.trim().split(/[\/\-\.T\s]/);
    if (parts.length >= 3) {
      let day = parseInt(parts[0], 10);
      let month = parseInt(parts[1], 10) - 1;
      let year = parseInt(parts[2], 10);
      if (parts[0].length === 4) {
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        day = parseInt(parts[2], 10);
      }
      if (year < 100) year += 2000;
      const custom = new Date(year, month, day);
      if (!isNaN(custom.getTime())) {
        return custom.toLocaleDateString('en-GB');
      }
    }
    return dateStr;
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current) return;
    setIsDownloadingPdf(true);

    try {
      const dataUrl = await toPng(printRef.current, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        skipFonts: true,
        cacheBust: false,
        imagePlaceholder: 'data:image/png;base64,iVBORw0KGgoAAAANSKEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        filter: (node) => {
          return !node.classList || !node.classList.contains('no-print');
        }
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8; // 8mm margin
      const contentWidth = pdfWidth - margin * 2;
      const contentHeight = (imgProps.height * contentWidth) / imgProps.width;

      const pageUsableHeight = pdfPageHeight - margin * 2;

      let heightLeft = contentHeight;
      let position = margin;

      // Render page 1
      pdf.addImage(dataUrl, 'PNG', margin, position, contentWidth, contentHeight);
      heightLeft -= pageUsableHeight;

      // Render additional pages if content height exceeds single page
      while (heightLeft > 3) {
        position -= pageUsableHeight;
        pdf.addPage();
        pdf.addImage(dataUrl, 'PNG', margin, position, contentWidth, contentHeight);
        heightLeft -= pageUsableHeight;
      }

      pdf.save(`Voucher_${currentSale.id}.pdf`);
    } catch (e) {
      console.error('Error generating PDF download:', e);
      try {
        window.print();
      } catch {}
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget || (backdropRef.current && e.target === backdropRef.current)) {
      if (isEditing) {
        setIsEditing(false);
      } else {
        onClose();
      }
    }
  };

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md p-2 sm:p-4 cursor-pointer"
    >
      <div 
        onClick={handleBackdropClick}
        className="flex min-h-full items-start sm:items-center justify-center py-4 sm:py-6 cursor-pointer"
      >
        <div 
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-2xl my-auto rounded-3xl border shadow-2xl overflow-hidden transition-all cursor-default ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
        
        {/* Top Control Bar (Hidden when printing) */}
        <div className="flex items-center justify-between p-4 bg-slate-800/80 border-b border-slate-700/60 print:hidden no-print">
          <div className="font-bold text-sm text-slate-200">
            Installment Contract Voucher ({currentSale.id})
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleOpenEdit}
              type="button"
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center space-x-1.5 shadow-md shadow-amber-500/20 cursor-pointer transition-all"
              title="Edit Contract & Customer Info"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit</span>
            </button>
            <button
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              type="button"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-500/20 cursor-pointer transition-all"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xs flex items-center space-x-1 cursor-pointer transition-all"
              title="Close Voucher"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div id="printable-voucher" ref={printRef} className="print-area p-6 sm:p-8 space-y-4 text-slate-900 bg-white print:p-0 print:text-black">
          
          {/* Voucher Header */}
          <div className="flex justify-between items-start border-b pb-4 border-slate-300">
            <div className="flex items-start space-x-3">
              {shopInfo.logoUrl && (
                <img src={shopInfo.logoUrl} alt="Logo" className="w-12 h-12 object-contain rounded-lg border border-slate-200 p-0.5 shrink-0" />
              )}
              <div>
                <h1 className="text-xl font-extrabold text-blue-900 uppercase tracking-tight">
                  {shopInfo.name}
                </h1>
                <p className="text-xs text-slate-600 mt-1 font-medium whitespace-pre-line">{shopInfo.address}</p>
                <p className="text-xs text-slate-600 font-medium mt-0.5">Contact : {shopInfo.phone || '0959762601'}</p>
                <p className="text-xs text-slate-600 font-medium">LINE : {shopInfo.lineId || '@aplusphone'}</p>
              </div>
            </div>

            <div className="text-right flex flex-col items-end shrink-0">
              <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-lg bg-blue-100 text-blue-950 font-extrabold font-mono text-sm border border-blue-300 shadow-xs whitespace-nowrap leading-none tracking-wider min-w-[110px]">
                {currentSale.id}
              </div>
              <p className="text-xs text-slate-500 mt-1.5 font-mono whitespace-nowrap">
                Date: {formatDateSafe(currentSale.saleDate)}
              </p>
              <p className="text-xs text-emerald-700 font-bold mt-0.5 whitespace-nowrap">
                Contract Type: {currentSale.durationMonths} Months Installment
              </p>
            </div>
          </div>

          {/* Customer & Phone Details Grid */}
          <div className="grid grid-cols-2 gap-6 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-blue-900 border-b pb-1 border-slate-200 uppercase tracking-wider text-[11px]">
                Customer Details
              </h3>
              <div><strong className="text-slate-600">Customer Name:</strong> {currentSale.customerName}</div>
              <div><strong className="text-slate-600">Cus Phone:</strong> {currentSale.customerPhone}</div>
              {currentSale.socialMedia && <div><strong className="text-slate-600">Social Media (TikTok/FB):</strong> {currentSale.socialMedia}</div>}
              {currentSale.lineId && <div><strong className="text-slate-600">Line ID:</strong> {currentSale.lineId}</div>}
              {currentSale.customerNrc && <div><strong className="text-slate-600">Thai ID/Passport/NRC:</strong> {currentSale.customerNrc}</div>}
              {currentSale.customerAddress && <div><strong className="text-slate-600">Address:</strong> {currentSale.customerAddress}</div>}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-blue-900 border-b pb-1 border-slate-200 uppercase tracking-wider text-[11px]">
                Device & Contract Info
              </h3>
              <div><strong className="text-slate-600">Phone Model:</strong> {currentSale.phoneModelName}</div>
              <div><strong className="text-slate-600">Storage / Color:</strong> {currentSale.capacity} • {currentSale.color}</div>
              {currentSale.serialNo && <div><strong className="text-slate-600">Serial No:</strong> <span className="font-mono">{currentSale.serialNo}</span></div>}
              {currentSale.imei && <div><strong className="text-slate-600">IMEI:</strong> <span className="font-mono">{currentSale.imei}</span></div>}
              {currentSale.gift && <div><strong className="text-slate-600">Gift Items:</strong> {currentSale.gift}</div>}
              <div><strong className="text-slate-600">Sale Staff:</strong> {currentSale.staffName}</div>
            </div>
          </div>

          {/* Attached Customer Document Photos (if available) */}
          {currentSale.customerDocPhotos && currentSale.customerDocPhotos.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-blue-900 border-b pb-1 border-slate-200 uppercase tracking-wider text-[11px]">
                Customer Document Verification Photos
              </h3>
              <div className="grid grid-cols-2 gap-4 pt-1">
                {currentSale.customerDocPhotos.map((photo, idx) => (
                  <div key={idx} className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold block">Document Photo {idx + 1}</span>
                    <img src={photo} alt={`Document ${idx + 1}`} className="w-full h-32 object-cover rounded-lg border border-slate-300 shadow-sm" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Installment Pricing Summary Box */}
          <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 grid grid-cols-3 gap-4 text-center text-xs">
            <div>
              <span className="text-slate-500 text-[11px] block">Down Payment</span>
              <span className="font-mono font-extrabold text-emerald-700 text-base">
                ฿{currentSale.downPaymentAmount.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block">Monthly ({currentSale.durationMonths} Months)</span>
              <span className="font-mono font-extrabold text-blue-900 text-base">
                ฿{currentSale.monthlyInstallmentAmount.toLocaleString()} /mo
              </span>
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block">Total Contract Value</span>
              <span className="font-mono font-extrabold text-indigo-900 text-base">
                ฿{currentSale.totalContractValue.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Payment Schedule Table */}
          <div>
            <h3 className="font-bold text-xs text-blue-900 mb-2 uppercase tracking-wider">
              Monthly Payment Schedule
            </h3>
            <table className="w-full text-left border-collapse text-xs border border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-2 px-3 border-r">Term</th>
                  <th className="py-2 px-3 border-r">Due Date</th>
                  <th className="py-2 px-3 border-r text-right">Amount (฿)</th>
                  <th className="py-2 px-3 border-r text-center">Status</th>
                  <th className="py-2 px-3">Date Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {currentSale.installments.map((inst) => (
                  <tr key={inst.installmentNo}>
                    <td className="py-2 px-3 font-bold border-r">
                      Term {inst.installmentNo} of {currentSale.durationMonths}
                    </td>
                    <td className="py-2 px-3 font-mono border-r">{inst.dueDate}</td>
                    <td className="py-2 px-3 font-mono font-bold text-right border-r">฿{inst.amount.toLocaleString()}</td>
                    <td className="py-2 px-3 text-center border-r font-bold">
                      {inst.status === 'PAID' ? (
                        <span className="text-emerald-600">Paid</span>
                      ) : (
                        <span className="text-amber-600">Pending</span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-500">
                      {inst.paidDate ? new Date(inst.paidDate).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Agreement Terms & Signature Block */}
          <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-700 leading-relaxed space-y-1.5">
            <p className="font-extrabold text-red-600 text-xs mb-1">
              စည်းကမ်းနှင့် သဘောတူညီချက်များ (Terms & Conditions):
            </p>
            <ul className="space-y-1 text-[10.5px] font-medium text-slate-700">
              <li className="flex items-start gap-1.5">
                <span className="shrink-0 font-bold">•</span>
                <span>Aplus Mobile ဖုန်းဆိုင်သည် ထိုင်းနိုင်ငံတွင် တရားဝင် ရောင်းချခွင့် လိုင်စင်ရရှိထားသော Company ဖြစ်ပါသည်။</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="shrink-0 font-bold">•</span>
                <span>Aplus Mobile ဖုန်းဆိုင်မှ အရစ်ကျရောင်းချသော ဖုန်းများအားလုံးသည် ထိုင်းနိုင်ငံရှိ တရားဝင် အရစ်ကျ Company ဖြင့်သာ ချိတ်ဆက်ထားသောကြောင့် ပြဿနာတစ်စုံတစ်ရာ ပေါ်ပေါက်ခဲ့လျှင် ထို Company ဘက်မှသာ ဆုံးဖြတ်မည်ဖြစ်ပါကြောင်း ကြိုတင်အသိပေးအပ်ပါသည်။</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="shrink-0 font-bold">•</span>
                <span>လစဉ်ငွေပေးချေရန် သတ်မှတ်ရက်ထက် နောက်ကျပါက ဖုန်းများကို Lock ချလိုက်မည်ဖြစ်ပါသည်။</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="shrink-0 font-bold">•</span>
                <span>Lock ချထားသောအချိန်သည် သတ်မှတ်ရက် ကျော်လွန်ပါက အရစ်ကျ ကုမ္ပဏီသည် ထိုင်းနိုင်ငံ၏ တရားဥပဒေအတိုင်း ဆက်လက်လုပ်ဆောင်သွားမည်ဖြစ်ပါကြောင်း ကြိုတင်အသိပေးအပ်ပါသည်။    ။</span>
              </li>
            </ul>

            <div className="pt-10 flex justify-end text-center text-xs">
              <div className="w-56">
                <div className="border-t border-slate-400 pt-1 font-bold text-slate-800">
                  Customer Signature
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Edit Modal Overlay */}
      {isEditing && (
        <div 
          onClick={(e) => {
            e.stopPropagation();
            setIsEditing(false);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in cursor-pointer pointer-events-auto"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-3xl border shadow-2xl p-5 sm:p-6 transition-all max-h-[90vh] overflow-y-auto cursor-default ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-black text-base flex items-center gap-2 text-amber-500">
                <Edit3 className="w-5 h-5" />
                Edit Contract & Customer Details ({currentSale.id})
              </h3>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsEditing(false);
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Close Edit Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSubmit} className="mt-4 space-y-4 text-xs">
              
              {/* Customer Details Section */}
              <div className="space-y-3">
                <span className="font-extrabold uppercase text-[10px] tracking-wider text-blue-500">
                  Customer Information
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-bold">Customer Name *</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Phone Number *</label>
                    <input
                      type="text"
                      required
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-bold">Thai ID / Passport / NRC</label>
                    <input
                      type="text"
                      value={editNrc}
                      onChange={(e) => setEditNrc(e.target.value)}
                      placeholder="e.g. 12/MAYANA(N)123456"
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Social Media (TikTok / FB / Line)</label>
                    <input
                      type="text"
                      value={editSocialMedia}
                      onChange={(e) => setEditSocialMedia(e.target.value)}
                      placeholder="e.g. TikTok / Line ID"
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-1 font-bold">Customer Address</label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="Full address details"
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* Device Details Section */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-extrabold uppercase text-[10px] tracking-wider text-blue-500">
                  Device & Staff Details
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-bold">Phone Model Name</label>
                    <input
                      type="text"
                      value={editPhoneModelName}
                      onChange={(e) => setEditPhoneModelName(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Storage Capacity</label>
                    <input
                      type="text"
                      value={editCapacity}
                      onChange={(e) => setEditCapacity(e.target.value)}
                      placeholder="e.g. 128 GB"
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1 font-bold">Color</label>
                    <input
                      type="text"
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Serial No. (S/N)</label>
                    <input
                      type="text"
                      value={editSerialNo}
                      onChange={(e) => setEditSerialNo(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">IMEI No.</label>
                    <input
                      type="text"
                      value={editImei}
                      onChange={(e) => setEditImei(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-bold">Gift Items</label>
                    <input
                      type="text"
                      value={editGift}
                      onChange={(e) => setEditGift(e.target.value)}
                      placeholder="e.g. Case + Screen Protector"
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Sale Staff</label>
                    <input
                      type="text"
                      value={editStaffName}
                      onChange={(e) => setEditStaffName(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Financial & Contract Dates Section */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-extrabold uppercase text-[10px] tracking-wider text-blue-500">
                  Financial & Due Dates
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1 font-bold">Down Payment (฿)</label>
                    <input
                      type="number"
                      value={editDownPayment}
                      onChange={(e) => setEditDownPayment(Number(e.target.value))}
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Monthly Payment (฿)</label>
                    <input
                      type="number"
                      value={editMonthlyInstallment}
                      onChange={(e) => setEditMonthlyInstallment(Number(e.target.value))}
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Total Contract Value (฿)</label>
                    <input
                      type="number"
                      value={editTotalAmount}
                      onChange={(e) => setEditTotalAmount(Number(e.target.value))}
                      className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 ${
                        theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Sale Date *</label>
                    {editSaleDate && (
                      <button
                        type="button"
                        onClick={() => handleRecalculateDueDates(editSaleDate)}
                        className="text-[10px] text-amber-500 hover:underline font-bold cursor-pointer"
                      >
                        Auto +1 Mo. Due Dates
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    required
                    value={editSaleDate}
                    onChange={(e) => setEditSaleDate(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none focus:border-amber-500 [&::-webkit-calendar-picker-indicator]:cursor-pointer ${
                      theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                    style={{ colorScheme: theme === 'dark' ? 'dark' : 'normal' }}
                  />
                </div>

                {currentSale.installments && currentSale.installments.length > 0 && (
                  <div>
                    <label className="block mb-1.5 font-bold">
                      Payment Schedule Due Dates
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1">
                      {currentSale.installments.map((inst) => (
                        <div key={`edit-inst-${inst.installmentNo}`} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                          theme === 'dark' ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                        }`}>
                          <span className="font-bold text-slate-400 text-[11px] shrink-0">
                            Term {inst.installmentNo} Due:
                          </span>
                          <input
                            type="date"
                            value={editDueDates[inst.installmentNo] || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditDueDates((prev) => ({ ...prev, [inst.installmentNo]: val }));
                            }}
                            className={`p-1.5 rounded-lg border font-mono font-bold text-xs outline-none focus:border-amber-500 [&::-webkit-calendar-picker-indicator]:cursor-pointer ${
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

              {/* Document Photos Upload Section */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-extrabold uppercase text-[10px] tracking-wider text-blue-500">
                  Verification Document Photos
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Photo 1 */}
                  <div className={`p-3 rounded-2xl border space-y-2 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    <span className="font-bold block text-[11px]">Document Photo 1</span>
                    {editDocPhoto1Url ? (
                      <div className="relative group rounded-xl overflow-hidden border border-slate-600 h-28">
                        <img src={editDocPhoto1Url} alt="Doc 1" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditDocPhoto1Url('')}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 cursor-pointer shadow"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-28 rounded-xl border-2 border-dashed border-slate-600 hover:border-amber-500 cursor-pointer transition-colors">
                        <Upload className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[11px] font-bold text-slate-400">Upload Photo 1</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, 1)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Photo 2 */}
                  <div className={`p-3 rounded-2xl border space-y-2 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    <span className="font-bold block text-[11px]">Document Photo 2</span>
                    {editDocPhoto2Url ? (
                      <div className="relative group rounded-xl overflow-hidden border border-slate-600 h-28">
                        <img src={editDocPhoto2Url} alt="Doc 2" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditDocPhoto2Url('')}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 cursor-pointer shadow"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-28 rounded-xl border-2 border-dashed border-slate-600 hover:border-amber-500 cursor-pointer transition-colors">
                        <Upload className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[11px] font-bold text-slate-400">Upload Photo 2</span>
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

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsEditing(false);
                  }}
                  className={`px-4 py-2.5 rounded-xl font-bold cursor-pointer transition-colors ${
                    theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center space-x-1.5 cursor-pointer shadow-md shadow-amber-500/20 transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      </div>
    </div>
  );
};
