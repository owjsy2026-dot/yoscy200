import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  AccountingEntry,
  CurrencyCode,
  EntryInput,
  EntryStatus,
  FIELD_LIMITS,
  UserProfile,
  VaultSecurity,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function generateEntryId(): string {
  const ts = Date.now().toString(36);
  const rnd = crypto.getRandomValues(new Uint32Array(2));
  return `ent_${ts}_${rnd[0].toString(36)}${rnd[1].toString(36)}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function computeAmountUsd(amount: number, currency: CurrencyCode, exchangeRate: number): number {
  const raw = currency === 'USD' ? amount : amount / exchangeRate;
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

// --- User Profile ---
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}/profile/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'profile', 'info'));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(
  uid: string,
  displayName: string,
): Promise<UserProfile> {
  const path = `users/${uid}/profile/info`;
  const payload = {
    ownerId: uid,
    displayName: sanitizeString(displayName || 'المالك', FIELD_LIMITS.DISPLAY_NAME_MAX),
    businessName: 'YNOVA STORE',
    websiteUrl: 'https://ynovastore.com/',
    defaultCurrency: 'USD' as CurrencyCode,
    exchangeRate: FIELD_LIMITS.DEFAULT_EXCHANGE_RATE,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'profile', 'info'), payload);
    return {
      ...payload,
      createdAt: undefined,
      updatedAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName: string;
    businessName: string;
    websiteUrl: string;
    defaultCurrency: CurrencyCode;
    exchangeRate: number;
  },
): Promise<void> {
  const path = `users/${uid}/profile/info`;
  const safeRate = Number(updates.exchangeRate);
  if (!Number.isFinite(safeRate) || safeRate <= 0 || safeRate > FIELD_LIMITS.EXCHANGE_RATE_MAX) {
    throw new Error('سعر الصرف غير صالح.');
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'profile', 'info'), {
      displayName: sanitizeString(updates.displayName || 'المالك', FIELD_LIMITS.DISPLAY_NAME_MAX),
      businessName: sanitizeString(
        updates.businessName || 'YNOVA STORE',
        FIELD_LIMITS.BUSINESS_NAME_MAX,
      ),
      websiteUrl: sanitizeString(updates.websiteUrl, FIELD_LIMITS.WEBSITE_URL_MAX),
      defaultCurrency: updates.defaultCurrency,
      exchangeRate: safeRate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Vault Password Security ---
export async function getVaultSecurity(uid: string): Promise<VaultSecurity | null> {
  const path = `users/${uid}/vault/security`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'vault', 'security'));
    return snap.exists() ? (snap.data() as VaultSecurity) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createVaultSecurity(
  uid: string,
  data: { passwordHash: string; salt: string; iterations: number },
): Promise<VaultSecurity> {
  const path = `users/${uid}/vault/security`;
  const payload = {
    ownerId: uid,
    passwordHash: data.passwordHash,
    salt: data.salt,
    iterations: data.iterations,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'vault', 'security'), payload);
    return {
      ownerId: uid,
      passwordHash: data.passwordHash,
      salt: data.salt,
      iterations: data.iterations,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVaultSecurity(
  uid: string,
  data: { passwordHash: string; salt: string; iterations: number },
): Promise<void> {
  const path = `users/${uid}/vault/security`;
  try {
    await updateDoc(doc(db, 'users', uid, 'vault', 'security'), {
      passwordHash: data.passwordHash,
      salt: data.salt,
      iterations: data.iterations,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Accounting Entries ---
export function subscribeToEntries(
  uid: string,
  onData: (entries: AccountingEntry[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/entries`;
  const q = query(
    collection(db, 'users', uid, 'entries'),
    where('ownerId', '==', uid),
    limit(300),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AccountingEntry[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AccountingEntry, 'id'>),
      }));
      // Secondary sort by date desc then title for clean stability
      items.sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createAccountingEntry(uid: string, input: EntryInput): Promise<string> {
  assertValidEntryInput(input);
  const entryId = generateEntryId();
  const path = `users/${uid}/entries/${entryId}`;
  const amountUsd = computeAmountUsd(input.amount, input.currency, input.exchangeRate);

  try {
    await setDoc(doc(db, 'users', uid, 'entries', entryId), {
      ownerId: uid,
      type: input.type,
      title: sanitizeString(input.title, FIELD_LIMITS.TITLE_MAX),
      amount: Number(input.amount),
      currency: input.currency,
      exchangeRate: Number(input.exchangeRate),
      amountUsd,
      category: sanitizeString(input.category, FIELD_LIMITS.CATEGORY_MAX),
      paymentMethod: sanitizeString(input.paymentMethod, FIELD_LIMITS.PAYMENT_METHOD_MAX),
      party: sanitizeString(input.party || '', FIELD_LIMITS.PARTY_MAX),
      status: input.status,
      date: input.date,
      notes: sanitizeString(input.notes || '', FIELD_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return entryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccountingEntry(
  uid: string,
  entryId: string,
  input: EntryInput,
): Promise<void> {
  assertValidEntryInput(input);
  const path = `users/${uid}/entries/${entryId}`;
  const amountUsd = computeAmountUsd(input.amount, input.currency, input.exchangeRate);

  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), {
      type: input.type,
      title: sanitizeString(input.title, FIELD_LIMITS.TITLE_MAX),
      amount: Number(input.amount),
      currency: input.currency,
      exchangeRate: Number(input.exchangeRate),
      amountUsd,
      category: sanitizeString(input.category, FIELD_LIMITS.CATEGORY_MAX),
      paymentMethod: sanitizeString(input.paymentMethod, FIELD_LIMITS.PAYMENT_METHOD_MAX),
      party: sanitizeString(input.party || '', FIELD_LIMITS.PARTY_MAX),
      status: input.status,
      date: input.date,
      notes: sanitizeString(input.notes || '', FIELD_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleAccountingEntryStatus(
  uid: string,
  entryId: string,
  nextStatus: EntryStatus,
): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccountingEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
