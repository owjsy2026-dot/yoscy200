import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  AccountingEntry,
  CurrencyCode,
  EntryInput,
  EntryStatus,
  EntryType,
  EXPENSE_CATEGORIES,
  FIELD_LIMITS,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../types';
import { formatAmount, todayIsoDate } from '../lib/format';
import { computeAmountUsd } from '../lib/firestoreService';

interface EntryModalProps {
  open: boolean;
  editingEntry: AccountingEntry | null;
  defaultType?: EntryType;
  defaultExchangeRate: number;
  defaultCurrency: CurrencyCode;
  saving: boolean;
  onClose: () => void;
  onSave: (input: EntryInput, existingId?: string) => Promise<void>;
}

export function EntryModal({
  open,
  editingEntry,
  defaultType = 'income',
  defaultExchangeRate,
  defaultCurrency,
  saving,
  onClose,
  onSave,
}: EntryModalProps) {
  const [type, setType] = useState<EntryType>(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [exchangeRate, setExchangeRate] = useState(String(defaultExchangeRate));
  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [party, setParty] = useState('');
  const [status, setStatus] = useState<EntryStatus>('completed');
  const [date, setDate] = useState(todayIsoDate());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEntry) {
      setType(editingEntry.type);
      setTitle(editingEntry.title);
      setAmount(String(editingEntry.amount));
      setCurrency(editingEntry.currency);
      setExchangeRate(String(editingEntry.exchangeRate));
      setCategory(editingEntry.category);
      setPaymentMethod(editingEntry.paymentMethod);
      setParty(editingEntry.party || '');
      setStatus(editingEntry.status);
      setDate(editingEntry.date);
      setNotes(editingEntry.notes || '');
    } else {
      const initialCategories =
        defaultType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      setType(defaultType);
      setTitle('');
      setAmount('');
      setCurrency(defaultCurrency);
      setExchangeRate(String(defaultExchangeRate));
      setCategory(initialCategories[0]);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setParty('');
      setStatus('completed');
      setDate(todayIsoDate());
      setNotes('');
    }
  }, [open, editingEntry, defaultType, defaultExchangeRate, defaultCurrency]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const numericAmount = Number(amount);
  const numericRate = Number(exchangeRate) || defaultExchangeRate;
  const previewUsd =
    Number.isFinite(numericAmount) && numericAmount > 0 && numericRate > 0
      ? computeAmountUsd(numericAmount, currency, numericRate)
      : 0;

  function handleTypeSwitch(next: EntryType) {
    setType(next);
    const list = next === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!(list as readonly string[]).includes(category)) {
      setCategory(list[0]);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('يرجى إدخال بيان العملية.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من الصفر.');
      return;
    }
    if (!Number.isFinite(numericRate) || numericRate <= 0) {
      setError('يرجى إدخال سعر صرف صحيح.');
      return;
    }

    try {
      await onSave(
        {
          type,
          title: title.trim(),
          amount: numericAmount,
          currency,
          exchangeRate: numericRate,
          category,
          paymentMethod,
          party: party.trim(),
          status,
          date,
          notes: notes.trim(),
        },
        editingEntry?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ العملية.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingEntry ? 'تعديل قيد مالي' : 'إضافة قيد مالي جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#0B0F14] rounded-lg border border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                type === 'income'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              إيراد / ربح (داخل)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-rose-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              مصروف / دفع (خارج)
            </button>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="entry-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              البيان / الوصف
            </label>
            <input
              id="entry-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={FIELD_LIMITS.TITLE_MAX}
              required
              placeholder={
                type === 'income'
                  ? 'مثال: شحن رصيد وكيل دمشق — باقة ببجي'
                  : 'مثال: دفعة شراء أكواد بطاقات من المورد'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none"
            />
          </div>

          {/* Amount + Currency + Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label
                htmlFor="entry-amount"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                المبلغ
              </label>
              <input
                id="entry-amount"
                type="number"
                step="any"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="entry-currency"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                العملة
              </label>
              <select
                id="entry-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              >
                <option value="USD">دولار (USD)</option>
                <option value="SYP">ليرة سورية (SYP)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="entry-rate"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                سعر الصرف (ل.س / $)
              </label>
              <input
                id="entry-rate"
                type="number"
                step="any"
                min="1"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none"
              />
            </div>
          </div>

          {previewUsd > 0 && (
            <div className="flex items-center justify-between text-xs px-3.5 py-2 bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-400">
              <span>المكافئ المحسوب في التقارير:</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                {formatAmount(previewUsd, 'USD', numericRate)}
                {' · '}
                {formatAmount(previewUsd, 'SYP', numericRate)}
              </span>
            </div>
          )}

          {/* Category + Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="entry-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                الفئة
              </label>
              <select
                id="entry-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {!(categories as readonly string[]).includes(category) && (
                  <option value={category}>{category}</option>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="entry-payment"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                طريقة الدفع
              </label>
              <select
                id="entry-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
                {!(PAYMENT_METHODS as readonly string[]).includes(paymentMethod) && (
                  <option value={paymentMethod}>{paymentMethod}</option>
                )}
              </select>
            </div>
          </div>

          {/* Party + Date + Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label
                htmlFor="entry-party"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                الطرف (اختياري)
              </label>
              <input
                id="entry-party"
                type="text"
                value={party}
                onChange={(e) => setParty(e.target.value)}
                maxLength={FIELD_LIMITS.PARTY_MAX}
                placeholder="اسم وكيل أو مورد"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="entry-date"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                التاريخ
              </label>
              <input
                id="entry-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2.5 text-sm font-mono-num bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="entry-status"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                الحالة
              </label>
              <select
                id="entry-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EntryStatus)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
              >
                <option value="completed">مكتمل / مدفوع</option>
                <option value="pending">معلق / آجل</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="entry-notes"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              id="entry-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              placeholder="رقم مرجع الحوالة أو تفاصيل الطلب..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:bg-white dark:focus:bg-[#0B0F14] focus:outline-none resize-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 text-sm text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {saving ? 'جارٍ الحفظ...' : editingEntry ? 'حفظ التعديلات' : 'إضافة العملية'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
