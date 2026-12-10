import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import { ANNOUNCEMENT_CREATE_PERMISSION, ANNOUNCEMENT_PRIORITY_ICON, type MyAnnouncement } from '../../../../core/models/announcement.model';
import { AnnouncementNotifierService } from '../../../../core/services/announcement-notifier.service';
import { AuthService } from '../../../../core/services/auth.service';
import { EmptyStateComponent } from '../../../../shared/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/page-header/page-header.component';
import { SecureImageComponent } from '../../../../shared/secure-image/secure-image.component';
import { ANNOUNCEMENTS_DICTIONARY } from '../../announcements.dictionary';
import { AnnouncementDetailDrawerComponent } from '../../components/announcement-detail-drawer/announcement-detail-drawer.component';

type FeedTab = 'all' | 'unread';

/** Everyone's announcement feed. Opening an announcement marks it as read (and is what admins' reports count). */
@Component({
  selector: 'app-announcements-feed',
  imports: [
    DatePipe,
    FormsModule,
    Button,
    SelectButton,
    Skeleton,
    PageHeaderComponent,
    EmptyStateComponent,
    AnnouncementDetailDrawerComponent,
    SecureImageComponent,
    TranslatePipe,
  ],
  templateUrl: './announcements-feed.component.html',
  styleUrl: './announcements-feed.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnnouncementsFeedComponent {
  readonly notifier = inject(AnnouncementNotifierService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly i18n = inject(TranslationService);

  readonly isAdmin = computed(() => this.auth.can(ANNOUNCEMENT_CREATE_PERMISSION));
  readonly tab = signal<FeedTab>('all');
  readonly tabOptions = computed(() => [
    { label: this.i18n.t('announcements.tab.all'), value: 'all' as FeedTab },
    { label: `${this.i18n.t('announcements.tab.unread')} (${this.notifier.unreadCount()})`, value: 'unread' as FeedTab },
  ]);
  readonly shown = computed(() => (this.tab() === 'unread' ? this.notifier.unread() : this.notifier.items()));
  readonly skeletons = [1, 2, 3];
  readonly icons = ANNOUNCEMENT_PRIORITY_ICON;

  /** The announcement open in the detail drawer — looked up live so its read state updates in place. */
  readonly selectedId = signal<string | null>(null);
  readonly detailOpen = signal(false);
  readonly selected = computed<MyAnnouncement | null>(
    () => this.notifier.items().find((a) => a._id === this.selectedId()) ?? null,
  );

  constructor() {
    this.i18n.register(ANNOUNCEMENTS_DICTIONARY);
    this.notifier.refresh();
  }

  onTab(tab: FeedTab | null): void {
    if (tab) this.tab.set(tab);
  }

  /** Opening an announcement is the "I read this" signal: it records the view for the admin report. */
  open(a: MyAnnouncement): void {
    this.selectedId.set(a._id);
    this.detailOpen.set(true);
    this.notifier.markViewed([a._id]);
  }

  excerpt(a: MyAnnouncement): string {
    const flat = a.body.replace(/s+/g, ' ').trim();
    return flat.length > 220 ? `${flat.slice(0, 220).trimEnd()}…` : flat;
  }

  goManage(): void {
    void this.router.navigate(['/announcements/manage']);
  }

  goNew(): void {
    void this.router.navigate(['/announcements/new']);
  }
}
