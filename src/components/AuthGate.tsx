import { useState, type FormEvent } from 'react';
import { type User } from 'firebase/auth';
import { Eye, EyeOff, KeyRound, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { BRAND_IMAGES } from '../types';

interface AuthGateProps {
  mode: 'sign_in' | 'setup_password' | 'unlock_password';
  user: User | null;
  loading: boolean;
  error: string | null;
  onGoogleSignIn: () => Promise<void>;
  onSetupPassword: (password: string) => Promise<void>;
  onUnlockPassword: (password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AuthGate({
  mode,
  user,
  loading,
  error,
  onGoogleSignIn,
  onSetupPassword,
  onUnlockPassword,
  onSignOut,
}: AuthGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [emblemFailed, setEmblemFailed] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const displayedError = localError || error;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);

    if (mode === 'setup_password') {
      if (password.length < 6) {
        setLocalError('يجب أن تتكون كلمة السر من 6 أحرف أو أرقام على الأقل.');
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

    if (mode === 'unlock_password') {
      if (!password) {
        setLocalError('يرجى إدخال كلمة سر الخزينة.');
        return;
      }
      await onUnlockPassword(password);
      setPassword('');
    }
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
          {mode === 'sign_in' && (
            <div>
              <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-5">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">
                دخول آمن إلى لوحة المحاسبة
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
                سجّل الدخول بحسابك لحفظ بيانات أرباح ومصاريف متجر ينوفا ستور بأمان في السحابة، ثم قم
                بتفعيل كلمة سر الخزينة الخاصة بك.
              </p>

              {displayedError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 text-sm text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg"
                >
                  {displayedError}
                </div>
              )}

              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4 shrink-0" />
                {loading ? 'جارٍ التحقق...' : 'تسجيل الدخول بحساب Google'}
              </button>

              <p className="mt-5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                البيانات المالية معزولة تماماً ومربوطة بحسابك فقط، ولا يمكن لأي مستخدم آخر الاطلاع
                عليها.
              </p>
            </div>
          )}

          {mode === 'setup_password' && (
            <form onSubmit={handleSubmit}>
              <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-5">
                <KeyRound className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                تعيين كلمة سر الخزينة
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                أنشئ كلمة سر إضافية خاصة بك لقفل لوحة المحاسبة. تُحفظ مشفّرة بالكامل ولا يمكن استعادتها
                إلا من قبلك.
              </p>

              <div className="space-y-4 mb-6">
                <div>
                  <label
                    htmlFor="vault-new-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    كلمة السر الجديدة (6 أحرف على الأقل)
                  </label>
                  <div className="relative">
                    <input
                      id="vault-new-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                      placeholder="أدخل كلمة سر قوية"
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
                {loading ? 'جارٍ التشفير والحفظ...' : 'حفظ كلمة السر والدخول'}
              </button>
            </form>
          )}

          {mode === 'unlock_password' && (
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
            </form>
          )}
        </div>

        {/* Footer of auth column */}
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
          {user ? (
            <>
              <span className="truncate max-w-[210px]" dir="ltr">
                {user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                تسجيل خروج
              </button>
            </>
          ) : (
            <span>حماية مشفّرة باستخدام PBKDF2-SHA256</span>
          )}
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
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-medium text-emerald-300 mb-3 tracking-wide">
            الإدارة المالية الخاصة · ينوفا ستور
          </p>
          <h2 className="text-3xl font-bold text-white leading-snug mb-4 [text-wrap:balance]">
            كل دولار مدفوع وكل ربح صافي في سجل واحد موثوق ومحمي
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
            تابع تكاليف شحن الألعاب والبطاقات الرقمية وعمولات الوكلاء والمصاريف التشغيلية بدقة، مع
            تحويل تلقائي بين الدولار والليرة السورية وتصدير فوري للتقارير.
          </p>
        </div>
      </aside>
    </div>
  );
}
