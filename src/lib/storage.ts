import {
  AccountingEntry,
  CurrencyCode,
  EntryInput,
  EntryStatus,
  FIELD_LIMITS,
  UserProfile,
  VaultSecurity,
} from '../types';

const KEYS = {
  profile: 'ynova_accounting_profile_v1',
  vault: 'ynova_accounting_vault_v1',
  entries: 'ynova_accounting_entries_v1',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  ownerId: 'local_owner',
  displayName: 'المالك',
  businessName: 'YNOVA STORE',
  websiteUrl: 'https://ynovastore.com/',
  defaultCurrency: 'USD',
  exchangeRate: FIELD_LIMITS.DEFAULT_EXCHANGE_RATE,
};

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota or restricted-storage errors so UI still runs in memory.
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors.
  }
}

function sanitizeString(value: string, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export function generateEntryId(): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== 'undefined' && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint32Array(2))[0].toString(36)
      : Math.random().toString(36).slice(2, 10);
  return `ent_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function computeAmountUsd(
  amount: number,
  currency: CurrencyCode,
  exchangeRate: number,
): number {
  const safeRate = exchangeRate > 0 ? exchangeRate : FIELD_LIMITS.DEFAULT_EXCHANGE_RATE;
  const raw = currency === 'USD' ? amount : amount / safeRate;
  return Math.max(0.01, Math.min(FIELD_LIMITS.AMOUNT_USD_MAX, Number(raw.toFixed(4))));
}

function assertValidEntryInput(input: EntryInput): void {
  if (!input.title.trim()) {
    throw new Error('يرجى إدخال بيان العملية.');
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.AMOUNT_MAX) {
    throw new Error('يرجى إدخال مبلغ صحيح أكبر من الصفر.');
  }
  if (
    !Number.isFinite(input.exchangeRate) ||
    input.exchangeRate <= 0 ||
    input.exchangeRate > FIELD_LIMITS.EXCHANGE_RATE_MAX
  ) {
    throw new Error('يرجى إدخال سعر صرف صحيح.');
  }
  if (!FIELD_LIMITS.DATE_PATTERN.test(input.date)) {
    throw new Error('يرجى اختيار تاريخ صحيح.');
  }
  if (!input.category.trim()) {
    throw new Error('يرجى اختيار الفئة.');
  }
  if (!input.paymentMethod.trim()) {
    throw new Error('يرجى اختيار طريقة الدفع.');
  }
}

export function loadProfile(): UserProfile {
  const raw = safeGet(KEYS.profile);
  if (!raw) return DEFAULT_PROFILE;
  try {
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    const rate = Number(parsed.exchangeRate);
    return {
      ownerId: 'local_owner',
      displayName: sanitizeString(parsed.displayName || 'المالك', FIELD_LIMITS.DISPLAY_NAME_MAX),
      businessName: sanitizeString(
        parsed.businessName || 'YNOVA STORE',
        FIELD_LIMITS.BUSINESS_NAME_MAX,
      ),
      websiteUrl: sanitizeString(
        parsed.websiteUrl || 'https://ynovastore.com/',
        FIELD_LIMITS.WEBSITE_URL_MAX,
      ),
      defaultCurrency: parsed.defaultCurrency === 'SYP' ? 'SYP' : 'USD',
      exchangeRate:
        Number.isFinite(rate) && rate > 0 && rate <= FIELD_LIMITS.EXCHANGE_RATE_MAX
          ? rate
          : FIELD_LIMITS.DEFAULT_EXCHANGE_RATE,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(updates: {
  displayName: string;
  businessName: string;
  websiteUrl: string;
  defaultCurrency: CurrencyCode;
  exchangeRate: number;
}): UserProfile {
  const rate = Number(updates.exchangeRate);
  if (!Number.isFinite(rate) || rate <= 0 || rate > FIELD_LIMITS.EXCHANGE_RATE_MAX) {
    throw new Error('سعر الصرف غير صالح.');
  }
  const next: UserProfile = {
    ownerId: 'local_owner',
    displayName: sanitizeString(updates.displayName || 'المالك', FIELD_LIMITS.DISPLAY_NAME_MAX),
    businessName: sanitizeString(
      updates.businessName || 'YNOVA STORE',
      FIELD_LIMITS.BUSINESS_NAME_MAX,
    ),
    websiteUrl: sanitizeString(updates.websiteUrl, FIELD_LIMITS.WEBSITE_URL_MAX),
    defaultCurrency: updates.defaultCurrency === 'SYP' ? 'SYP' : 'USD',
    exchangeRate: rate,
  };
  safeSet(KEYS.profile, JSON.stringify(next));
  return next;
}

export function loadVaultSecurity(): VaultSecurity | null {
  const raw = safeGet(KEYS.vault);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<VaultSecurity>;
    if (
      typeof parsed.passwordHash === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.iterations === 'number'
    ) {
      return {
        ownerId: 'local_owner',
        passwordHash: parsed.passwordHash,
        salt: parsed.salt,
        iterations: parsed.iterations,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveVaultSecurity(data: {
  passwordHash: string;
  salt: string;
  iterations: number;
}): VaultSecurity {
  const vault: VaultSecurity = {
    ownerId: 'local_owner',
    passwordHash: data.passwordHash,
    salt: data.salt,
    iterations: data.iterations,
  };
  safeSet(KEYS.vault, JSON.stringify(vault));
  return vault;
}

export function sortEntries(items: AccountingEntry[]): AccountingEntry[] {
  return [...items].sort((a, b) =>
    a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date),
  );
}

export function loadEntries(): AccountingEntry[] {
  const raw = safeGet(KEYS.entries);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: AccountingEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Partial<AccountingEntry>;
      const amount = Number(e.amount);
      const rate = Number(e.exchangeRate) || FIELD_LIMITS.DEFAULT_EXCHANGE_RATE;
      const currency: CurrencyCode = e.currency === 'SYP' ? 'SYP' : 'USD';
      if (!e.title || !Number.isFinite(amount) || amount <= 0 || !e.date) continue;
      valid.push({
        id: typeof e.id === 'string' && e.id ? e.id : generateEntryId(),
        ownerId: 'local_owner',
        type: e.type === 'expense' ? 'expense' : 'income',
        title: sanitizeString(e.title, FIELD_LIMITS.TITLE_MAX),
        amount,
        currency,
        exchangeRate: rate,
        amountUsd:
          Number.isFinite(Number(e.amountUsd)) && Number(e.amountUsd) > 0
            ? Number(e.amountUsd)
            : computeAmountUsd(amount, currency, rate),
        category: sanitizeString(e.category || 'أخرى', FIELD_LIMITS.CATEGORY_MAX),
        paymentMethod: sanitizeString(e.paymentMethod || 'نقدي (كاش)', FIELD_LIMITS.PAYMENT_METHOD_MAX),
        party: sanitizeString(e.party || '', FIELD_LIMITS.PARTY_MAX),
        status: e.status === 'pending' ? 'pending' : 'completed',
        date: FIELD_LIMITS.DATE_PATTERN.test(e.date) ? e.date : new Date().toISOString().slice(0, 10),
        notes: sanitizeString(e.notes || '', FIELD_LIMITS.NOTES_MAX),
      });
    }
    return sortEntries(valid);
  } catch {
    return [];
  }
}

export function persistEntries(entries: AccountingEntry[]): AccountingEntry[] {
  const sorted = sortEntries(entries);
  safeSet(KEYS.entries, JSON.stringify(sorted));
  return sorted;
}

export function createLocalEntry(current: AccountingEntry[], input: EntryInput): AccountingEntry[] {
  assertValidEntryInput(input);
  const entry: AccountingEntry = {
    id: generateEntryId(),
    ownerId: 'local_owner',
    type: input.type,
    title: sanitizeString(input.title, FIELD_LIMITS.TITLE_MAX),
    amount: Number(input.amount),
    currency: input.currency,
    exchangeRate: Number(input.exchangeRate),
    amountUsd: computeAmountUsd(input.amount, input.currency, input.exchangeRate),
    category: sanitizeString(input.category, FIELD_LIMITS.CATEGORY_MAX),
    paymentMethod: sanitizeString(input.paymentMethod, FIELD_LIMITS.PAYMENT_METHOD_MAX),
    party: sanitizeString(input.party || '', FIELD_LIMITS.PARTY_MAX),
    status: input.status,
    date: input.date,
    notes: sanitizeString(input.notes || '', FIELD_LIMITS.NOTES_MAX),
  };
  return persistEntries([entry, ...current]);
}

export function updateLocalEntry(
  current: AccountingEntry[],
  id: string,
  input: EntryInput,
): AccountingEntry[] {
  assertValidEntryInput(input);
  const next = current.map((e) =>
    e.id === id
      ? {
          ...e,
          type: input.type,
          title: sanitizeString(input.title, FIELD_LIMITS.TITLE_MAX),
          amount: Number(input.amount),
          currency: input.currency,
          exchangeRate: Number(input.exchangeRate),
          amountUsd: computeAmountUsd(input.amount, input.currency, input.exchangeRate),
          category: sanitizeString(input.category, FIELD_LIMITS.CATEGORY_MAX),
          paymentMethod: sanitizeString(input.paymentMethod, FIELD_LIMITS.PAYMENT_METHOD_MAX),
          party: sanitizeString(input.party || '', FIELD_LIMITS.PARTY_MAX),
          status: input.status,
          date: input.date,
          notes: sanitizeString(input.notes || '', FIELD_LIMITS.NOTES_MAX),
        }
      : e,
  );
  return persistEntries(next);
}

export function toggleLocalEntryStatus(
  current: AccountingEntry[],
  id: string,
  status: EntryStatus,
): AccountingEntry[] {
  return persistEntries(current.map((e) => (e.id === id ? { ...e, status } : e)));
}

export function deleteLocalEntry(current: AccountingEntry[], id: string): AccountingEntry[] {
  return persistEntries(current.filter((e) => e.id !== id));
}

export function resetAllLocalData(): void {
  safeRemove(KEYS.vault);
  safeRemove(KEYS.entries);
  safeRemove(KEYS.profile);
}

export function parseImportedEntriesJson(text: string): AccountingEntry[] {
  const parsed = JSON.parse(text) as { entries?: unknown } | unknown[];
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray(parsed.entries)
      ? parsed.entries
      : null;

  if (!list) {
    throw new Error('ملف النسخة الاحتياطية غير صالح.');
  }

  const imported: AccountingEntry[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Partial<AccountingEntry>;
    const amount = Number(e.amount);
    const rate = Number(e.exchangeRate) || FIELD_LIMITS.DEFAULT_EXCHANGE_RATE;
    const currency: CurrencyCode = e.currency === 'SYP' ? 'SYP' : 'USD';
    if (!e.title || !Number.isFinite(amount) || amount <= 0 || !e.date) continue;
    imported.push({
      id: typeof e.id === 'string' && e.id ? e.id : generateEntryId(),
      ownerId: 'local_owner',
      type: e.type === 'expense' ? 'expense' : 'income',
      title: sanitizeString(e.title, FIELD_LIMITS.TITLE_MAX),
      amount,
      currency,
      exchangeRate: rate,
      amountUsd: computeAmountUsd(amount, currency, rate),
      category: sanitizeString(e.category || 'أخرى', FIELD_LIMITS.CATEGORY_MAX),
      paymentMethod: sanitizeString(e.paymentMethod || 'نقدي (كاش)', FIELD_LIMITS.PAYMENT_METHOD_MAX),
      party: sanitizeString(e.party || '', FIELD_LIMITS.PARTY_MAX),
      status: e.status === 'pending' ? 'pending' : 'completed',
      date: FIELD_LIMITS.DATE_PATTERN.test(e.date) ? e.date : new Date().toISOString().slice(0, 10),
      notes: sanitizeString(e.notes || '', FIELD_LIMITS.NOTES_MAX),
    });
  }

  if (imported.length === 0) {
    throw new Error('لم يتم العثور على عمليات صالحة داخل الملف.');
  }

  return sortEntries(imported);
}
