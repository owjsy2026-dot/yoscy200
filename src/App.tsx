import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ExternalLink,
  Lock,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { BRAND_IMAGES } from './lib/brandAssets';
import { createVaultHash, verifyVaultPassword } from './lib/crypto';
import {
  createLocalEntry,
  DEFAULT_PROFILE,
  deleteLocalEntry,
  loadEntries,
  loadProfile,
  loadVaultSecurity,
  parseImportedEntriesJson,
  persistEntries,
  resetAllLocalData,
  saveProfile,
  saveVaultSecurity,
  toggleLocalEntryStatus,
  updateLocalEntry,
} from './lib/storage';
import {
  AccountingEntry,
  CurrencyCode,
  EntryInput,
  EntryStatus,
  EntryType,
  FIELD_LIMITS,
  FilterPeriod,
  NavSection,
  UserProfile,
  VaultSecurity,
} from './types';
import { AuthGate } from './components/AuthGate';
import { OverviewView } from './components/OverviewView';
import { LedgerView } from './components/LedgerView';
import { PartiesView } from './components/PartiesView';
import { SettingsExportView } from './components/SettingsExportView';
import { EntryModal } from './components/EntryModal';
import { ConfirmDialog } from './components/ConfirmDialog';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'الملخص المالي', icon: BarChart3 },
  { id: 'ledger', label: 'سجل القيود', icon: BookOpen },
  { id: 'parties', label: 'الوكلاء والموردين', icon: Users },
  { id: 'settings', label: 'الإعدادات والتصدير', icon: Settings },
];

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [vaultSecurity, setVaultSecurity] = useState<VaultSecurity | null>(() => loadVaultSecurity());
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [entries, setEntries] = useState<AccountingEntry[]>([]);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [period, setPeriod] = useState<FilterPeriod>('this_month');
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>(() => loadProfile().defaultCurrency);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('ynova_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<AccountingEntry | null>(null);
  const [defaultModalType, setDefaultModalType] = useState<EntryType>('income');
  const [savingEntry, setSavingEntry] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AccountingEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const [emblemFailed, setEmblemFailed] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem('ynova_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors.
    }
  }, [darkMode]);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleSetupPassword(password: string) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const hashed = await createVaultHash(password);
      const saved = saveVaultSecurity(hashed);
      setVaultSecurity(saved);
      setEntries(loadEntries());
      setVaultUnlocked(true);
      notify('تم تفعيل كلمة سر الخزينة بنجاح.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'تعذر حفظ كلمة السر.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleUnlockPassword(password: string) {
    if (!vaultSecurity) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const ok = await verifyVaultPassword(
        password,
        vaultSecurity.passwordHash,
        vaultSecurity.salt,
        vaultSecurity.iterations,
      );
      if (!ok) {
        setAuthError('كلمة السر غير صحيحة. يرجى المحاولة مجدداً.');
        return;
      }
      setEntries(loadEntries());
      setVaultUnlocked(true);
    } catch {
      setAuthError('حدث خطأ أثناء التحقق من كلمة السر.');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLockVault() {
    setVaultUnlocked(false);
    setEntries([]);
    setAuthError(null);
    setMobileMenuOpen(false);
  }

  function handleResetVault() {
    resetAllLocalData();
    setVaultSecurity(null);
    setVaultUnlocked(false);
    setEntries([]);
    setProfile(DEFAULT_PROFILE);
    setDisplayCurrency(DEFAULT_PROFILE.defaultCurrency);
    setAuthError(null);
    setActiveSection('overview');
  }

  function openAddEntry(type: EntryType = 'income') {
    setEditingEntry(null);
    setDefaultModalType(type);
    setModalOpen(true);
  }

  function openEditEntry(entry: AccountingEntry) {
    setEditingEntry(entry);
    setDefaultModalType(entry.type);
    setModalOpen(true);
  }

  async function handleSaveEntry(input: EntryInput, existingId?: string) {
    setSavingEntry(true);
    try {
      if (existingId) {
        setEntries((prev) => updateLocalEntry(prev, existingId, input));
        notify('تم تحديث العملية المالية بنجاح.');
      } else {
        setEntries((prev) => createLocalEntry(prev, input));
        notify('تمت إضافة العملية المالية بنجاح.');
      }
    } finally {
      setSavingEntry(false);
    }
  }

  function handleToggleStatus(entry: AccountingEntry, next: EntryStatus) {
    setEntries((prev) => toggleLocalEntryStatus(prev, entry.id, next));
    notify(next === 'completed' ? 'تم تمييز العملية كمكتملة.' : 'تم تحويل العملية إلى معلقة.');
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      setEntries((prev) => deleteLocalEntry(prev, deleteTarget.id));
      setDeleteTarget(null);
      notify('تم حذف القيد المالي.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleSaveProfile(data: {
    displayName: string;
    businessName: string;
    websiteUrl: string;
    defaultCurrency: CurrencyCode;
    exchangeRate: number;
  }) {
    const updated = saveProfile(data);
    setProfile(updated);
    setDisplayCurrency(updated.defaultCurrency);
  }

  async function handleChangePassword(currentPassword: string, newPassword: string) {
    if (!vaultSecurity) return;
    const valid = await verifyVaultPassword(
      currentPassword,
      vaultSecurity.passwordHash,
      vaultSecurity.salt,
      vaultSecurity.iterations,
    );
    if (!valid) {
      throw new Error('كلمة السر الحالية غير صحيحة.');
    }
    const nextHash = await createVaultHash(newPassword);
    const saved = saveVaultSecurity(nextHash);
    setVaultSecurity(saved);
  }

  async function handleImportJson(fileText: string) {
    const imported = parseImportedEntriesJson(fileText);
    const mergedMap = new Map<string, AccountingEntry>();
    for (const item of entries) mergedMap.set(item.id, item);
    for (const item of imported) mergedMap.set(item.id, item);
    const saved = persistEntries(Array.from(mergedMap.values()));
    setEntries(saved);
    notify(`تم استيراد ${imported.length} عملية بنجاح.`);
  }

  // Direct password vault gate (no Google Sign-In required)
  if (!vaultSecurity) {
    return (
      <AuthGate
        mode="setup_password"
        loading={authLoading}
        error={authError}
        onSetupPassword={handleSetupPassword}
        onUnlockPassword={handleUnlockPassword}
        onResetVault={handleResetVault}
      />
    );
  }

  if (!vaultUnlocked) {
    return (
      <AuthGate
        mode="unlock_password"
        loading={authLoading}
        error={authError}
        onSetupPassword={handleSetupPassword}
        onUnlockPassword={handleUnlockPassword}
        onResetVault={handleResetVault}
      />
    );
  }

  const exchangeRate = profile.exchangeRate || FIELD_LIMITS.DEFAULT_EXCHANGE_RATE;
  const businessName = profile.businessName || 'YNOVA STORE';
  const currentNavLabel = NAV_ITEMS.find((item) => item.id === activeSection)?.label || '';

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar (RTL right side) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-[#111820] border-l border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          {!emblemFailed ? (
            <img
              src={BRAND_IMAGES.emblem}
              alt="شعار ينوفا ستور"
              referrerPolicy="no-referrer"
              onError={() => setEmblemFailed(true)}
              className="w-8 h-8 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-md bg-slate-900 text-emerald-400 font-display font-bold flex items-center justify-center shrink-0">
              Y
            </div>
          )}
          <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {businessName}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <a
            href={profile.websiteUrl || 'https://ynovastore.com/'}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors"
          >
            <span className="truncate">ynovastore.com</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>

          <button
            type="button"
            onClick={handleLockVault}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            قفل الخزينة الآن
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#111820] border-l border-slate-200 dark:border-slate-800 flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                {businessName}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
                aria-label="إغلاق القائمة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <button
                type="button"
                onClick={handleLockVault}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                <Lock className="w-4 h-4" />
                قفل الخزينة
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 sticky top-0 z-30 bg-white/95 dark:bg-[#111820]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -mr-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              aria-label="فتح القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
                المحاسبة الخاصة
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center p-0.5 bg-slate-100 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['USD', 'SYP'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setDisplayCurrency(code)}
                  className={`px-2.5 py-1 text-xs font-mono-num font-semibold rounded-md transition-colors whitespace-nowrap ${
                    displayCurrency === code
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
              aria-label={darkMode ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => openAddEntry('income')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>قيد جديد</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewView
              entries={entries}
              loading={false}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              period={period}
              darkMode={darkMode}
              onPeriodChange={setPeriod}
              onAddEntry={openAddEntry}
              onEditEntry={openEditEntry}
              onOpenLedger={() => setActiveSection('ledger')}
            />
          )}

          {activeSection === 'ledger' && (
            <LedgerView
              entries={entries}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddEntry={openAddEntry}
              onEditEntry={openEditEntry}
              onToggleStatus={handleToggleStatus}
              onDeleteEntry={(entry) => setDeleteTarget(entry)}
            />
          )}

          {activeSection === 'parties' && (
            <PartiesView
              entries={entries}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddEntry={openAddEntry}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsExportView
              profile={profile}
              entries={entries}
              onSaveProfile={handleSaveProfile}
              onChangePassword={handleChangePassword}
              onImportJson={handleImportJson}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <EntryModal
        open={modalOpen}
        editingEntry={editingEntry}
        defaultType={defaultModalType}
        defaultExchangeRate={exchangeRate}
        defaultCurrency={displayCurrency}
        saving={savingEntry}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEntry}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف القيد المالي"
        description={
          deleteTarget
            ? `هل أنت متأكد من حذف العملية "${deleteTarget.title}"؟ لا يمكن التراجع عن هذا الإجراء.`
            : ''
        }
        confirmLabel="حذف نهائياً"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-5 z-50 px-4 py-3 text-sm font-medium rounded-lg border shadow-lg transition-opacity ${
            toast.tone === 'error'
              ? 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
              : 'bg-white dark:bg-[#111820] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
