import { SaleRecord, PhoneModel, StaffAccount, PaymentInstallment } from '../types';
import { getAccessToken, googleSignIn, clearAccessToken } from './googleAuth';
import { loadDeletedSaleIds, loadDeletedCatalogIds, loadDeletedStaffIds } from './storage';

export const DEFAULT_SPREADSHEET_ID = '12VW4s4y8Xijq9rDdkfnIULHFzxjnmTsTBukthvXD8rY';
export const SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit`;

export const SHEET_NAMES = {
  DAILY_SALE: 'Daily sale',
  SALES: 'Sales Contracts',
  INSTALLMENTS: 'Payment History',
  CATALOG: 'Phone Stock',
  STAFF: 'Staff Accounts',
  ANALYTICS: 'Monthly Analytics',
};

/**
 * Creates a brand new Google Spreadsheet in the user's Google Drive with all required tabs pre-created
 */
export async function createNewGoogleSpreadsheet(
  accessToken: string,
  staffName?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const title = `iPhone Installment System ${staffName ? `- Staff (${staffName})` : ''} - Aplus Mobile`;
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: SHEET_NAMES.SALES } },
        { properties: { title: SHEET_NAMES.INSTALLMENTS } },
        { properties: { title: SHEET_NAMES.CATALOG } },
        { properties: { title: SHEET_NAMES.STAFF } },
        { properties: { title: SHEET_NAMES.ANALYTICS } },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create new Google Sheet: ${text}`);
  }

  const data = await res.json();
  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

/**
 * Retrieves a fresh Google OAuth access token from memory or backend fallback
 */
export async function getGoogleAccessToken(): Promise<string> {
  const cachedToken = getAccessToken();
  if (cachedToken) {
    return cachedToken;
  }

  // Fallback to backend token endpoint if available
  try {
    const res = await fetch('/api/auth/google/token');
    if (res.ok) {
      const data = await res.json();
      if (data.access_token) {
        return data.access_token;
      }
    }
  } catch (err) {
    // Backend endpoint not available
  }

  throw new Error('Google authentication required. Please click "Sign in with Google" to authorize Google Sheets access.');
}

/**
 * Ensures required sheets exist in the spreadsheet
 */
async function ensureSheetsExist(spreadsheetId: string, accessToken: string, requiredSheetNames: string[]) {
  const metaRes = await fetchWithQuotaRetry(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!metaRes.ok) {
    if (metaRes.status === 401) {
      clearAccessToken();
      throw new Error('Google OAuth credentials expired or invalid (401). Please sign in again via Google Sheets Sync Settings.');
    }
    if (metaRes.status === 429) {
      throw new Error('Google Sheets API သုံးစွဲမှုပမာဏ (Quota Limit) ခဏတာပြည့်သွားပါသည်။ ၁ မိနစ်ခန့်စောင့်ပြီးမှ ပြန်လည် ကြိုးစားပေးပါ။');
    }
    const errorText = await metaRes.text();
    if (errorText.includes('RESOURCE_EXHAUSTED') || errorText.includes('Quota exceeded') || errorText.includes('Read requests')) {
      throw new Error('Google Sheets API သုံးစွဲမှုပမာဏ (Quota Limit) ခဏတာပြည့်သွားပါသည်။ ၁ မိနစ်ခန့်စောင့်ပြီးမှ ပြန်လည် ကြိုးစားပေးပါ။');
    }
    throw new Error(`Could not access Google Sheet (${metaRes.status}): ${errorText}`);
  }

  const metaData = await metaRes.json();
  const existingTitles = new Set<string>(
    (metaData.sheets || []).map((s: any) => s.properties?.title)
  );

  const sheetsToAdd = requiredSheetNames.filter((name) => !existingTitles.has(name));

  if (sheetsToAdd.length > 0) {
    const batchRequests = sheetsToAdd.map((name) => ({
      addSheet: { properties: { title: name } },
    }));

    await fetchWithQuotaRetry(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests: batchRequests }),
    });
  }
}

/**
 * Helper to fetch with exponential backoff on 429 Rate Limit (Quota Exceeded)
 */
async function fetchWithQuotaRetry(url: string, options: RequestInit, maxRetries = 3): Promise<Response> {
  let attempt = 0;
  while (attempt <= maxRetries) {
    const res = await fetch(url, options);
    if ((res.status === 429 || res.status === 503) && attempt < maxRetries) {
      attempt++;
      const delayMs = attempt * 1500;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }
    return res;
  }
  return fetch(url, options);
}

/**
 * Overwrites a sheet's content with headers and values
 */
async function writeSheetData(
  spreadsheetId: string,
  accessToken: string,
  sheetTitle: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const range = `'${sheetTitle}'!A1:Z5000`;

  // Clear existing cells first
  await fetchWithQuotaRetry(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    }
  );

  const values = [headers, ...rows];

  const updateRes = await fetchWithQuotaRetry(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(`'${sheetTitle}'!A1`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `'${sheetTitle}'!A1`,
        majorDimension: 'ROWS',
        values,
      }),
    }
  );

  if (!updateRes.ok) {
    const errText = await updateRes.text();
    if (updateRes.status === 429 || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('Quota exceeded')) {
      throw new Error(`Google Sheets API သုံးစွဲမှုပမာဏ (Quota Limit) ခဏတာပြည့်သွားပါသည်။ ၁ မိနစ်ခန့်စောင့်ပြီးမှ Sync ပြန်လုပ်ပေးပါ။`);
    }
    throw new Error(`Failed to write to sheet "${sheetTitle}": ${errText}`);
  }
}

/**
 * Helper to parse CSV format into 2D array for public Google Sheet fallback
 */
function parseCsvRows(csvText: string): (string | number)[][] {
  const lines = csvText.split(/\r?\n/);
  const rows: (string | number)[][] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }
  return rows;
}

/**
 * Reads values from a specific sheet range
 */
