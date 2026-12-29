import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileJson,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AccountingEntry, CurrencyCode, EntryStatus, EntryType } from '../types';
import {
  exportEntriesToCsv,
  exportEntriesToJson,
  formatAmount,
  formatDateArabic,
  formatOriginalAmount,
} from '../lib/format';

interface LedgerViewProps {
  entries: AccountingEntry[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onAddEntry: (type?: EntryType) => void;
  onEditEntry: (entry: AccountingEntry) => void;
  onToggleStatus: (entry: AccountingEntry, next: EntryStatus) => void;
  onDeleteEntry: (entry: AccountingEntry) => void;
}

export function LedgerView({
  entries,
  displayCurrency,
  exchangeRate,
  onAddEntry,
  onEditEntry,
  onToggleStatus,
  onDeleteEntry,
}: LedgerViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | EntryType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | EntryStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => set.add(e.category));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (q) {
        const hay = `${e.title} ${e.party} ${e.category} ${e.paymentMethod} ${e.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, search, typeFilter, statusFilter, categoryFilter]);

  const summary = useMemo(() => {
    let incomeUsd = 0;
    let expenseUsd = 0;
    for (const e of filtered) {
      if (e.type === 'income') incomeUsd += e.amountUsd;
      else expenseUsd += e.amountUsd;
    }
    return { incomeUsd, expenseUsd, netUsd: incomeUsd - expenseUsd };
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            سجل القيود والعمليات
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {filtered.length} من أصل {entries.length} عملية
            {' · '}الإيرادات:{' '}
            <span className="font-mono-num text-emerald-700 dark:text-emerald-400 font-medium">
              {formatAmount(summary.incomeUsd, displayCurrency, exchangeRate)}
            </span>
            {' · '}المصاريف:{' '}
            <span className="font-mono-num text-rose-700 dark:text-rose-400 font-medium">
              {formatAmount(summary.expenseUsd, displayCurrency, exchangeRate)}
            </span>
            {' · '}الصافي:{' '}
            <span className="font-mono-num text-slate-900 dark:text-slate-100 font-semibold">
              {formatAmount(summary.netUsd, displayCurrency, exchangeRate, true)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportEntriesToCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            تصدير CSV
          </button>
          <button
            type="button"
            onClick={() => exportEntriesToJson(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            نسخة JSON
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالبيان، اسم الوكيل أو المورد، الملاحظات..."
            className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded-lg">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'income', label: 'إيرادات' },
              { id: 'expense', label: 'مصاريف' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                typeFilter === item.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | EntryStatus)}
          aria-label="تصفية حسب الحالة"
          className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 focus:border-emerald-700 focus:outline-none"
        >
          <option value="all">جميع الحالات</option>
          <option value="completed">مكتمل / مدفوع</option>
          <option value="pending">معلق / آجل</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="تصفية حسب الفئة"
          className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 focus:border-emerald-700 focus:outline-none"
        >
          <option value="all">جميع الفئات</option>
          {uniqueCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              {entries.length === 0
                ? 'لا توجد عمليات مسجلة بعد.'
                : 'لا توجد عمليات تطابق شروط البحث الحالية.'}
            </p>
            {entries.length === 0 && (
              <button
                type="button"
                onClick={() => onAddEntry('income')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                إضافة قيد جديد
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0B0F14]/50">
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">التاريخ</th>
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">البيان والطرف</th>
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">الفئة والدفع</th>
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">الحالة</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">المبلغ الأصلي</th>
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">
                    المكافئ ({displayCurrency})
                  </th>
                  <th className="py-3 px-4 text-center font-semibold whitespace-nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                  >
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      <div>{formatDateArabic(entry.date)}</div>
                      <div className="font-mono-num text-[11px] text-slate-400 mt-0.5">
                        {entry.date}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {entry.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {entry.type === 'income' ? 'إيراد' : 'مصروف'}
                        {entry.party && (
                          <>
                            <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
                            {entry.party}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      <div>{entry.category}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{entry.paymentMethod}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleStatus(
                            entry,
                            entry.status === 'completed' ? 'pending' : 'completed',
                          )
                        }
                        title="تبديل الحالة"
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80 whitespace-nowrap ${
                          entry.status === 'completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {entry.status === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {entry.status === 'completed' ? 'مكتمل' : 'معلق'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap text-xs font-mono-num text-slate-600 dark:text-slate-400">
                      {formatOriginalAmount(entry.amount, entry.currency)}
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap">
                      <span
                        className={`font-mono-num font-semibold text-sm ${
                          entry.type === 'income'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {entry.type === 'income' ? '+' : '-'}
                        {formatAmount(entry.amountUsd, displayCurrency, exchangeRate)}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditEntry(entry)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          aria-label="تعديل العملية"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry)}
                          className="p-1.5 text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          aria-label="حذف العملية"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
