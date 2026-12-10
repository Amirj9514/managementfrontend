import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { UIChart as Chart } from 'primeng/chart';
import { DatePicker } from 'primeng/datepicker';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import type { TabarakGroup, TabarakReport, TabarakRow } from '../../../../core/models/tabarak.model';
import { EmptyStateComponent } from '../../../../shared/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/page-header/page-header.component';
import { barOptions, downloadCsv } from '../../../reports/reports.util';
import { TabarakApiService } from '../../services/tabarak-api.service';
import { TABARAK_DICTIONARY } from '../../tabarak.dictionary';
import { toDay } from '../tabarak-list/tabarak-list.component';

/** Requests and people served over a period: totals, meal-time / city / day / mohalla breakdowns, and every record. */
@Component({
  selector: 'app-tabarak-report',
  imports: [FormsModule, RouterLink, Button, Chart, DatePicker, Skeleton, TableModule, EmptyStateComponent, PageHeaderComponent, TranslatePipe],
  templateUrl: './tabarak-report.component.html',
  styleUrl: './tabarak-report.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabarakReportComponent {
  private readonly api = inject(TabarakApiService);
  readonly i18n = inject(TranslationService);

  readonly range = signal<Date[] | null>(this.monthRange());
  readonly data = signal<TabarakReport | null>(null);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly slots = ['morning', 'afternoon', 'night'] as const;

  constructor() {
    this.i18n.register(TABARAK_DICTIONARY);
    effect(() => {
      const [from, to] = this.range() ?? [];
      // Wait for a complete range before asking.
      if (from && !to) return;
      untracked(() => this.load(from ? toDay(from) : undefined, to ? toDay(to) : undefined));
    });
  }

  private monthRange(): Date[] {
    const now = new Date();
    return [new Date(now.getFullYear(), now.getMonth(), 1), now];
  }

  setRange(v: Date[] | null): void {
    this.range.set(v);
  }

  preset(kind: 'today' | 'month' | 'week'): void {
    const now = new Date();
    if (kind === 'today') this.range.set([now, now]);
    else if (kind === 'month') this.range.set(this.monthRange());
    else this.range.set([new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6), now]);
  }

  private sub?: { unsubscribe(): void };

  private load(from?: string, to?: string): void {
    this.sub?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    this.sub = this.api.report({ from, to }).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  /** Persons / requests of one group, 0 when the group is absent. */
  groupOf(list: TabarakGroup[] | undefined, key: string): TabarakGroup {
    return list?.find((g) => g.key === key) ?? { key, requests: 0, persons: 0 };
  }

  readonly maxMohalla = computed(() => Math.max(1, ...(this.data()?.byMohalla ?? []).map((g) => g.persons)));

  readonly chartData = computed(() => {
    this.i18n.currentLang();
    const d = this.data();
    if (!d) return { labels: [], datasets: [] };
    return {
      labels: d.byDay.map((g) => g.key),
      datasets: [
        { label: this.i18n.t('tabarak.totalPeople'), data: d.byDay.map((g) => g.persons), backgroundColor: '#0d9488', borderRadius: 5 },
        { label: this.i18n.t('tabarak.totalRequests'), data: d.byDay.map((g) => g.requests), backgroundColor: '#6366f1', borderRadius: 5 },
      ],
    };
  });
  readonly chartOptions = barOptions();

  location(r: TabarakRow): string {
    if (r.origin === 'other') return r.address ?? '';
    return [r.mohalla, r.galiNumber ? `Gali ${r.galiNumber}` : '', r.houseNumber ? `House ${r.houseNumber}` : ''].filter(Boolean).join(' · ');
  }

  export(): void {
    const d = this.data();
    if (!d) return;
    downloadCsv(
      `tabarak-${d.range.from ?? 'all'}_${d.range.to ?? 'all'}.csv`,
      ['Date', 'Time', 'City', 'Receiver', 'Son of', 'People (kus)', 'Phone', 'Mohalla', 'Gali', 'House', 'Address'],
      d.rows.map((r) => [
        r.date.slice(0, 10), r.timeSlot, r.origin, r.recipientName, r.fatherName ?? '', r.persons, r.phone ?? '',
        r.mohalla ?? '', r.galiNumber ?? '', r.houseNumber ?? '', r.address ?? '',
      ]),
    );
  }
}