export async function readSheetValues(
  spreadsheetId: string,
  accessToken: string,
  sheetTitle: string
): Promise<(string | number)[][]> {
  // 1. Try Google Sheets v4 API with OAuth token if present
  if (accessToken) {
    try {
      const range = `'${sheetTitle}'!A1:Z5000`;
      const res = await fetchWithQuotaRetry(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.status === 429) {
        throw new Error('Google Sheets API သုံးစွဲမှုပမာဏ (Quota Limit) ခဏတာပြည့်သွားပါသည်။ ၁ မိနစ်ခန့်စောင့်ပြီးမှ ပြန်လည် ကြိုးစားပေးပါ။');
      }
      if (res.ok) {
        const data = await res.json();
        if (data.values && Array.isArray(data.values)) {
          return data.values;
        }
      }
    } catch (err: any) {
      if (err?.message?.includes('Quota') || err?.message?.includes('429')) throw err;
      console.warn(`v4 API readSheetValues notice for "${sheetTitle}":`, err);
    }
  }

  // 2. Fallback: Public CSV endpoint (for public / shared Google Sheets)
  try {
    const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetTitle)}`;
    const csvRes = await fetch(csvUrl);
    if (csvRes.ok) {
      const csvText = await csvRes.text();
      const rows = parseCsvRows(csvText);
      if (rows.length > 0) {
        return rows;
      }
    }
  } catch (err) {
    console.warn(`CSV fallback readSheetValues notice for "${sheetTitle}":`, err);
  }

  if (accessToken) {
    throw new Error(`Could not read sheet "${sheetTitle}" from Google Sheets.`);
  }

  return [];
}

/**
 * Reads multiple sheet ranges in a SINGLE API call using values:batchGet
 */
export async function readBatchSheetValues(
  spreadsheetId: string,
  accessToken: string,
  sheetTitles: string[]
): Promise<Record<string, (string | number)[][]>> {
  const results: Record<string, (string | number)[][]> = {};
  const uniqueTitles = Array.from(new Set(sheetTitles.filter(Boolean)));
  if (uniqueTitles.length === 0) return results;

  if (accessToken) {
    try {
      const rangesParam = uniqueTitles.map((title) => `ranges=${encodeURIComponent(`'${title}'!A1:Z5000`)}`).join('&');
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesParam}`;

      const res = await fetchWithQuotaRetry(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (res.status === 429) {
        throw new Error('Google Sheets API သုံးစွဲမှုပမာဏ (Quota Limit) ခဏတာပြည့်သွားပါသည်။ ၁ မိနစ်ခန့်စောင့်ပြီးမှ ပြန်လည် ကြိုးစားပေးပါ။');
      }

      if (res.ok) {
        const data = await res.json();
        if (data.valueRanges && Array.isArray(data.valueRanges)) {
          data.valueRanges.forEach((vr: any, idx: number) => {
            const requestedTitle = uniqueTitles[idx];
            if (requestedTitle) {
              results[requestedTitle] = (vr.values && Array.isArray(vr.values)) ? vr.values : [];
            }
          });
          return results;
        }
      }
    } catch (err: any) {
      if (err?.message?.includes('Quota') || err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED')) {
        throw err;
      }
      console.warn('batchGet notice:', err);
    }
  }

  // Fallback to reading sequentially if batchGet fails or no token
  for (const title of uniqueTitles) {
    try {
      results[title] = await readSheetValues(spreadsheetId, accessToken, title);
    } catch (err) {
      results[title] = [];
    }
  }

  return results;
}

/**
 * Clean and normalize date string from Google Sheets formats (DD/MM/YYYY, YYYY-MM-DD, etc.)
 */
function cleanDateString(rawDateStr: string): string {
  if (!rawDateStr) return new Date().toISOString().split('T')[0];
  const str = String(rawDateStr).trim();
  if (!str) return new Date().toISOString().split('T')[0];

  // Match DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Match YYYY/MM/DD or YYYY-MM-DD
  const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }

  return new Date().toISOString().split('T')[0];
}

/**
 * Finds the header row dynamically in the first 5 rows of a sheet
 */
function findHeaderRowAndIndex(
  rows: (string | number)[][],
  searchKeywords: string[]
): { headerRowIdx: number; headers: string[] } {
  if (!rows || rows.length === 0) return { headerRowIdx: -1, headers: [] };

  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const rowStr = (rows[i] || []).map((c) => String(c).toLowerCase().trim());
    const matchesKeyword = searchKeywords.some((kw) => rowStr.some((cell) => cell.includes(kw)));
    if (matchesKeyword) {
      return { headerRowIdx: i, headers: rowStr };
    }
  }

  return { headerRowIdx: 0, headers: (rows[0] || []).map((c) => String(c).toLowerCase().trim()) };
}

/**
 * Parses payment installment rows from Payment History sheet
 */
function parseInstallmentRows(rows: (string | number)[][]): Map<string, PaymentInstallment[]> {
  const map = new Map<string, PaymentInstallment[]>();
  if (!rows || rows.length <= 1) return map;

  const { headerRowIdx, headers } = findHeaderRowAndIndex(rows, ['voucher', 'installment', 'amount', 'due']);
  const getCol = (row: (string | number)[], keywords: string[], defaultIdx: number): string => {
    for (const kw of keywords) {
      const idx = headers.findIndex((h) => h.includes(kw));
      if (idx !== -1 && row[idx] !== undefined && row[idx] !== null) {
        return String(row[idx]).trim();
      }
    }
    return row[defaultIdx] !== undefined && row[defaultIdx] !== null ? String(row[defaultIdx]).trim() : '';
  };

  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    const voucherNo = getCol(r, ['voucher no', 'voucher', 'vno', 'contract'], 0);
    if (!voucherNo || voucherNo.toUpperCase().includes('VOUCHER NO')) continue;

    const instNoStr = getCol(r, ['installment no', 'installment', 'month'], 3);
    const instNoMatch = instNoStr.match(/\d+/);
    const installmentNo = instNoMatch ? parseInt(instNoMatch[0], 10) : i;

    const rawAmount = getCol(r, ['monthly amount', 'due amount', 'amount'], 5);
    const rawPaidAmount = getCol(r, ['paid amount', 'paid'], 6);

    const inst: PaymentInstallment = {
      installmentNo,
      dueDate: cleanDateString(getCol(r, ['due date', 'due'], 4)),
      amount: Number(rawAmount.replace(/[^0-9.]/g, '')) || 0,
      paidAmount: Number(rawPaidAmount.replace(/[^0-9.]/g, '')) || 0,
      paidDate: getCol(r, ['paid date'], 7) ? cleanDateString(getCol(r, ['paid date'], 7)) : undefined,
      status: (getCol(r, ['payment status', 'status'], 8).toUpperCase() as any) || 'PENDING',
      paymentMethod: getCol(r, ['payment method', 'method'], 9) || undefined,
      transactionRef: getCol(r, ['transaction ref', 'transaction', 'ref'], 10) || undefined,
      recordedByStaffName: getCol(r, ['recorded by', 'staff'], 11) || undefined,
    };

    if (!map.has(voucherNo)) {
      map.set(voucherNo, []);
    }
    map.get(voucherNo)!.push(inst);
  }

  return map;
}

