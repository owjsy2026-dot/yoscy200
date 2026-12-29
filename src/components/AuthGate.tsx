import { useState, type FormEvent } from 'react';
import {
  BarChart3,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { BRAND_IMAGES } from '../lib/brandAssets';

interface AuthGateProps {
  mode: 'setup_password' | 'unlock_password';
  loading: boolean;
  error: string | null;
  onSetupPassword: (password: string) => Promise<void>;
  onUnlockPassword: (password: string) => Promise<void>;
  onResetVault: () => void;
}

export function AuthGate({
  mode,
  loading,
  error,
  onSetupPassword,
  onUnlockPassword,
  onResetVault,
}: AuthGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [emblemFailed, setEmblemFailed] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const displayedError = localError || error;
  const passwordStrength =
    password.length === 0
      ? null
      : password.length < 4
        ? { label: 'قصيرة', width: 'w-1/4', color: 'bg-rose-600' }
        : password.length < 8
          ? { label: 'متوسطة', width: 'w-2/3', color: 'bg-amber-600' }
          : { label: 'قوية', width: 'w-full', color: 'bg-emerald-600' };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);

    if (mode === 'setup_password') {
      if (password.length < 4) {
        setLocalError('يجب أن تتكون كلمة السر من 4 أحرف أو أرقام على الأقل.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('كلمتا السر غير متطابقتين.');
        return;
      }
      await onSetupPassword(password);
      setPassword('');
      setConfirmPassword('');
      return;
    }

    if (!password) {
      setLocalError('يرجى إدخال كلمة سر الخزينة.');
      return;
    }
    await onUnlockPassword(password);
    setPassword('');
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F6F7F9] dark:bg-[#0B0F14]">
      {/* Form Column */}
      <main className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-white dark:bg-[#111820] border-b lg:border-b-0 lg:border-l border-slate-200 dark:border-slate-800">
        {/* Brand mark */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {!emblemFailed ? (
              <img
                src={BRAND_IMAGES.emblem}
                alt="شعار ينوفا ستور"
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-emerald-400 font-display font-bold flex items-center justify-center text-lg">
                Y
              </div>
            )}
            <div>
              <div className="font-display font-bold text-base text-slate-900 dark:text-slate-100 leading-tight">
                YNOVA STORE
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                نظام المحاسبة الخاصة
              </div>
            </div>
          </div>

          <a
            href="https://ynovastore.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            dir="ltr"
          >
            ynovastore.com
          </a>
        </div>

        {/* Center Auth Panel */}
        <div className="w-full max-w-sm mx-auto my-12">
          {mode === 'setup_password' ? (
            <form onSubmit={handleSubmit}>
              <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-5">
                <KeyRound className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">
                أنشئ كلمة سر الخزينة
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                لا حاجة لتسجيل الدخول بحساب Google. اختر كلمة سر خاصة بك لحماية سجلات أرباح ومصاريف
                متجر ينوفا ستور على هذا الجهاز.
              </p>

              <div className="space-y-4 mb-6">
                <div>
                  <label
                    htmlFor="vault-new-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    كلمة السر (4 أحرف أو أرقام على الأقل)
                  </label>
                  <div className="relative">
                    <input
                      id="vault-new-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      autoFocus
                      required
                      placeholder="أدخل كلمة سر خاصة بك"
                      className="w-full px-3.5 py-2.5 pl-10 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordStrength && (
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1 flex-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${passwordStrength.width} ${passwordStrength.color}`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                        {passwordStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="vault-confirm-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    تأكيد كلمة السر
                  </label>
                  <input
                    id="vault-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    placeholder="أعد إدخال كلمة السر"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {displayedError && (
                <div
                  role="alert"
                  className="mb-4 p-3 text-sm text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg"
                >
                  {displayedError}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {loading ? 'جارٍ التشفير والحفظ...' : 'حفظ كلمة السر ودخول اللوحة'}
              </button>

              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                تُحفظ بياناتك محلياً في متصفحك مع إمكانية تصدير نسخة احتياطية JSON أو ملف Excel
                (CSV) في أي وقت.
              </p>
            </form>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center mb-5">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                الخزينة مقفلة
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                أدخل كلمة سر المحاسبة الخاصة بك لفتح سجلات ينوفا ستور.
              </p>

              <div className="mb-5">
                <label
                  htmlFor="vault-unlock-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  كلمة سر الخزينة
                </label>
                <div className="relative">
                  <input
                    id="vault-unlock-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    autoFocus
                    required
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pl-10 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {displayedError && (
                <div
                  role="alert"
                  className="mb-4 p-3 text-sm text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg"
                >
                  {displayedError}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {loading ? 'جارٍ التحقق...' : 'فتح لوحة المحاسبة'}
              </button>

              {!showResetConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="mt-4 w-full text-center text-xs text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
                >
                  نسيت كلمة السر؟ إعادة تعيين الخزينة
                </button>
              ) : (
                <div className="mt-4 p-3.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 space-y-3">
                  <p className="text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                    سيؤدي إعادة التعيين إلى مسح كلمة السر والسجلات المحفوظة في هذا المتصفح لتتمكن من
                    البدء من جديد.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetConfirm(false);
                        setLocalError(null);
                        onResetVault();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      تأكيد المسح والبدء
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer of auth column */}
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
          <span>حماية محلية مشفّرة باستخدام PBKDF2-SHA256</span>
        </div>
      </main>

      {/* Architectural Visual Column */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-slate-950 items-end p-12">
        {!backdropFailed ? (
          <img
            src={BRAND_IMAGES.backdrop}
            alt="واجهة الخزينة المالية الخاصة لمتجر ينوفا ستور"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/25" />
        <div className="relative z-10 w-full max-w-xl">
          <div className="flex items-center justify-between gap-4 mb-5">
            <p className="text-xs font-medium text-emerald-300 tracking-wide">
              الإدارة المالية الخاصة · ينوفا ستور
            </p>
            <a
              href="https://ynovastore.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors"
              dir="ltr"
            >
              ynovastore.com
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <h2 className="text-3xl font-bold text-white leading-snug mb-4 [text-wrap:balance]">
            كل دولار مدفوع وكل ربح صافي في سجل واحد موثوق ومحمي
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-lg mb-8">
            تابع تكاليف شحن الألعاب والبطاقات الرقمية وعمولات الوكلاء والمصاريف التشغيلية بدقة، مع
            تحويل تلقائي بين الدولار والليرة السورية وتصدير فوري للتقارير.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-white/15">
            <div>
              <BarChart3 className="w-4 h-4 text-emerald-400 mb-2" />
              <div className="text-xs font-semibold text-white mb-1">ملخص الأرباح</div>
              <div className="text-[11px] text-slate-400 leading-relaxed">
                مقارنة شهرية بين الإيرادات والمصاريف والهامش الصافي.
              </div>
            </div>
            <div>
              <Wallet className="w-4 h-4 text-emerald-400 mb-2" />
              <div className="text-xs font-semibold text-white mb-1">دولار وليرة سورية</div>
              <div className="text-[11px] text-slate-400 leading-relaxed">
                احتساب فوري حسب سعر الصرف الذي تحدده يدوياً.
              </div>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-emerald-400 mb-2" />
              <div className="text-xs font-semibold text-white mb-1">دخول مباشر بكلمة سر</div>
              <div className="text-[11px] text-slate-400 leading-relaxed">
                يعمل فوراً بدون Google وبحماية محلية مشفّرة.
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
