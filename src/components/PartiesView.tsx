import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { AccountingEntry, CurrencyCode, EntryType } from '../types';
import { formatAmount, formatDateArabic } from '../lib/format';

interface PartiesViewProps {
  entries: AccountingEntry[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onAddEntry: (type?: EntryType) => void;
}

interface PartySummary {
  name: string;
  incomeUsd: number;
  expenseUsd: number;
  pendingUsd: number;
  count: number;
  lastDate: string;
}

export function PartiesView({
  entries,
  displayCurrency,
  exchangeRate,
  onAddEntry,
}: PartiesViewProps) {
  const parties = useMemo<PartySummary[]>(() => {
    const map = new Map<string, PartySummary>();
    for (const e of entries) {
      const name = e.party?.trim() || 'بدون اسم طرف';
      const existing = map.get(name) || {
        name,
        incomeUsd: 0,
        expenseUsd: 0,
        pendingUsd: 0,
        count: 0,
        lastDate: e.date,
      };
      if (e.type === 'income') existing.incomeUsd += e.amountUsd;
      else existing.expenseUsd += e.amountUsd;
      if (e.status === 'pending') existing.pendingUsd += e.amountUsd;
      existing.count += 1;
      if (e.date > existing.lastDate) existing.lastDate = e.date;
      map.set(name, existing);
    }

    return Array.from(map.values()).sort(
      (a, b) => b.incomeUsd + b.expenseUsd - (a.incomeUsd + a.expenseUsd),
    );
  }, [entries]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            كشف الوكلاء والموردين
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تجميع تلقائي للمبالغ المقبوضة والمدفوعة والمعلّقة حسب اسم الطرف المسجّل في العمليات.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {parties.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              عند تسجيل عمليات مع كتابة اسم الوكيل أو المورد في حقل الطرف، ستظهر أرصدتهم هنا تلقائياً.
            </p>
            <button
              type="button"
              onClick={() => onAddEntry('expense')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              تسجيل عملية جديدة
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0B0F14]/50">
                  <th className="py-3 px-5 text-right font-semibold whitespace-nowrap">اسم الطرف</th>
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">العمليات</th>
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">آخر حركة</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">المقبوض منه</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">المدفوع له</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">مبالغ معلّقة</th>
                  <th className="py-3 px-5 text-left font-semibold whitespace-nowrap">الصافي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {parties.map((p) => {
                  const netUsd = p.incomeUsd - p.expenseUsd;
                  return (
                    <tr
                      key={p.name}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-slate-100">
                        {p.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                        {p.count}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateArabic(p.lastDate)}
                      </td>
                      <td className="py-3.5 px-4 text-left font-mono-num text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {formatAmount(p.incomeUsd, displayCurrency, exchangeRate)}
                      </td>
                      <td className="py-3.5 px-4 text-left font-mono-num text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        {formatAmount(p.expenseUsd, displayCurrency, exchangeRate)}
                      </td>
                      <td className="py-3.5 px-4 text-left font-mono-num text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {formatAmount(p.pendingUsd, displayCurrency, exchangeRate)}
                      </td>
                      <td className="py-3.5 px-5 text-left font-mono-num font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatAmount(netUsd, displayCurrency, exchangeRate, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