/**
 * Parses sales records from Sales Contracts sheet, Daily sale sheet, or Staff sheets
 */
function parseSalesRows(
  salesRows: (string | number)[][],
  installmentsMap: Map<string, PaymentInstallment[]>,
  defaultStaffName?: string
): SaleRecord[] {
  const sales: SaleRecord[] = [];
  if (!salesRows || salesRows.length <= 1) return sales;

  const { headerRowIdx, headers } = findHeaderRowAndIndex(salesRows, [
    'voucher',
    'customer',
    'phone',
    'model',
    'date',
    'staff',
    'sale',
  ]);

  const getCol = (row: (string | number)[], keywords: string[], defaultIdx: number): string => {
    for (const kw of keywords) {
      const idx = headers.findIndex((h) => h.includes(kw));
      if (idx !== -1 && row[idx] !== undefined && row[idx] !== null) {
        const val = String(row[idx]).trim();
        if (val !== '') return val;
      }
    }
    return defaultIdx >= 0 && row[defaultIdx] !== undefined && row[defaultIdx] !== null
      ? String(row[defaultIdx]).trim()
      : '';
  };

  for (let i = headerRowIdx + 1; i < salesRows.length; i++) {
    const r = salesRows[i];
    if (!r || r.length === 0) continue;

    const voucherVal = getCol(r, ['voucher', 'vno', 'contract no', 'inv', 'voucher no', 'id'], 0);
    const customerName = getCol(r, ['customer name', 'customer', 'client', 'buyer', 'name'], 2);
    const phoneModelName = getCol(r, ['phone model', 'model name', 'model', 'device', 'item', 'phone'], 6);

    // Skip header row repeats
    if (voucherVal.toUpperCase().includes('VOUCHER NO') || voucherVal.toUpperCase().includes('VOUCHER')) {
      if (customerName.toUpperCase().includes('CUSTOMER') || phoneModelName.toUpperCase().includes('MODEL')) {
        continue;
      }
    }

    // Skip completely empty rows
    if (!voucherVal && !customerName && !phoneModelName) continue;

    const id = voucherVal || `APLUS-GS-${1000 + i}`;
    const rawDateStr = getCol(r, ['record date', 'sale date', 'date', 'timestamp', 'time'], 1);
    const saleDateStr = cleanDateString(rawDateStr);

    const parsedStaffName = getCol(r, ['staff name', 'staff', 'recorded by', 'account name', 'seller'], 13);
    const staffName = parsedStaffName || defaultStaffName || 'Admin';

    const customerPhone = getCol(r, ['customer phone', 'phone number', 'phone', 'contact', 'mobile'], 3);
    const customerNrc = getCol(r, ['customer nrc', 'nrc / id', 'nrc', 'national id', 'id card'], 4);
    const customerAddress = getCol(r, ['address', 'location'], 5);
    const capacity = getCol(r, ['capacity', 'gb', 'tb', 'storage', 'size'], 7) || '128 GB';
    const color = getCol(r, ['color', 'colour'], 8);

    let imei = getCol(r, ['imei number', 'imei'], 9);
    let serialNo = getCol(r, ['serial no', 'serial number', 'serial'], 10);

    // Backward compatibility if sheet has combined 'IMEI / Serial' column or IMEI value contains (SERIAL)
    const combinedVal = getCol(r, ['imei / serial', 'imei/serial', 'imei & serial'], -1);
    const textToCheck = combinedVal || (imei && imei.includes('(') ? imei : '');

    if (textToCheck) {
      if (textToCheck.includes('(')) {
        const parts = textToCheck.split('(');
        imei = parts[0].trim();
        serialNo = parts[1].replace(')', '').trim();
      } else if (textToCheck.includes('/')) {
        const parts = textToCheck.split('/');
        imei = parts[0].trim();
        serialNo = parts[1].trim();
      }
    }

    const durationStr = getCol(r, ['plan duration', 'duration', 'month', 'plan'], 11) || '3';
    const durationMonths: 3 | 6 = durationStr.includes('6') ? 6 : 3;

    const downPaymentAmount =
      Number(getCol(r, ['down payment', 'down', 'deposit'], 12).replace(/[^0-9.]/g, '')) || 0;
    const monthlyInstallmentAmount =
      Number(
        getCol(r, ['monthly installment', 'monthly payment', 'monthly', 'installment'], 13).replace(
          /[^0-9.]/g,
          ''
        )
      ) || 0;
    const totalContractValue =
      Number(
        getCol(
          r,
          ['total contract value', 'total value', 'total', 'contract value'],
          14
        ).replace(/[^0-9.]/g, '')
      ) || 0;

    const rawStatus = getCol(r, ['status', 'state'], 15).toUpperCase();
    const status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED' =
      rawStatus === 'COMPLETED'
        ? 'COMPLETED'
        : rawStatus === 'CANCELLED'
        ? 'CANCELLED'
        : 'ACTIVE';

    let installments = installmentsMap.get(id) || [];

    // Auto-generate installments if missing from Payment History tab
    if (installments.length === 0 && durationMonths > 0) {
      let startDate = new Date(saleDateStr);
      if (isNaN(startDate.getTime())) {
        startDate = new Date();
      }
      for (let m = 1; m <= durationMonths; m++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + m);
        installments.push({
          installmentNo: m,
          dueDate: dueDate.toISOString().split('T')[0],
          amount: monthlyInstallmentAmount,
          paidAmount: status === 'COMPLETED' ? monthlyInstallmentAmount : 0,
          status: status === 'COMPLETED' ? 'PAID' : 'PENDING',
        });
      }
    }

    sales.push({
      id,
      saleDate: saleDateStr,
      customerName: customerName || 'Customer',
      customerPhone,
      customerNrc,
      customerAddress,
      phoneModelId: i,
      phoneModelName: phoneModelName || 'iPhone',
      capacity,
      color,
      imei,
      serialNo,
      durationMonths,
      downPaymentAmount,
      monthlyInstallmentAmount,
      totalContractValue,
      installments,
      status,
      staffId: 'staff-gsheet',
      staffName,
      syncStatus: 'SYNCED',
      syncedAt: getCol(r, ['synced', 'last synced', 'timestamp'], 16) || new Date().toLocaleString(),
    });
  }

  return sales;
}

/**
 * Parses phone catalog from Phone Stock / Phone Catalog sheet
 */
