export type InstallmentDuration = 3 | 6;

export interface PhoneModel {
  id: number;
  model: string; // e.g. "iPhone 11", "iPhone 14 Pro Max"
  capacity: string; // "128 GB" | "256 GB"
  downPayment: number; // Down Payment
  monthly3m: number; // 3 months monthly installment
  monthly6m: number; // 6 months monthly installment
  stockCount: number; // Available inventory stock
  colorOptions?: string[];
}

export interface PaymentInstallment {
  installmentNo: number; // 1, 2, 3, etc.
  dueDate: string; // YYYY-MM-DD
  amount: number;
  paidAmount: number;
  paidDate?: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  recordedByStaffId?: string;
  recordedByStaffName?: string;
  paymentMethod?: string;
  transactionRef?: string;
}

export interface SaleRecord {
  id: string; // VOUCHER-0001
  saleDate: string; // ISO string or YYYY-MM-DD
  customerName: string;
  customerPhone: string;
  customerNrc?: string;
  customerAddress?: string;
  phoneModelId: number;
  phoneModelName: string;
  capacity: string;
  color?: string;
  imei?: string;
  serialNo?: string;
  gift?: string;
  socialMedia?: string;
  lineId?: string;
  customerDocPhotos?: string[];
  
  // Installment specifics
  durationMonths: InstallmentDuration; // 3 or 6
  downPaymentAmount: number;
  monthlyInstallmentAmount: number;
  totalContractValue: number; // Down payment + (monthly * months)
  
  // Payment tracking
  installments: PaymentInstallment[];
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  
  // Staff metadata
  staffId: string;
  staffName: string;
  
  // Google Sheets sync state
  syncStatus: 'SYNCED' | 'PENDING_OFFLINE' | 'FAILED';
  syncedAt?: string;
  notes?: string;
}

export type StaffRole = 'ADMIN' | 'ACCOUNTANT' | 'SALE_STAFF' | 'STAFF';

export interface StaffAccount {
  id: string;
  name: string;
  role: StaffRole;
  pinCode: string; // PIN or Password
  phone?: string;
  active: boolean;
  createdAt: string;
}

export interface GoogleSheetsConfig {
  webhookUrl: string;
  spreadsheetId?: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface ShopInfo {
  name: string;
  phone: string;
  lineId?: string;
  address: string;
  logoText: string;
  logoUrl?: string;
}
