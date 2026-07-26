import { PhoneModel, SaleRecord, StaffAccount, GoogleSheetsConfig, ShopInfo } from '../types';
import { INITIAL_PHONE_CATALOG } from '../data/initialCatalog';
import { INITIAL_STAFF_ACCOUNTS } from '../data/initialStaff';
import { INITIAL_SALES } from '../data/initialSales';

const STORAGE_KEYS = {
  CATALOG: 'phone_app_catalog_v2',
  SALES: 'phone_app_sales_v1',
  STAFF: 'phone_app_staff_v1',
  ACTIVE_STAFF: 'phone_app_active_staff_v1',
  SHEETS_CONFIG: 'phone_app_sheets_config_v1',
  THEME: 'phone_app_theme_v1',
  SHOP_INFO: 'phone_app_shop_info_v1',
};

export const DEFAULT_SHOP_INFO: ShopInfo = {
  name: 'Aplus Mobile',
  phone: '0959762601',
  lineId: '@aplusphone',
  address: 'บริษัท CTR888 /CTR888 Co., Ltd\n9/15 ถ. กรุงเทพ - นนทบุรี Wong Sawang, Bang Sue, Bangkok 10800',
  logoText: 'Aplus Mobile',
  logoUrl: '',
};

// --- Catalog ---
const DELETED_CATALOG_KEY = 'phone_app_deleted_catalog_v1';

export function loadDeletedCatalogIds(): (string | number)[] {
  try {
    const data = localStorage.getItem(DELETED_CATALOG_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveDeletedCatalogIds(ids: (string | number)[]) {
  localStorage.setItem(DELETED_CATALOG_KEY, JSON.stringify(ids));
}

export function addDeletedCatalogId(id: string | number) {
  const current = loadDeletedCatalogIds();
  if (!current.includes(id)) {
    saveDeletedCatalogIds([...current, id]);
  }
}

export function loadCatalog(): PhoneModel[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CATALOG);
    if (!data) {
      saveCatalog(INITIAL_PHONE_CATALOG);
      return INITIAL_PHONE_CATALOG;
    }
    let catalog: PhoneModel[] = JSON.parse(data);
    let wasFixed = false;
    catalog = catalog.map((item) => {
      // 6 months monthly payment should be lower than 3 months monthly payment
      if (item.monthly6m > 0 && item.monthly3m > 0 && item.monthly6m > item.monthly3m) {
        wasFixed = true;
        return {
          ...item,
          monthly6m: item.monthly3m,
          monthly3m: item.monthly6m,
        };
      }
      return item;
    });
    if (wasFixed) {
      saveCatalog(catalog);
    }
    return catalog;
  } catch {
    return INITIAL_PHONE_CATALOG;
  }
}

export function saveCatalog(catalog: PhoneModel[]) {
  localStorage.setItem(STORAGE_KEYS.CATALOG, JSON.stringify(catalog));
}

// --- Sales ---
const DELETED_SALES_KEY = 'phone_app_deleted_sales_v1';

export function loadDeletedSaleIds(): string[] {
  try {
    const data = localStorage.getItem(DELETED_SALES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveDeletedSaleIds(ids: string[]) {
  localStorage.setItem(DELETED_SALES_KEY, JSON.stringify(ids));
}

export function addDeletedSaleId(id: string) {
  const current = loadDeletedSaleIds();
  if (!current.includes(id)) {
    saveDeletedSaleIds([...current, id]);
  }
}

export function loadSales(): SaleRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SALES);
    if (!data) {
      saveSales(INITIAL_SALES);
      return INITIAL_SALES;
    }
    const parsed: SaleRecord[] = JSON.parse(data);
    const seen = new Set<string>();
    const uniqueSales: SaleRecord[] = [];
    for (const sale of parsed) {
      if (sale && sale.id && !seen.has(sale.id)) {
        seen.add(sale.id);
        uniqueSales.push(sale);
      }
    }
    return uniqueSales;
  } catch {
    return INITIAL_SALES;
  }
}

export function saveSales(sales: SaleRecord[]) {
  localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
}

export function generateVoucherId(existingSales: SaleRecord[]): string {
  const deletedIds = loadDeletedSaleIds();
  const storedSales = loadSales();
  const allSales = [...existingSales, ...storedSales];
  const existingIds = new Set([
    ...allSales.map((s) => (s && s.id ? s.id.toUpperCase().trim() : '')),
    ...deletedIds.map((id) => (id ? id.toUpperCase().trim() : '')),
  ]);

  let maxNum = allSales.reduce((max, s) => {
    if (!s || !s.id) return max;
    const num = parseInt(s.id.replace(/\D/g, '') || '0', 10);
    return num > max ? num : max;
  }, 0);

  let nextNum = maxNum + 1;
  let candidate = `VOUCH-${nextNum.toString().padStart(4, '0')}`;
  while (existingIds.has(candidate.toUpperCase())) {
    nextNum++;
    candidate = `VOUCH-${nextNum.toString().padStart(4, '0')}`;
  }
  return candidate;
}

// --- Staff ---
const DELETED_STAFF_KEY = 'phone_app_deleted_staff_v1';

export function loadDeletedStaffIds(): string[] {
  try {
    const data = localStorage.getItem(DELETED_STAFF_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveDeletedStaffIds(ids: string[]) {
  localStorage.setItem(DELETED_STAFF_KEY, JSON.stringify(ids));
}

export function addDeletedStaffId(id: string) {
  const current = loadDeletedStaffIds();
  if (!current.includes(id)) {
    saveDeletedStaffIds([...current, id]);
  }
}

export function loadStaff(): StaffAccount[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.STAFF);
    if (!data) {
      saveStaff(INITIAL_STAFF_ACCOUNTS);
      return INITIAL_STAFF_ACCOUNTS;
    }
    const staffList: StaffAccount[] = JSON.parse(data);
    let updated = false;
    const migrated = staffList.map((st) => {
      if (st.role === 'ADMIN' || st.id === 'STF-001') {
        if (st.name === 'Admin Manager' || st.pinCode === '1234') {
          updated = true;
          return {
            ...st,
            name: 'Wai Yan',
            pinCode: 'Waiyan22',
          };
        }
      }
      return st;
    });
    if (updated) {
      saveStaff(migrated);
    }
    return migrated;
  } catch {
    return INITIAL_STAFF_ACCOUNTS;
  }
}

export function saveStaff(staffList: StaffAccount[]) {
  localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(staffList));
}

export function loadActiveStaff(): StaffAccount | null {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_STAFF);
    if (!data) {
      return null;
    }
    const staff: StaffAccount = JSON.parse(data);
    if (staff && (staff.role === 'ADMIN' || staff.id === 'STF-001')) {
      if (staff.name === 'Admin Manager' || staff.pinCode === '1234') {
        const updatedAdmin = { ...staff, name: 'Wai Yan', pinCode: 'Waiyan22' };
        saveActiveStaff(updatedAdmin);
        return updatedAdmin;
      }
    }
    return staff;
  } catch {
    return null;
  }
}