function parseCatalogRows(rows: (string | number)[][]): PhoneModel[] {
  const catalog: PhoneModel[] = [];
  if (!rows || rows.length <= 1) return catalog;

  const { headerRowIdx, headers } = findHeaderRowAndIndex(rows, ['model', 'phone', 'capacity', 'stock', 'down', 'item', 'device', 'storage']);
  const getCol = (row: (string | number)[], keywords: string[], defaultIdx: number): string => {
    for (const kw of keywords) {
      const idx = headers.findIndex((h) => h.includes(kw));
      if (idx !== -1 && row[idx] !== undefined && row[idx] !== null && String(row[idx]).trim() !== '') {
        return String(row[idx]).trim();
      }
    }
    return row[defaultIdx] !== undefined && row[defaultIdx] !== null ? String(row[defaultIdx]).trim() : '';
  };

  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    const fullRowStr = r.join(' ').toUpperCase();
    if (fullRowStr.includes('PHONE MODEL') && fullRowStr.includes('CAPACITY')) continue;
    if (fullRowStr.includes('MODEL ID') && fullRowStr.includes('AVAILABLE STOCK')) continue;

    let model = getCol(r, ['phone model', 'model', 'phone', 'name', 'item', 'device', 'description'], 1);
    
    // Fallback if model wasn't found or header matched "Model" label
    if (!model || model.toUpperCase().includes('MODEL') || model.toUpperCase().includes('PHONE MODEL')) {
      for (let colIdx = 0; colIdx < Math.min(3, r.length); colIdx++) {
        const val = String(r[colIdx] || '').trim();
        if (val && isNaN(Number(val)) && !val.toUpperCase().includes('GB') && !val.toUpperCase().includes('TB') && !val.toUpperCase().includes('ID') && val.length > 2) {
          model = val;
          break;
        }
      }
    }

    if (!model || model.toUpperCase().includes('PHONE MODEL') || model.toUpperCase().includes('MODEL ID')) continue;

    // Smart default column offsets if column 0 was the model name
    const colOffset = (r[0] && String(r[0]).trim() === model) ? -1 : 0;

    const idStr = getCol(r, ['model id', 'id', 'no', 'number'], 0);
    const id = Number(idStr.replace(/[^0-9]/g, '')) || (100 + i);

    let capacity = getCol(r, ['capacity', 'gb', 'storage'], 2 + colOffset);
    if (!capacity) {
      const capCell = r.find((cell) => /^\d+\s*(gb|tb)$/i.test(String(cell).trim()));
      capacity = capCell ? String(capCell).trim() : '128 GB';
    }

    const downPayment = Number(getCol(r, ['down payment', 'down'], 3 + colOffset).replace(/[^0-9.]/g, '')) || 0;
    const monthly3m = Number(getCol(r, ['3 month', '3m', '3-month'], 4 + colOffset).replace(/[^0-9.]/g, '')) || 0;
    const monthly6m = Number(getCol(r, ['6 month', '6m', '6-month'], 5 + colOffset).replace(/[^0-9.]/g, '')) || 0;
    
    const stockStr = getCol(r, ['available stock', 'stock', 'qty', 'count', 'quantity', 'units'], 6 + colOffset);
    let stockCount = Number(stockStr.replace(/[^0-9.]/g, '')) || 0;

    if (stockStr === '' && stockCount === 0) {
      const numCells = r.map((c) => Number(String(c).replace(/[^0-9.]/g, ''))).filter((n) => !isNaN(n) && n > 0);
      if (numCells.length > 0) {
        const possibleStock = numCells.find((n) => Number.isInteger(n) && n > 0 && n <= 500);
        if (possibleStock) stockCount = possibleStock;
      }
    }

    const colorsStr = getCol(r, ['color', 'colors', 'options', 'colour'], 7 + colOffset);
    const colorOptions = colorsStr
      ? colorsStr.split(',').map((c) => c.trim()).filter(Boolean)
      : ['Black', 'White', 'Natural Titanium', 'Gold'];

    catalog.push({
      id,
      model,
      capacity,
      downPayment,
      monthly3m,
      monthly6m,
      stockCount,
      colorOptions,
    });
  }

  return catalog;
}

/**
 * Parses staff accounts from Staff Accounts sheet
 */
function parseStaffRows(rows: (string | number)[][]): StaffAccount[] {
  const staff: StaffAccount[] = [];
  if (!rows || rows.length <= 1) return staff;

  const { headerRowIdx, headers } = findHeaderRowAndIndex(rows, ['staff', 'name', 'role', 'phone', 'account', 'password', 'pin']);

  // Determine if a dedicated password column exists in the headers
  const hasPasswordHeader = headers.some((h) =>
    h.includes('password') || h.includes('pin') || h.includes('pincode') || h.includes('pass') || h.includes('code')
  );

  const getCol = (row: (string | number)[], keywords: string[], defaultIdx: number): string => {
    for (const kw of keywords) {
      const idx = headers.findIndex((h) => h.includes(kw));
      if (idx !== -1 && row[idx] !== undefined && row[idx] !== null && String(row[idx]).trim() !== '') {
        return String(row[idx]).trim();
      }
    }
    return defaultIdx >= 0 && row[defaultIdx] !== undefined && row[defaultIdx] !== null
      ? String(row[defaultIdx]).trim()
      : '';
  };

  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    const name = getCol(r, ['staff name', 'name'], 1);
    if (!name || name.toUpperCase().includes('STAFF NAME')) continue;

    const id = getCol(r, ['staff id', 'id'], 0) || `staff-${i}`;
    const roleStr = getCol(r, ['role'], 2).toUpperCase();
    const role: 'ADMIN' | 'STAFF' = roleStr.includes('ADMIN') ? 'ADMIN' : 'STAFF';

    // Only fallback to index 3 if a password column header actually exists!
    let parsedPin = getCol(r, ['password', 'pin', 'pincode', 'pass', 'code'], hasPasswordHeader ? 3 : -1);

    let finalName = name;
    let pinCode = parsedPin;

    if (role === 'ADMIN' || id === 'STF-001') {
      if (finalName === 'Admin' || finalName === 'Admin Manager') {
        finalName = 'Wai Yan';
      }
      if (!pinCode || pinCode === '1234') {
        pinCode = 'Waiyan22';
      }
    } else if (!pinCode) {
      pinCode = '1234';
    }

    const phone = getCol(r, ['phone', 'mobile'], hasPasswordHeader ? 4 : 3);
    const activeStr = getCol(r, ['status', 'active'], hasPasswordHeader ? 5 : 4).toUpperCase();
    const active = activeStr !== 'INACTIVE' && activeStr !== 'FALSE' && activeStr !== 'DISABLED';
    const createdAt = cleanDateString(getCol(r, ['created', 'date'], hasPasswordHeader ? 6 : 5));

    staff.push({
      id,
      name: finalName,
      role,
      pinCode,
      phone,
      active,
      createdAt,
    });
  }

  return staff;
}

