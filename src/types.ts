export type EntryType = 'income' | 'expense';
export type CurrencyCode = 'USD' | 'SYP';
export type EntryStatus = 'completed' | 'pending';
export type FilterPeriod = 'this_month' | 'last_3_months' | 'this_year' | 'all';
export type NavSection = 'overview' | 'ledger' | 'parties' | 'settings';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  businessName: string;
  websiteUrl: string;
  defaultCurrency: CurrencyCode;
  exchangeRate: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VaultSecurity {
  ownerId: string;
  passwordHash: string;
  salt: string;
  iterations: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccountingEntry {
  id: string;
  ownerId: string;
  type: EntryType;
  title: string;
  amount: number;
  currency: CurrencyCode;
  exchangeRate: number;
  amountUsd: number;
  category: string;
  paymentMethod: string;
  party: string;
  status: EntryStatus;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EntryInput = Omit<AccountingEntry, 'id' | 'ownerId' | 'amountUsd' | 'createdAt' | 'updatedAt'>;

// Validation bounds synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  BUSINESS_NAME_MAX: 80,
  WEBSITE_URL_MAX: 160,
  TITLE_MAX: 120,
  CATEGORY_MAX: 60,
  PAYMENT_METHOD_MAX: 60,
  PARTY_MAX: 80,
  NOTES_MAX: 500,
  AMOUNT_MAX: 10_000_000_000,
  AMOUNT_USD_MAX: 100_000_000,
  EXCHANGE_RATE_MAX: 1_000_000,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  DEFAULT_EXCHANGE_RATE: 12000,
} as const;

export const INCOME_CATEGORIES = [
  'شحن ألعاب',
  'بطاقات وأكواد رقمية',
  'خدمات سوشيال ميديا',
  'شحن محافظ وكلاء',
  'تطبيقات وخدمات إنترنت',
  'إيرادات أخرى',
] as const;

export const EXPENSE_CATEGORIES = [
  'شراء أكواد ورصيد موردين',
  'عمولات وكلاء ومحافظ',
  'استضافة ودومين وسيرفرات',
  'إعلانات وتسويق',
  'تطوير وتصميم وأدوات',
  'رسوم تحويلات ودفع',
  'مصاريف تشغيلية أخرى',
] as const;

export const PAYMENT_METHODS = [
  'شام كاش',
  'سيريتيل كاش',
  'MTN كاش',
  'USDT / Binance',
  'حوالة محلية (الهرم / الفؤاد)',
  'بطاقة بنكية',
  'محفظة داخلية',
  'نقدي (كاش)',
] as const;

export const BRAND_IMAGES = {
  backdrop: '/src/assets/images/ynova_vault_backdrop_1798567131417.jpg',
  emblem: '/src/assets/images/ynova_brand_mark_1798567131581.jpg',
} as const;
