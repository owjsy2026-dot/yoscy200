import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { AccountingEntry, CurrencyCode, EntryType, FilterPeriod } from '../types';
import {
  filterEntriesByPeriod,
  formatAmount,
  formatDateArabic,
  formatPercent,
} from '../lib/format';

interface OverviewViewProps {
  entries: AccountingEntry[];
  loading: boolean;
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  period: FilterPeriod;
  darkMode: boolean;
  onPeriodChange: (period: FilterPeriod) => void;
  onAddEntry: (type?: EntryType) => void;
  onEditEntry: (entry: AccountingEntry) => void;
  onOpenLedger: () => void;
}

const PERIOD_OPTIONS: { id: FilterPeriod; label: string }[] = [
  { id: 'this_month', label: 'هذا الشهر' },
  { id: 'last_3_months', label: 'آخر 3 أشهر' },
  { id: 'this_year', label: 'هذه السنة' },
  { id: 'all', label: 'الكل' },
];

export function OverviewView({
  entries,
  loading,
  displayCurrency,
  exchangeRate,
  period,
  darkMode,
  onPeriodChange,
  onAddEntry,
  onEditEntry,
  onOpenLedger,
}: OverviewViewProps) {
  const [breakdownType, setBreakdownType] = useState<EntryType>('expense');

  const filtered = useMemo(() => filterEntriesByPeriod(entries, period), [entries, period]);

  const metrics = useMemo(() => {
    let incomeUsd = 0;
    let expenseUsd = 0;
    let pendingIncomeUsd = 0;
    let pendingExpenseUsd = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const e of filtered) {
      if (e.type === 'income') {
        incomeUsd += e.amountUsd;
        incomeCount += 1;
        if (e.status === 'pending') pendingIncomeUsd += e.amountUsd;
      } else {
        expenseUsd += e.amountUsd;
        expenseCount += 1;
        if (e.status === 'pending') pendingExpenseUsd += e.amountUsd;
      }
    }

    const netUsd = incomeUsd - expenseUsd;
    const margin = incomeUsd > 0 ? (netUsd / incomeUsd) * 100 : 0;

    return {
      incomeUsd,
      expenseUsd,
      netUsd,
      margin,
      pendingIncomeUsd,
      pendingExpenseUsd,
      incomeCount,
      expenseCount,
    };
  }, [filtered]);

  const chartData = useMemo(() => {
    const byMonth = new Map<string, { key: string; label: string; income: number; expense: number; net: number }>();
    const factor = displayCurrency === 'SYP' ? exchangeRate : 1;

    for (const e of filtered) {
      const monthKey = e.date.slice(0, 7); // YYYY-MM
      if (!byMonth.has(monthKey)) {
        const [y, m] = monthKey.split('-').map(Number);
        const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('ar-SY', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        });
        byMonth.set(monthKey, { key: monthKey, label, income: 0, expense: 0, net: 0 });
      }
      const bucket = byMonth.get(monthKey)!;
      const val = Number((e.amountUsd * factor).toFixed(2));
      if (e.type === 'income') bucket.income += val;
      else bucket.expense += val;
      bucket.net = Number((bucket.income - bucket.expense).toFixed(2));
    }

    return Array.from(byMonth.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [filtered, displayCurrency, exchangeRate]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    let grandTotal = 0;

    for (const e of filtered) {
      if (e.type !== breakdownType) continue;
      totals.set(e.category, (totals.get(e.category) || 0) + e.amountUsd);
      grandTotal += e.amountUsd;
    }

    return Array.from(totals.entries())
      .map(([name, amountUsd]) => ({
        name,
        amountUsd,
        share: grandTotal > 0 ? (amountUsd / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.amountUsd - a.amountUsd);
  }, [filtered, breakdownType]);

  const recentEntries = filtered.slice(0, 6);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-xl bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 animate-pulse" />
          <div className="lg:col-span-4 h-80 rounded-xl bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar: Period Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            الملخص المالي والأرباح
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {filtered.length} عملية مسجّلة · سعر الصرف المعتمد:{' '}
            <span className="font-mono-num">1 USD = {exchangeRate.toLocaleString('en-US')} SYP</span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onPeriodChange(opt.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                period === opt.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            <span>إجمالي الإيرادات (الداخل)</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono-num text-emerald-800 dark:text-emerald-400 mb-1">
            {formatAmount(metrics.incomeUsd, displayCurrency, exchangeRate)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {metrics.incomeCount} عملية
            {metrics.pendingIncomeUsd > 0 && (
              <>
                {' · '}معلق: <span className="font-mono-num">{formatAmount(metrics.pendingIncomeUsd, displayCurrency, exchangeRate)}</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            <span>إجمالي المصاريف (المدفوع)</span>
            <ArrowUpRight className="w-4 h-4 text-rose-700 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono-num text-rose-800 dark:text-rose-400 mb-1">
            {formatAmount(metrics.expenseUsd, displayCurrency, exchangeRate)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {metrics.expenseCount} عملية
            {metrics.pendingExpenseUsd > 0 && (
              <>
                {' · '}معلق: <span className="font-mono-num">{formatAmount(metrics.pendingExpenseUsd, displayCurrency, exchangeRate)}</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            <span>صافي الربح</span>
            <span
              className={`text-xs font-semibold ${
                metrics.netUsd > 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : metrics.netUsd < 0
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {metrics.netUsd > 0 ? 'ربح' : metrics.netUsd < 0 ? 'خسارة' : 'متوازن'}
            </span>
          </div>
          <div
            className={`text-2xl font-bold font-mono-num mb-1 ${
              metrics.netUsd > 0
                ? 'text-slate-900 dark:text-slate-100'
                : metrics.netUsd < 0
                  ? 'text-rose-800 dark:text-rose-400'
                  : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatAmount(metrics.netUsd, displayCurrency, exchangeRate, true)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            العملة البديلة:{' '}
            <span className="font-mono-num">
              {formatAmount(
                metrics.netUsd,
                displayCurrency === 'USD' ? 'SYP' : 'USD',
                exchangeRate,
                true,
              )}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            هامش الربح الصافي
          </div>
          <div className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100 mb-1">
            {formatPercent(metrics.margin)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            من إجمالي الإيرادات المسجّلة
          </div>
        </div>
      </div>

      {/* Empty State */}
      {entries.length === 0 ? (
        <div className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
            سجل المحاسبة فارغ حالياً
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
            ابدأ بتسجيل أول دفعة مورد أو أول عملية مبيع وشحن لمتجر ينوفا ستور ليظهر لك صافي الأرباح
            والرسوم البيانية تلقائياً.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onAddEntry('income')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              تسجيل إيراد / ربح
            </button>
            <button
              type="button"
              onClick={() => onAddEntry('expense')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              تسجيل مصروف / دفع
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Charts Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Monthly Cashflow Chart */}
            <section className="lg:col-span-8 bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    مقارنة الإيرادات والمصاريف
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    التوزيع الشهري بالـ {displayCurrency === 'USD' ? 'دولار ($)' : 'ليرة سورية (ل.س)'}
                  </p>
                </div>
              </div>

              <div className="flex-1 min-h-[280px] w-full" dir="ltr">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={darkMode ? '#1E293B' : '#E2E8F0'}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 12 }}
                        axisLine={{ stroke: darkMode ? '#334155' : '#CBD5E1' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={68}
                        tickFormatter={(val: number) =>
                          val >= 1_000_000
                            ? `${(val / 1_000_000).toFixed(1)}M`
                            : val >= 1000
                              ? `${(val / 1000).toFixed(0)}k`
                              : String(val)
                        }
                      />
                      <Tooltip
                        cursor={{ fill: darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                        contentStyle={{
                          backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                          borderColor: darkMode ? '#334155' : '#E2E8F0',
                          borderRadius: '8px',
                          fontSize: '12px',
                          direction: 'rtl',
                          color: darkMode ? '#F1F5F9' : '#0F172A',
                        }}
                        formatter={(value: unknown, name: unknown) => {
                          const num = Number(value) || 0;
                          const label =
                            name === 'income' ? 'الإيرادات' : name === 'expense' ? 'المصاريف' : 'الصافي';
                          const formatted =
                            displayCurrency === 'SYP'
                              ? `${Math.round(num).toLocaleString('en-US')} ل.س`
                              : `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                          return [formatted, label];
                        }}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
                        formatter={(value: string) =>
                          value === 'income' ? 'الإيرادات' : 'المصاريف'
                        }
                      />
                      <Bar dataKey="income" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={42} />
                      <Bar dataKey="expense" fill="#BE123C" radius={[4, 4, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    لا توجد عمليات في الفترة المحددة.
                  </div>
                )}
              </div>
            </section>

            {/* Category Breakdown */}
            <section className="lg:col-span-4 bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  التوزيع حسب الفئة
                </h3>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#0B0F14] rounded-md border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setBreakdownType('expense')}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      breakdownType === 'expense'
                        ? 'bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    مصاريف
                  </button>
                  <button
                    type="button"
                    onClick={() => setBreakdownType('income')}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      breakdownType === 'income'
                        ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    إيرادات
                  </button>
                </div>
              </div>

              {categoryBreakdown.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 py-8">
                  لا توجد {breakdownType === 'income' ? 'إيرادات' : 'مصاريف'} في هذه الفترة.
                </div>
              ) : (
                <div className="space-y-4 mt-1">
                  {categoryBreakdown.map((item) => (
                    <div key={item.name}>
                      <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                          {item.name}
                        </span>
                        <span className="font-mono-num text-slate-900 dark:text-slate-100 shrink-0">
                          {formatAmount(item.amountUsd, displayCurrency, exchangeRate)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            breakdownType === 'income' ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(2, item.share))}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-num text-left">
                        {formatPercent(item.share)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recent Entries Table */}
          <section className="bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                أحدث العمليات
              </h3>
              <button
                type="button"
                onClick={onOpenLedger}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                عرض السجل الكامل ({filtered.length})
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0B0F14]/50">
                    <th className="py-3 px-5 text-right font-semibold whitespace-nowrap">البيان</th>
                    <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">الفئة وطريقة الدفع</th>
                    <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">التاريخ</th>
                    <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">الحالة</th>
                    <th className="py-3 px-5 text-left font-semibold whitespace-nowrap">المبلغ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {recentEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => onEditEntry(entry)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {entry.title}
                        </div>
                        {entry.party && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {entry.party}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {entry.category}
                        <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
                        {entry.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateArabic(entry.date)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            entry.status === 'completed'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {entry.status === 'completed' ? 'مكتمل' : 'معلق'}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-left whitespace-nowrap">
                        <span
                          className={`font-mono-num font-semibold ${
                            entry.type === 'income'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {entry.type === 'income' ? '+' : '-'}
                          {formatAmount(entry.amountUsd, displayCurrency, exchangeRate)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