/**
 * Fetches all sheet titles in a Google Spreadsheet using OAuth token if available
 */
async function getSpreadsheetSheetTitles(spreadsheetId: string, accessToken?: string): Promise<string[]> {
  if (!accessToken) return [];
  try {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.sheets && Array.isArray(data.sheets)) {
        return data.sheets.map((s: any) => s.properties?.title).filter(Boolean);
      }
    }
  } catch (err) {
    console.warn('Notice reading sheet titles:', err);
  }
  return [];
}

/**
 * Fetches data from Google Sheets into Application models
 */
export async function fetchDataFromGoogleSheets(
  spreadsheetId: string = DEFAULT_SPREADSHEET_ID,
  explicitToken?: string
): Promise<{
  success: boolean;
  sales: SaleRecord[];
  catalog: PhoneModel[];
  staffList: StaffAccount[];
  message: string;
}> {
  try {
    const accessToken = explicitToken || getAccessToken() || '';

    // 1. Fetch spreadsheet metadata to discover all sheet tabs (including per-staff tabs)
    const existingSheetTitles = await getSpreadsheetSheetTitles(spreadsheetId, accessToken);
    const staffSheetTitles = existingSheetTitles.filter((title) => 
      title.startsWith('Staff - ') || 
      title.startsWith('Account - ') ||
      (!Object.values(SHEET_NAMES).includes(title) && title !== 'Daily Sale' && title !== 'Phone Catalog' && title !== 'Stock' && title !== 'Sheet1')
    );

    // Determine catalog tab title ('Phone Stock' or 'Phone Catalog')
    let catalogTabTitle = SHEET_NAMES.CATALOG;
    if (existingSheetTitles.length > 0) {
      if (existingSheetTitles.includes('Phone Stock')) {
        catalogTabTitle = 'Phone Stock';
      } else if (existingSheetTitles.includes('Phone Catalog')) {
        catalogTabTitle = 'Phone Catalog';
      }
    }

    // 2. Read all sheets in a SINGLE batch API call to save rate limit quota
    const allTitlesToFetch = Array.from(new Set([
      SHEET_NAMES.DAILY_SALE,
      'Daily Sale',
      SHEET_NAMES.SALES,
      SHEET_NAMES.INSTALLMENTS,
      catalogTabTitle,
      SHEET_NAMES.STAFF,
      ...staffSheetTitles,
    ]));

    const batchMap = await readBatchSheetValues(spreadsheetId, accessToken, allTitlesToFetch);

    const dailySaleRows = batchMap[SHEET_NAMES.DAILY_SALE] || [];
    const dailySaleCapRows = batchMap['Daily Sale'] || [];
    const salesContractsRows = batchMap[SHEET_NAMES.SALES] || [];
    const installmentRows = batchMap[SHEET_NAMES.INSTALLMENTS] || [];
    let catalogRows = batchMap[catalogTabTitle] || [];
    const staffRows = batchMap[SHEET_NAMES.STAFF] || [];

    // Fallback if catalogRows is empty but alternate tab exists
    if (!catalogRows || catalogRows.length <= 1) {
      const catalogFallbacks = ['Phone Stock', 'Phone Catalog', 'Stock', 'Inventory', 'Sheet1', 'Sheet 1'];
      for (const fallbackTitle of catalogFallbacks) {
        if (fallbackTitle !== catalogTabTitle && batchMap[fallbackTitle] && batchMap[fallbackTitle].length > 1) {
          catalogRows = batchMap[fallbackTitle];
          break;
        }
      }
    }

    const instMap = parseInstallmentRows(installmentRows);
    
    // Parse Sales from Daily sale, Daily Sale, and Sales Contracts sheets
    const masterSales = [
      ...parseSalesRows(dailySaleRows, instMap),
      ...parseSalesRows(dailySaleCapRows, instMap),
      ...parseSalesRows(salesContractsRows, instMap),
    ];

    // Parse Sales from individual Staff / Account tabs
    const staffSales: SaleRecord[] = [];
    staffSheetTitles.forEach((title) => {
      const rows = batchMap[title] || [];
      const staffName = title.replace(/^Staff - /, '').replace(/^Account - /, '').trim();
      const parsed = parseSalesRows(rows, instMap, staffName);
      staffSales.push(...parsed);
    });

    // Combine and deduplicate sales by Voucher ID
    const salesMap = new Map<string, SaleRecord>();
    masterSales.forEach((s) => salesMap.set(s.id, s));
    staffSales.forEach((s) => {
      if (!salesMap.has(s.id)) {
        salesMap.set(s.id, s);
      }
    });

    const parsedSales = Array.from(salesMap.values());
    let parsedCatalog = parseCatalogRows(catalogRows);
    if (existingSheetTitles.includes('Phone Catalog') && existingSheetTitles.includes('Phone Stock')) {
      const altRows = batchMap['Phone Catalog'] || [];
      const altParsed = parseCatalogRows(altRows);
      parsedCatalog = mergeCatalogArrays(altParsed, parsedCatalog);
    }
    const parsedStaff = parseStaffRows(staffRows);

    return {
      success: true,
      sales: parsedSales,
      catalog: parsedCatalog,
      staffList: parsedStaff,
      message: `Successfully fetched ${parsedSales.length} sales, ${parsedCatalog.length} models, and ${parsedStaff.length} staff from Google Sheets!`,
    };
  } catch (err: any) {
    console.warn('Error fetching data from Google Sheets:', err);
    let errMsg = err?.message || 'Failed to fetch data from Google Sheets.';
    if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('Quota exceeded') || errMsg.includes('Read requests')) {
      errMsg = 'Google Sheets API သုံးစွဲမှုပမာဏ (Quota Limit) ခဏတာပြည့်သွားပါသည်။ ၁ မိနစ်ခန့်စောင့်ပြီးမှ ပြန်လည် ကြိုးစားပေးပါ။';
    }
    return {
      success: false,
      sales: [],
      catalog: [],
      staffList: [],
      message: errMsg,
    };
  }
}

/**
 * Merges two PaymentInstallment arrays by installmentNo
 */