export function saveActiveStaff(staff: StaffAccount | null) {
  if (!staff) {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_STAFF);
  } else {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_STAFF, JSON.stringify(staff));
  }
}

// --- Google Sheets Config ---
export function loadSheetsConfig(): GoogleSheetsConfig {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SHEETS_CONFIG);
    if (!data) {
      return { webhookUrl: '', autoSync: true };
    }
    return JSON.parse(data);
  } catch {
    return { webhookUrl: '', autoSync: true };
  }
}

export function saveSheetsConfig(config: GoogleSheetsConfig) {
  localStorage.setItem(STORAGE_KEYS.SHEETS_CONFIG, JSON.stringify(config));
}

// --- Shop Info ---
export function loadShopInfo(): ShopInfo {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SHOP_INFO);
    if (!data) return DEFAULT_SHOP_INFO;
    const parsed = JSON.parse(data);
    let updated = false;
    if (parsed.name === 'iMobile Phone Installment Thailand') {
      parsed.name = 'Aplus Mobile';
      parsed.logoText = 'Aplus Mobile';
      updated = true;
    }
    if (!parsed.address || parsed.address.includes('Sukhumvit') || !parsed.address.includes('CTR888')) {
      parsed.address = DEFAULT_SHOP_INFO.address;
      updated = true;
    }
    if (!parsed.phone || parsed.phone.includes('02-123-4567') || parsed.phone.includes('06 17 31 31 30')) {
      parsed.phone = DEFAULT_SHOP_INFO.phone;
      updated = true;
    }
    if (!parsed.lineId) {
      parsed.lineId = DEFAULT_SHOP_INFO.lineId;
      updated = true;
    }
    if (updated) {
      saveShopInfo(parsed);
    }
    return parsed;
  } catch {
    return DEFAULT_SHOP_INFO;
  }
}

export function saveShopInfo(info: ShopInfo) {
  localStorage.setItem(STORAGE_KEYS.SHOP_INFO, JSON.stringify(info));
}

// --- Theme ---
export function loadTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'dark'; // Default sleek dark theme
}

export function saveTheme(theme: 'light' | 'dark') {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}
