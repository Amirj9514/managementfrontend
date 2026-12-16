import { addDaysFromToday, toDateKey } from '../../core/utils/date-key';
import type { ReportGroupBy } from '../../core/models/report.model';

export type ReportPreset = 'today' | '7d' | '30d' | 'month' | 'lastMonth' | 'year' | 'custom';

export const REPORT_PRESETS: readonly ReportPreset[] = ['today', '7d', '30d', 'month', 'lastMonth', 'year', 'custom'];

/** The inclusive day range a preset stands for (local calendar days; the server reads them in the branch's timezone). */
export function presetRange(preset: Exclude<ReportPreset, 'custom'>): { from: Date; to: Date } {
  const today = addDaysFromToday(0);
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case '7d':
      return { from: addDaysFromToday(-6), to: today };
    case '30d':
      return { from: addDaysFromToday(-29), to: today };
    case 'month':
      return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: today };
    case 'lastMonth':
      return { from: new Date(today.getFullYear(), today.getMonth() - 1, 1), to: new Date(today.getFullYear(), today.getMonth(), 0) };
    case 'year':
      return { from: new Date(today.getFullYear(), 0, 1), to: today };
  }
}

export { toDateKey };

/** "17 Nov", "Week of 17 Nov", "Nov 2026" — the label of a chart / table bucket. */
export function bucketLabel(key: string, groupBy: ReportGroupBy, locale: string, weekWord: string): string {
  if (groupBy === 'month') {
    const [y, m] = key.split('-').map(Number);
    return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(y, m - 1, 1));
  }
  const [y, m, d] = key.split('-').map(Number);
  const text = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d));
  return groupBy === 'week' ? `${weekWord} ${text}` : text;
}

export function dateLabel(key: string, locale: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d));
}

/** 85 → "1h 25m", 40 → "40m", null → "—". */
export function minutesText(m: number | null | undefined): string {
  if (m === null || m === undefined) return '—';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

/** Change from the previous period as a whole-number percentage; null when there is nothing to compare with. */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Escapes one CSV cell (quotes, commas, newlines) and neutralises spreadsheet formulas. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export type ExportFormat = 'csv' | 'excel' | 'print';

export interface ExportMeta {
  title: string;
  /** Plain "Label: value" lines printed under the title (branch, period, generated at…). */
  lines: string[];
  rtl?: boolean;
}

interface ExportTable {
  filename: string;
  headers: string[];
  rows: unknown[][];
}

let exportMode: ExportFormat = 'csv';
let exportBuffer: ExportTable[] = [];

/** ISO timestamps become readable "YYYY-MM-DD HH:mm" in every export. */
function plainCell(v: unknown): unknown {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const d = new Date(v);
    if (!isNaN(d.getTime())) {
      const p = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    }
  }
  return v;
}

const esc = (v: unknown): string =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function tablesDocument(meta: ExportMeta, tables: ExportTable[], forPrint: boolean): string {
  const body = tables
    .map((t) => {
      const caption = tables.length > 1 ? `<h2>${esc(t.filename.replace(/\.csv$/, '').replace(/-/g, ' '))}</h2>` : '';
      const head = `<tr>${t.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>`;
      const rows = t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(plainCell(c))}</td>`).join('')}</tr>`).join('');
      return `${caption}<table><thead>${head}</thead><tbody>${rows}</tbody></table><p class="count">${t.rows.length} rows</p>`;
    })
    .join('');
  return `<!doctype html><html dir="${meta.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(meta.title)}</title>
<style>
  body { font: 12px/1.4 Arial, Helvetica, sans-serif; color: #111; margin: 16px; }
  h1 { font-size: 18px; margin: 0 0 4px; } h2 { font-size: 14px; margin: 18px 0 6px; text-transform: capitalize; }
  .meta { margin: 0 0 12px; color: #444; } .meta div { margin: 1px 0; }
  table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #888; padding: 4px 6px; text-align: start; vertical-align: top; }
  th { background: #e8e8e8; } tr:nth-child(even) td { background: #f7f7f7; } .count { color: #555; margin: 4px 0 0; }
  @page { margin: 12mm; } thead { display: table-header-group; } tr { page-break-inside: avoid; }
</style></head><body><h1>${esc(meta.title)}</h1><div class="meta">${meta.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>${body}
${forPrint ? '<script>window.onload = function () { window.print(); };</script>' : ''}</body></html>`;
}

/**
 * Runs a report's export in the chosen format. CSV downloads one file per table; Excel downloads one workbook
 * (an .xls opened by Excel) with every table; Print opens one plain, printable page (use "Save as PDF" there).
 */
export function exportAs(format: ExportFormat, meta: ExportMeta, run: () => void): void {
  if (format === 'csv') {
    run();
    return;
  }
  exportMode = format;
  exportBuffer = [];
  try {
    run();
  } finally {
    exportMode = 'csv';
  }
  const tables = exportBuffer;
  exportBuffer = [];
  if (!tables.length) return;
  if (format === 'excel') {
    const blob = new Blob(['\ufeff' + tablesDocument(meta, tables, false)], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meta.title.replace(/[^\w-]+/g, '-')}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.open();
  w.document.write(tablesDocument(meta, tables, true));
  w.document.close();
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  if (exportMode !== 'csv') {
    exportBuffer.push({ filename, headers, rows });
    return;
  }
  rows = rows.map((r) => r.map(plainCell));
  const csv = [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  // BOM so Excel opens UTF-8 (Urdu names) correctly.
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Chart.js defaults shared by every report chart: quiet grid, integer counts, no legend clutter. */
export function barOptions(stacked = false): Record<string, unknown> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
    scales: {
      x: { stacked, grid: { display: false } },
      y: { stacked, beginAtZero: true, ticks: { precision: 0 }, grid: { color: 'rgba(127,127,127,0.15)' } },
    },
  };
}

export const REPORT_COLORS = {
  checkIns: '#16a34a',
  checkOuts: '#d97706',
  cleaned: '#2563eb',
  requested: '#94a3b8',
  occupancy: '#6366f1',
  guests: '#0891b2',
  newGuests: '#7c3aed',
} as const;