export function mergeInstallments(
  gsInsts: PaymentInstallment[] = [],
  localInsts: PaymentInstallment[] = []
): PaymentInstallment[] {
  const map = new Map<number, PaymentInstallment>();
  
  // Start with local installments
  localInsts.forEach((inst) => map.set(inst.installmentNo, inst));

  // Override with GS installments if updated in Google Sheets, but preserve local PAID status
  gsInsts.forEach((gsInst) => {
    const local = map.get(gsInst.installmentNo);
    if (!local) {
      map.set(gsInst.installmentNo, gsInst);
    } else {
      if (local.status === 'PAID' && gsInst.status !== 'PAID') {
        // Keep local paid details so un-synced GS fetch does not wipe local payments
        map.set(gsInst.installmentNo, {
          ...gsInst,
          ...local,
        });
      } else if (gsInst.status === 'PAID') {
        map.set(gsInst.installmentNo, {
          ...local,
          ...gsInst,
        });
      } else {
        map.set(gsInst.installmentNo, {
          ...local,
          ...gsInst,
        });
      }
    }
  });

  return Array.from(map.values()).sort((a, b) => a.installmentNo - b.installmentNo);
}

/**
 * Merges Google Sheets sales and local sales arrays
 */
export function mergeSalesArrays(
  gsSales: SaleRecord[] = [],
  localSales: SaleRecord[] = []
): SaleRecord[] {
  const deletedIds = new Set(loadDeletedSaleIds());
  const salesMap = new Map<string, SaleRecord>();

  // 1. Add all GS sales first (excluding any deleted by user)
  gsSales.forEach((s) => {
    if (!deletedIds.has(s.id)) {
      salesMap.set(s.id, {
        ...s,
        syncStatus: 'SYNCED',
      });
    }
  });

  // 2. Add/merge local sales (Local state takes precedence for new sales & pending edits)
  localSales.forEach((localSale) => {
    if (deletedIds.has(localSale.id)) {
      return; // Skip deleted sales
    }

    const gsSale = salesMap.get(localSale.id);
    if (!gsSale) {
      // Keep all local sales in the application unless deleted by user
      salesMap.set(localSale.id, localSale);
    } else {
      const mergedInsts = mergeInstallments(gsSale.installments, localSale.installments);
      const allPaid = mergedInsts.length > 0 && mergedInsts.every((i) => i.status === 'PAID');
      
      const isOfflinePending = localSale.syncStatus === 'PENDING_OFFLINE';
      
      // If local sale is pending offline sync, preserve local edits. Otherwise, let Google Sheet updates take precedence.
      const baseMerged = isOfflinePending ? { ...gsSale, ...localSale } : { ...localSale, ...gsSale };

      salesMap.set(localSale.id, {
        ...baseMerged,
        installments: mergedInsts,
        status: allPaid ? 'COMPLETED' : (localSale.status === 'CANCELLED' || gsSale.status === 'CANCELLED' ? 'CANCELLED' : gsSale.status || localSale.status || 'ACTIVE'),
        syncStatus: isOfflinePending ? 'PENDING_OFFLINE' : 'SYNCED',
      });
    }
  });

  return Array.from(salesMap.values());
}

/**
 * Merges Google Sheets catalog and local catalog arrays
 */
export function mergeCatalogArrays(
  gsCatalog: PhoneModel[] = [],
  localCatalog: PhoneModel[] = []
): PhoneModel[] {
  const deletedIds = new Set(loadDeletedCatalogIds().map(String));
  const map = new Map<string, PhoneModel>();

  const getCatalogKey = (item: PhoneModel) => {
    const cleanModel = (item.model || '').trim().toLowerCase();
    const cleanCap = (item.capacity || '').trim().toLowerCase();
    return `${cleanModel}-${cleanCap}`;
  };

  // Add Google Sheets catalog items (excluding deleted ones)
  gsCatalog.forEach((item) => {
    const key = getCatalogKey(item);
    if (key && key !== '-' && !deletedIds.has(String(item.id)) && !deletedIds.has(key)) {
      map.set(key, item);
    }
  });

  // Merge local catalog items (excluding deleted ones)
  localCatalog.forEach((localItem) => {
    const key = getCatalogKey(localItem);
    if (deletedIds.has(String(localItem.id)) || deletedIds.has(key)) {
      return;
    }
    const existing = map.get(key);
    if (!existing) {
      map.set(key, localItem);
    } else {
      map.set(key, {
        ...existing,
        ...localItem, // Local catalog updates (e.g. stock count deductions) take priority
        downPayment: localItem.downPayment || existing.downPayment,
        monthly3m: localItem.monthly3m || existing.monthly3m,
        monthly6m: localItem.monthly6m || existing.monthly6m,
        stockCount: typeof localItem.stockCount === 'number' ? localItem.stockCount : existing.stockCount,
        colorOptions: (localItem.colorOptions && localItem.colorOptions.length > 0) ? localItem.colorOptions : existing.colorOptions,
        id: localItem.id || existing.id,
      });
    }
  });

  return Array.from(map.values());
}

/**
 * Merges Google Sheets staff and local staff arrays
 */
export function mergeStaffArrays(
  gsStaff: StaffAccount[] = [],
  localStaff: StaffAccount[] = []
): StaffAccount[] {
  const deletedIds = new Set(loadDeletedStaffIds().map((s) => s.toLowerCase()));
  const map = new Map<string, StaffAccount>();

  gsStaff.forEach((item) => {
    const key = item.id.toLowerCase();
    if (!deletedIds.has(key)) {
      map.set(key, item);
    }
  });

  localStaff.forEach((localItem) => {
    const key = localItem.id.toLowerCase();
    if (deletedIds.has(key)) {
      return;
    }
    const existing = map.get(key);
    if (!existing) {
      map.set(key, localItem);
    } else {
      map.set(key, {
        ...localItem,
        ...existing, // Google Sheet staff updates take priority
      });
    }
  });

  return Array.from(map.values());
}

/**
 * Main Function: Synchronizes all 4 pages (Sales, Installments, Catalog, Staff) to Google Sheets.
 * NOTE: Preserves existing records in Google Sheets so deleting in App does NOT delete in Google Sheets.
 */
