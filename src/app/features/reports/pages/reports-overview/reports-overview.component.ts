import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Select } from 'primeng/select';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import type { BranchListRow } from '../../../../core/models/branch-admin.model';
import { EmptyStateComponent } from '../../../../shared/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/page-header/page-header.component';
import { BranchesApiService } from '../../../branches/services/branches-api.service';
import { DASHBOARD_DICTIONARY } from '../../../dashboard/dashboard.dictionary';
import { HOUSEKEEPING_DICTIONARY } from '../../../housekeeping/housekeeping.dictionary';
import { ReportCleaningComponent } from '../../components/report-cleaning/report-cleaning.component';
import { ReportGuestsComponent } from '../../components/report-guests/report-guests.component';
import { ReportMovementsComponent } from '../../components/report-movements/report-movements.component';
import { ReportRoomsComponent } from '../../components/report-rooms/report-rooms.component';
import { ReportOccupancyComponent } from '../../components/report-occupancy/report-occupancy.component';
import { ReportRangeComponent } from '../../components/report-range/report-range.component';
import { ReportSummaryComponent } from '../../components/report-summary/report-summary.component';
import { REPORTS_DICTIONARY } from '../../reports.dictionary';
import { REPORT_PRESETS, exportAs, presetRange, toDateKey, type ExportFormat, type ReportPreset } from '../../reports.util';

type ReportTab = 'summary' | 'checkins' | 'checkouts' | 'cleaning' | 'guests' | 'occupancy' | 'rooms';

const TABS: { key: ReportTab; icon: string }[] = [
  { key: 'summary', icon: 'pi pi-chart-bar' },
  { key: 'checkins', icon: 'pi pi-sign-in' },
  { key: 'checkouts', icon: 'pi pi-sign-out' },
  { key: 'cleaning', icon: 'pi pi-sparkles' },
  { key: 'guests', icon: 'pi pi-users' },
  { key: 'occupancy', icon: 'pi pi-building' },
  { key: 'rooms', icon: 'pi pi-th-large' },
];

/**
 * Reports: pick a branch and a period (today, 7 days, month, year or any start/end date), then switch between
 * the summary, check-ins, check-outs, cleaning, guests and occupancy. Every tab reads the same period, groups the
 * trend by day / week / month to suit its length, and exports what it shows to CSV.
 */
@Component({
  selector: 'app-reports-overview',
  imports: [
    FormsModule,
    Select,
    EmptyStateComponent,
    PageHeaderComponent,
    ReportRangeComponent,
    ReportSummaryComponent,
    ReportMovementsComponent,
    ReportCleaningComponent,
    ReportGuestsComponent,
    ReportOccupancyComponent,
    ReportRoomsComponent,
    RouterLink,
    TranslatePipe,
  ],
  templateUrl: './reports-overview.component.html',
  styleUrl: './reports-overview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsOverviewComponent {
  private readonly branchesApi = inject(BranchesApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly i18n = inject(TranslationService);

  readonly tabs = TABS;
  readonly branches = signal<BranchListRow[]>([]);
  readonly branchId = signal<string | undefined>(undefined);
  /** Which report this page shows — from the URL (/reports/:kind). */
  readonly view = toSignal(
    this.route.paramMap.pipe(map((p) => (TABS.some((t) => t.key === p.get('kind')) ? (p.get('kind') as ReportTab) : null))),
    { initialValue: null as ReportTab | null },
  );
  readonly preset = signal<ReportPreset>(this.initialPreset());
  readonly from = signal<Date>(presetRange(this.initialPreset() === 'custom' ? '7d' : (this.initialPreset() as Exclude<ReportPreset, 'custom'>)).from);
  readonly to = signal<Date>(presetRange(this.initialPreset() === 'custom' ? '7d' : (this.initialPreset() as Exclude<ReportPreset, 'custom'>)).to);

  readonly fromKey = computed(() => toDateKey(this.from()));
  readonly toKey = computed(() => toDateKey(this.to()));
  readonly loaded = signal(false);
  readonly showCharts = signal(false);
  readonly generatedAt = new Date();

  private readonly summaryRep = viewChild(ReportSummaryComponent);
  private readonly movementsRep = viewChild(ReportMovementsComponent);
  private readonly cleaningRep = viewChild(ReportCleaningComponent);
  private readonly guestsRep = viewChild(ReportGuestsComponent);
  private readonly occupancyRep = viewChild(ReportOccupancyComponent);
  private readonly roomsRep = viewChild(ReportRoomsComponent);

  readonly branchName = computed(() => this.branches().find((b) => b._id === this.branchId())?.name ?? '');

  /** Downloads (CSV / Excel) or prints the report currently on screen — every row of it, not just the visible page. */
  download(format: ExportFormat): void {
    const rep = this.summaryRep() ?? this.movementsRep() ?? this.cleaningRep() ?? this.guestsRep() ?? this.occupancyRep() ?? this.roomsRep();
    if (!rep) return;
    const title = this.i18n.t(`rp.tab.${this.view()}`);
    exportAs(
      format,
      {
        title,
        rtl: this.i18n.currentLang() === 'ur',
        lines: [
          `${this.i18n.t('rp.doc.branch')}: ${this.branchName() || '—'}`,
          `${this.i18n.t('rp.doc.period')}: ${this.fromKey()} → ${this.toKey()}`,
          `${this.i18n.t('rp.doc.generated')}: ${new Date().toLocaleString('en-GB')}`,
        ],
      },
      () => rep.export(),
    );
  }

  constructor() {
    this.i18n.register(REPORTS_DICTIONARY);
    if (!TABS.some((x) => x.key === this.route.snapshot.paramMap.get('kind'))) void this.router.navigate(['/reports']);
    // the cleaning tab reuses the housekeeping wording, the others a few dashboard words
    this.i18n.register(HOUSEKEEPING_DICTIONARY);
    this.i18n.register(DASHBOARD_DICTIONARY);
    this.branchesApi.list(1, 100, 'active').subscribe({
      next: ({ items }) => {
        this.branches.set(items);
        this.branchId.set(items[0]?._id);
        this.loaded.set(true);
      },
      error: () => this.loaded.set(true),
    });
  }

  private initialPreset(): ReportPreset {
    const q = this.route.snapshot.queryParamMap.get('preset');
    return q && (REPORT_PRESETS as readonly string[]).includes(q) ? (q as ReportPreset) : '7d';
  }

}
