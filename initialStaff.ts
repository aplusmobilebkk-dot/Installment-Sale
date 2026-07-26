import { StaffAccount } from '../types';

export const INITIAL_STAFF_ACCOUNTS: StaffAccount[] = [
  {
    id: 'STF-001',
    name: 'Wai Yan',
    role: 'ADMIN',
    pinCode: 'Waiyan22',
    phone: '09790001122',
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'STF-002',
    name: 'Ko Aung',
    role: 'ACCOUNTANT',
    pinCode: '1111',
    phone: '09420003344',
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'STF-003',
    name: 'Ma Su',
    role: 'SALE_STAFF',
    pinCode: '2222',
    phone: '09250005566',
    active: true,
    createdAt: new Date().toISOString(),
  },
];