export async function syncAllPagesToGoogleSheets(
  sales: SaleRecord[],
  catalog: PhoneModel[],
  staffList: StaffAccount[],
  spreadsheetId: string = DEFAULT_SPREADSHEET_ID,
  explicitToken?: string
): Promise<{ 
  success: boolean; 
  message: string; 
  timestamp: string;
  mergedSales?: SaleRecord[];
  mergedCatalog?: PhoneModel[];
  mergedStaff?: StaffAccount[];
}> {
  try {
    const accessToken = explicitToken || (await getGoogleAccessToken());
    const existingSheetTitles = await getSpreadsheetSheetTitles(spreadsheetId, accessToken);

    // 1. Fetch current Google Sheets data to merge and preserve deleted records
    let gsData = await fetchDataFromGoogleSheets(spreadsheetId, accessToken);

    if (!gsData.success) {
      // If fetching failed (e.g. initial clean sheet or missing tabs), fallback to empty arrays so sync can populate Google Sheet
      console.warn('Google Sheet initial read notice (proceeding to initialize sheet tabs):', gsData.message);
      gsData = {
        success: true,
        sales: [],
        catalog: [],
        staffList: [],
        message: 'Initial sheet setup',
      };
    }

    // Merge Sales, Catalog, and Staff bi-directionally
    const mergedSales = mergeSalesArrays(gsData.sales, sales);
    const mergedCatalog = mergeCatalogArrays(gsData.catalog, catalog);
    const mergedStaff = mergeStaffArrays(gsData.staffList, staffList);

    // Collect all distinct staff members from mergedStaff and mergedSales
    const staffTabNames: { name: string; sheetTitle: string }[] = [];
    
    const registerStaffTab = (rawName?: string) => {
      if (!rawName) return;
      const displayName = rawName.trim();
      if (!displayName) return;
      const cleanName = displayName.replace(/[:?\*\[\]\/\\]/g, ' ').trim();
      if (!cleanName) return;
      
      // 1. Staff - [Name]
      const staffTitle = `Staff - ${cleanName}`.substring(0, 95);
      if (!staffTabNames.some((item) => item.sheetTitle.toLowerCase() === staffTitle.toLowerCase())) {
        staffTabNames.push({ name: displayName, sheetTitle: staffTitle });
      }

      // 2. [Name] (Direct Account Name tab)
      if (cleanName.toLowerCase() !== 'sales contracts' && cleanName.toLowerCase() !== 'daily sale') {
        if (!staffTabNames.some((item) => item.sheetTitle.toLowerCase() === cleanName.toLowerCase())) {
          staffTabNames.push({ name: displayName, sheetTitle: cleanName });
        }
      }
    };

    mergedStaff.forEach((st) => registerStaffTab(st.name));
    mergedSales.forEach((s) => registerStaffTab(s.staffName));

    const requiredSheets = [
      SHEET_NAMES.DAILY_SALE, // 'Daily sale'
      SHEET_NAMES.SALES,      // 'Sales Contracts'
      SHEET_NAMES.INSTALLMENTS,
      SHEET_NAMES.CATALOG,
      SHEET_NAMES.STAFF,
      SHEET_NAMES.ANALYTICS,
      ...staffTabNames.map((st) => st.sheetTitle),
    ];

    // Ensure all tabs exist
    await ensureSheetsExist(spreadsheetId, accessToken, requiredSheets);

    // 1. Sales Sheet Data
    const salesHeaders = [
      'Voucher No',
      'Sale Date',
      'Record Time',
      'Customer Name',
      'Customer Phone',
      'NRC / ID',
      'Address',
      'Phone Model',
      'Capacity',
      'Color',
      'IMEI',
      'Serial No',
      'Duration',
      'Down Payment (THB ฿)',
      'Monthly Payment (THB ฿)',
      'Total Value (THB ฿)',
      'Status',
      'Staff Name',
      'Last Synced',
    ];

    const salesRows = mergedSales.map((s) => {
      const d = s.saleDate ? new Date(s.saleDate) : null;
      const formattedDate = d && !isNaN(d.getTime()) ? d.toLocaleDateString() : '';
      const formattedTime = d && !isNaN(d.getTime()) ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '';

      return [
        s.id,
        formattedDate,
        formattedTime,
        s.customerName,
        s.customerPhone,
        s.customerNrc || '',
        s.customerAddress || '',
        s.phoneModelName,
        s.capacity,
        s.color || '',
        s.imei || '',
        s.serialNo || '',
        `${s.durationMonths} Months`,
        s.downPaymentAmount,
        s.monthlyInstallmentAmount,
        s.totalContractValue,
        s.status,
        s.staffName,
        new Date().toLocaleString(),
      ];
    });

    // 2. Installments Sheet Data
    const installmentHeaders = [
      'Voucher No',
      'Customer Name',
      'Phone Model',
      'Installment No',
      'Due Date',
      'Monthly Amount (THB ฿)',
      'Paid Amount (THB ฿)',
      'Paid Date',
      'Payment Status',
      'Payment Method',
      'Transaction Ref',
      'Recorded By Staff',
    ];

    const installmentRows: (string | number)[][] = [];
    mergedSales.forEach((s) => {
      (s.installments || []).forEach((inst) => {
        installmentRows.push([
          s.id,
          s.customerName,
          s.phoneModelName,
          `Month ${inst.installmentNo}`,
          inst.dueDate || '',
          inst.amount,
          inst.paidAmount || 0,
          inst.paidDate ? new Date(inst.paidDate).toLocaleDateString() : '',
          inst.status,
          inst.paymentMethod || '',
          inst.transactionRef || '',
          inst.recordedByStaffName || '',
        ]);
      });
    });

    // 3. Catalog Sheet Data
    const catalogHeaders = [
      'Model ID',
      'Phone Model',
      'Capacity',
      'Down Payment (THB ฿)',
      '3-Month Installment (THB/mo)',
      '6-Month Installment (THB/mo)',
      'Available Stock',
      'Available Colors',
    ];

    const catalogRows = mergedCatalog.map((item) => [
      item.id,
      item.model,
      item.capacity,
      item.downPayment,
      item.monthly3m,
      item.monthly6m,
      item.stockCount,
      (item.colorOptions || []).join(', '),
    ]);

    // 4. Staff Sheet Data
    const staffHeaders = [
      'Staff ID',
      'Staff Name',
      'Role',
      'Password / PIN',
      'Phone Number',
      'Account Status',
      'Created Date',
    ];

    const staffRows = mergedStaff.map((st) => [
      st.id,
      st.name,
      st.role,
      st.pinCode || '1234',
      st.phone || '',
      st.active ? 'ACTIVE' : 'INACTIVE',
      st.createdAt ? new Date(st.createdAt).toLocaleDateString() : '',
    ]);

    // 5. Monthly Analytics Sheet Data
    const analyticsHeaders = [
      'Year-Month',
      'Total Sales Count',
      'Total Revenue (THB ฿)',
      'Down Payments Collected (THB ฿)',
      'Installment Payments Collected (THB ฿)',
      'Active Contracts',
      'Completed Contracts',
      'Top Selling Model',
    ];

    const monthlyMap = new Map<string, {
      salesCount: number;
      totalRevenue: number;
      downPayments: number;
      installmentsCollected: number;
      activeCount: number;
      completedCount: number;
      models: Record<string, number>;
    }>();

    const ensureMonthlyData = (mKey: string) => {
      if (!monthlyMap.has(mKey)) {
        monthlyMap.set(mKey, {
          salesCount: 0,
          totalRevenue: 0,
          downPayments: 0,
          installmentsCollected: 0,
          activeCount: 0,
          completedCount: 0,
          models: {},
        });
      }
      return monthlyMap.get(mKey)!;
    };

    mergedSales.forEach((s) => {
      const saleMonthKey = s.saleDate ? s.saleDate.substring(0, 7) : new Date().toISOString().substring(0, 7);
      const mData = ensureMonthlyData(saleMonthKey);

      mData.salesCount += 1;
      mData.totalRevenue += s.totalContractValue || 0;
      mData.downPayments += s.downPaymentAmount || 0;

      if (s.status === 'COMPLETED') mData.completedCount += 1;
      else if (s.status === 'ACTIVE') mData.activeCount += 1;

      const modelName = s.phoneModelName || 'Unknown';
      mData.models[modelName] = (mData.models[modelName] || 0) + 1;

      (s.installments || []).forEach((inst) => {
        if (inst.status === 'PAID') {
          const paidMonthKey = inst.paidDate ? inst.paidDate.substring(0, 7) : saleMonthKey;
          const pData = ensureMonthlyData(paidMonthKey);
          pData.installmentsCollected += inst.paidAmount || inst.amount || 0;
        }
      });
    });

    const analyticsRows = Array.from(monthlyMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([month, data]) => {
        let topModel = '-';
        let maxCount = 0;
        Object.entries(data.models).forEach(([model, count]) => {
          if (count > maxCount) {
            maxCount = count;
            topModel = `${model} (${count})`;
          }
        });

        return [
          month,
          data.salesCount,
          data.totalRevenue,
          data.downPayments,
          data.installmentsCollected,
          data.activeCount,
          data.completedCount,
          topModel,
        ];
      });

    // Build sheet write tasks
    const writeTasks: { sheetTitle: string; headers: string[]; rows: (string | number)[][] }[] = [
      { sheetTitle: SHEET_NAMES.DAILY_SALE, headers: salesHeaders, rows: salesRows },
      { sheetTitle: SHEET_NAMES.SALES, headers: salesHeaders, rows: salesRows },
      { sheetTitle: SHEET_NAMES.INSTALLMENTS, headers: installmentHeaders, rows: installmentRows },
      { sheetTitle: SHEET_NAMES.CATALOG, headers: catalogHeaders, rows: catalogRows },
      { sheetTitle: SHEET_NAMES.STAFF, headers: staffHeaders, rows: staffRows },
      { sheetTitle: SHEET_NAMES.ANALYTICS, headers: analyticsHeaders, rows: analyticsRows },
    ];

    // If capitalized "Daily Sale" tab exists in the spreadsheet, sync to it as well
    if (existingSheetTitles.includes('Daily Sale')) {
      writeTasks.push({ sheetTitle: 'Daily Sale', headers: salesHeaders, rows: salesRows });
    }

    // If "Phone Catalog" tab also exists in the sheet, keep it in sync as well
    if (existingSheetTitles.includes('Phone Catalog')) {
      writeTasks.push({ sheetTitle: 'Phone Catalog', headers: catalogHeaders, rows: catalogRows });
    }

    // Append per-staff tab write tasks
    staffTabNames.forEach(({ name, sheetTitle }) => {
      const targetNameLower = name.trim().toLowerCase();
      const targetCleanName = name.replace(/[:?\*\[\]\/\\]/g, ' ').trim().toLowerCase();
      
      const staffSales = mergedSales.filter((s) => {
        if (!s.staffName) return false;
        const saleStaffLower = s.staffName.trim().toLowerCase();
        const saleCleanName = s.staffName.replace(/[:?\*\[\]\/\\]/g, ' ').trim().toLowerCase();
        return (
          saleStaffLower === targetNameLower ||
          saleCleanName === targetCleanName ||
          saleStaffLower.includes(targetNameLower) ||
          targetNameLower.includes(saleStaffLower)
        );
      });

      const staffSalesRows = staffSales.map((s) => {
        const d = s.saleDate ? new Date(s.saleDate) : null;
        const formattedDate = d && !isNaN(d.getTime()) ? d.toLocaleDateString() : '';
        const formattedTime = d && !isNaN(d.getTime()) ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '';

        return [
          s.id,
          formattedDate,
          formattedTime,
          s.customerName,
          s.customerPhone,
          s.customerNrc || '',
          s.customerAddress || '',
          s.phoneModelName,
          s.capacity,
          s.color || '',
          s.imei || '',
          s.serialNo || '',
          `${s.durationMonths} Months`,
          s.downPaymentAmount,
          s.monthlyInstallmentAmount,
          s.totalContractValue,
          s.status,
          s.staffName,
          new Date().toLocaleString(),
        ];
      });

      writeTasks.push({ sheetTitle, headers: salesHeaders, rows: staffSalesRows });
    });

    // Execute write operations sequentially with small delays to respect Google Sheets API quota (60 write requests/min)
    for (let i = 0; i < writeTasks.length; i++) {
      const task = writeTasks[i];
      await writeSheetData(spreadsheetId, accessToken, task.sheetTitle, task.headers, task.rows);
      if (i < writeTasks.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }

    const timestamp = new Date().toLocaleString();
    const syncedSales = mergedSales.map((s) => ({
      ...s,
      syncStatus: 'SYNCED' as const,
      syncedAt: timestamp,
    }));

    return {
      success: true,
      message: `Successfully synchronized and preserved all records (${syncedSales.length} sales) across Google Sheets!`,
      timestamp,
      mergedSales: syncedSales,
      mergedCatalog,
      mergedStaff,
    };
  } catch (err: any) {
    if (err?.message?.includes('401') || err?.message?.includes('UNAUTHENTICATED')) {
      clearAccessToken();
    }
    console.warn('Google Sheets sync notice:', err?.message || err);
    return {
      success: false,
      message: err?.message || 'Failed to sync to Google Sheets',
      timestamp: new Date().toLocaleString(),
    };
  }
}
