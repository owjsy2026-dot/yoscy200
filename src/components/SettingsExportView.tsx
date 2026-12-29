import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Archive,
  Download,
  ExternalLink,
  FileJson,
  KeyRound,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  AccountingEntry,
  CurrencyCode,
  FIELD_LIMITS,
  UserProfile,
} from '../types';
import {
  downloadProjectZip,
  exportEntriesToCsv,
  exportEntriesToJson,
} from '../lib/format';

interface SettingsExportViewProps {
  profile: UserProfile;
  entries: AccountingEntry[];
  onSaveProfile: (data: {
    displayName: string;
    businessName: string;
    websiteUrl: string;
    defaultCurrency: CurrencyCode;
    exchangeRate: number;
  }) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onImportJson: (fileText: string) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function SettingsExportView({
  profile,
  entries,
  onSaveProfile,
  onChangePassword,
  onImportJson,
  onNotify,
}: SettingsExportViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [businessName, setBusinessName] = useState(profile.businessName);
  const [websiteUrl, setWebsiteUrl] = useState(profile.websiteUrl);
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(profile.defaultCurrency);
  const [exchangeRate, setExchangeRate] = useState(String(profile.exchangeRate));
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [downloadingZip, setDownloadingZip] = useState(false);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    const rate = Number(exchangeRate);
    if (!Number.isFinite(rate) || rate <= 0 || rate > FIELD_LIMITS.EXCHANGE_RATE_MAX) {
      onNotify('يرجى إدخال سعر صرف صحيح.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || 'المالك',
        businessName: businessName.trim() || 'YNOVA STORE',
        websiteUrl: websiteUrl.trim(),
        defaultCurrency,
        exchangeRate: rate,
      });
      onNotify('تم حفظ إعدادات المتجر وسعر الصرف بنجاح.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 4) {
      setPasswordError('يجب أن تتكون كلمة السر الجديدة من 4 أحرف أو أرقام على الأقل.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('كلمة السر الجديدة وتأكيدها غير متطابقتين.');
      return;
    }
    setSavingPassword(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('تم تحديث كلمة سر الخزينة بنجاح.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'تعذر تغيير كلمة السر.');
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleZipDownload() {
    setDownloadingZip(true);
    try {
      await downloadProjectZip();
      onNotify('بدأ تحميل ملف المشروع المضغوط (ynova-accounting-app.zip).');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر تحميل ملف ZIP.', 'error');
    } finally {
      setDownloadingZip(false);
    }
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      await onImportJson(text);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر قراءة ملف النسخة الاحتياطية.', 'error');
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          الإعدادات والحماية وتصدير المشروع
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          إدارة بيانات متجرك، تغيير كلمة سر الخزينة، وتحميل الكود المصدري بصيغة ZIP لرفعه على GitHub.
        </p>
      </div>

      {/* GitHub / ZIP Export Card */}
      <section className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تحميل المشروع بصيغة ZIP (جاهز لـ GitHub)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed max-w-xl">
                يحزّم هذا الزر كامل ملفات الكود المصدري وملف <span className="font-mono-num">README.md</span> وقواعد
                الأمان (بدون مجلد <span className="font-mono-num">node_modules</span> أو أي أسرار) في
                ملف واحد جاهز للرفع إلى مستودع GitHub خاص بك.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleZipDownload}
            disabled={downloadingZip}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            {downloadingZip ? 'جارٍ ضغط الملفات...' : 'تحميل ZIP الآن'}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              أوامر الرفع السريعة إلى GitHub:
            </div>
            <pre
              dir="ltr"
              className="p-3 bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded-lg font-mono text-[11px] text-slate-800 dark:text-slate-300 overflow-x-auto leading-relaxed"
            >{`git init
git add .
git commit -m "YNOVA STORE accounting"
git branch -M main
git remote add origin https://github.com/USER/REPO.git
git push -u origin main`}</pre>
          </div>
          <div className="flex flex-col justify-between gap-3">
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                نسخ احتياطية لسجل المحاسبة ({entries.length} عملية):
              </div>
              <p className="leading-relaxed">
                احتفظ بنسخة دورية من عملياتك المالية بصيغة Excel (CSV) أو JSON لتبقى في أمان تام.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportEntriesToCsv(entries)}
                disabled={entries.length === 0}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                تصدير السجل CSV
              </button>
              <button
                type="button"
                onClick={() => exportEntriesToJson(entries)}
                disabled={entries.length === 0}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <FileJson className="w-3.5 h-3.5" />
                نسخة احتياطية JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 rounded-lg transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                استيراد JSON
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Store Settings */}
      <form
        onSubmit={handleProfileSubmit}
        className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              إعدادات المتجر وسعر الصرف
            </h3>
          </div>
          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              زيارة الموقع الأساسي
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="set-business"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              اسم المتجر
            </label>
            <input
              id="set-business"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              maxLength={FIELD_LIMITS.BUSINESS_NAME_MAX}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="set-display-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              اسم المالك
            </label>
            <input
              id="set-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="set-website"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              رابط الموقع الأساسي
            </label>
            <input
              id="set-website"
              type="url"
              dir="ltr"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              maxLength={FIELD_LIMITS.WEBSITE_URL_MAX}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="set-currency"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                عملة العرض
              </label>
              <select
                id="set-currency"
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              >
                <option value="USD">دولار (USD)</option>
                <option value="SYP">ليرة سورية (SYP)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="set-rate"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                سعر الصرف (ل.س/$)
              </label>
              <input
                id="set-rate"
                type="number"
                step="any"
                min="1"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono-num bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 dark:bg-emerald-700 hover:bg-slate-800 dark:hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
          </button>
        </div>
      </form>

      {/* Change Vault Password */}
      <form
        onSubmit={handlePasswordSubmit}
        className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            تغيير كلمة سر الخزينة
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="pwd-current"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              كلمة السر الحالية
            </label>
            <input
              id="pwd-current"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="pwd-new"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              كلمة السر الجديدة
            </label>
            <input
              id="pwd-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="pwd-confirm"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              تأكيد الجديدة
            </label>
            <input
              id="pwd-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="p-3 text-sm text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg"
          >
            {passwordError}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <KeyRound className="w-4 h-4" />
            {savingPassword ? 'جارٍ التحديث...' : 'تحديث كلمة السر'}
          </button>
        </div>
      </form>
    </div>
  );
}
