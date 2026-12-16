import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import { AuthService } from '../../../../core/services/auth.service';
import { PageHeaderComponent } from '../../../../shared/page-header/page-header.component';
import { TABARAK_DICTIONARY } from '../../../tabarak/tabarak.dictionary';
import { REPORTS_DICTIONARY } from '../../reports.dictionary';

interface ReportCard {
  key: string;
  link: string;
  icon: string;
  tone: string;
  permission: string;
}

const CARDS: ReportCard[] = [
  { key: 'summary', link: '/reports/summary', icon: 'pi pi-chart-bar', tone: 'indigo', permission: 'reports.view' },
  { key: 'checkins', link: '/reports/checkins', icon: 'pi pi-sign-in', tone: 'green', permission: 'reports.view' },
  { key: 'checkouts', link: '/reports/checkouts', icon: 'pi pi-sign-out', tone: 'amber', permission: 'reports.view' },
  { key: 'occupancy', link: '/reports/occupancy', icon: 'pi pi-building', tone: 'blue', permission: 'reports.view' },
  { key: 'rooms', link: '/reports/rooms', icon: 'pi pi-th-large', tone: 'teal', permission: 'reports.view' },
  { key: 'guests', link: '/reports/guests', icon: 'pi pi-users', tone: 'violet', permission: 'reports.view' },
  { key: 'cleaning', link: '/reports/cleaning', icon: 'pi pi-sparkles', tone: 'slate', permission: 'reports.view' },
  { key: 'tabarak', link: '/tabarak/report', icon: 'pi pi-heart', tone: 'rose', permission: 'tabarak.report' },
];

/** Reports hub: every report is its own page, opened from a card here. */
@Component({
  selector: 'app-reports-hub',
  imports: [RouterLink, PageHeaderComponent, TranslatePipe],
  templateUrl: './reports-hub.component.html',
  styleUrl: './reports-hub.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsHubComponent {
  private readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);

  readonly cards = computed(() => CARDS.filter((c) => this.auth.can(c.permission)));

  constructor() {
    this.i18n.register(REPORTS_DICTIONARY);
    this.i18n.register(TABARAK_DICTIONARY);
  }
}
