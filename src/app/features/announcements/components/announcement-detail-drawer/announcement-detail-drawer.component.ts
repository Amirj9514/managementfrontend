import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, model, output } from '@angular/core';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import type { ManagedAnnouncement, MyAnnouncement } from '../../../../core/models/announcement.model';
import { SecureImageComponent } from '../../../../shared/secure-image/secure-image.component';
import { ANNOUNCEMENTS_DICTIONARY } from '../../announcements.dictionary';

/**
 * Full view of one announcement, shared by the feed (what a user sees: read state) and the manage
 * table (what an admin sees: status, audience, read progress, edit / report shortcuts).
 */
@Component({
  selector: 'app-announcement-detail-drawer',
  imports: [DatePipe, Drawer, Button, SecureImageComponent, TranslatePipe],
  templateUrl: './announcement-detail-drawer.component.html',
  styleUrl: './announcement-detail-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnnouncementDetailDrawerComponent {
  readonly i18n = inject(TranslationService);

  readonly visible = model(false);
  readonly announcement = input<MyAnnouncement | ManagedAnnouncement | null>(null);
  readonly edit = output<string>();
  readonly report = output<string>();

  constructor() {
    this.i18n.register(ANNOUNCEMENTS_DICTIONARY);
  }

  /** Admin rows carry status + audience stats; the user feed carries the user's own read state. */
  readonly managed = computed<ManagedAnnouncement | null>(() => {
    const a = this.announcement();
    return a && 'status' in a ? a : null;
  });
  readonly mine = computed<MyAnnouncement | null>(() => {
    const a = this.announcement();
    return a && 'viewed' in a ? a : null;
  });
  readonly pct = computed(() => {
    const m = this.managed();
    return m && m.targetCount ? Math.round((m.viewedCount / m.targetCount) * 100) : 0;
  });
}
