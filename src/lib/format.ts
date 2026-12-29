import { AccountingEntry, CurrencyCode, FilterPeriod } from '../types';

export function formatAmount(
  amountUsd: number,
  displayCurrency: CurrencyCode,
  exchangeRate: number,
  showSign = false,
): string {
  const value = displayCurrency === 'SYP' ? amountUsd * exchangeRate : amountUsd;
  const abs = Math.abs(value);
  const formatted =
    displayCurrency === 'SYP'
      ? Math.round(abs).toLocaleString('en-US')
      : abs.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });

  const sign = value < 0 ? '-' : showSign && value > 0 ? '+' : '';
  return displayCurrency === 'SYP' ? `${sign}${formatted} ل.س` : `${sign}$${formatted}`;
}

export function formatOriginalAmount(amount: number, currency: CurrencyCode): string {
  const formatted =
    currency === 'SYP'
      ? Math.round(amount).toLocaleString('en-US')
      : amount.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  return currency === 'SYP' ? `${formatted} ل.س` : `$${formatted}`;
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value >= 0 ? '' : '-'}${Math.abs(value).toFixed(1)}%`;
}

export function formatDateArabic(dateStr: string): string {
  if (!dateStr || dateStr.length !== 10) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('ar-SY', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function filterEntriesByPeriod(
  entries: AccountingEntry[],
  period: FilterPeriod,
): AccountingEntry[] {
  if (period === 'all') return entries;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  let cutoffDate = '';
  if (period === 'this_month') {
    cutoffDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  } else if (period === 'last_3_months') {
    const d = new Date(year, month - 2, 1);
    cutoffDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  } else {
    cutoffDate = `${year}-01-01`;
  }

  return entries.filter((entry) => entry.date >= cutoffDate);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportEntriesToCsv(entries: AccountingEntry[]): void {
  const headers = [
    'التاريخ',
    'النوع',
    'البيان',
    'الفئة',
    'الطرف (عميل/وكيل/مورد)',
    'طريقة الدفع',
    'المبلغ الأصلي',
    'العملة',
    'سعر الصرف',
    'المكافئ بالدولار',
    'الحالة',
    'ملاحظات',
  ];

  const rows = entries.map((e) => [
    escapeCsvCell(e.date),
    escapeCsvCell(e.type === 'income' ? 'إيراد / ربح' : 'مصروف / دفع'),
    escapeCsvCell(e.title),
    escapeCsvCell(e.category),
    escapeCsvCell(e.party || ''),
    escapeCsvCell(e.paymentMethod),
    escapeCsvCell(e.amount),
    escapeCsvCell(e.currency),
    escapeCsvCell(e.exchangeRate),
    escapeCsvCell(e.amountUsd.toFixed(2)),
    escapeCsvCell(e.status === 'completed' ? 'مكتمل' : 'معلق'),
    escapeCsvCell(e.notes || ''),
  ]);

  // UTF-8 BOM ensures Excel opens Arabic characters cleanly.
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ynova-accounting-${todayIsoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportEntriesToJson(entries: AccountingEntry[]): void {
  const payload = {
    app: 'YNOVA STORE Accounting',
    website: 'https://ynovastore.com/',
    exportedAt: new Date().toISOString(),
    count: entries.length,
    entries: entries.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ynova-accounting-backup-${todayIsoDate()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function downloadProjectZip(): Promise<void> {
  const response = await fetch('/api/export-zip');
  if (!response.ok) {
    throw new Error('تعذر تحميل ملف المشروع المضغوط. حاول مرة أخرى.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ynova-accounting-app.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
