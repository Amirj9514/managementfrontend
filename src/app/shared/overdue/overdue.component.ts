import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslationService } from '../../core/i18n/translation.service';
import { CHECKOUT_DICTIONARY } from '../../features/checkout/checkout.dictionary';

/**
 * Flags a stay that is still checked in after its expected check-out. `badge` is a compact red pill for lists
 * ("Overdue · 2 days 3 hours"); `notice` is a full sentence for detail views saying when it was due and what to do.
 */
@Component({
  selector: 'app-overdue',
  template: `
    @if (info(); as o) {
      @if (variant() === 'badge') {
        <span class="od-badge" [attr.title]="o.dueText" role="status"><i class="pi pi-exclamation-circle"></i> {{ o.badge }}</span>
      } @else {
        <div class="od-notice" role="alert">
          <i class="pi pi-exclamation-triangle"></i>
          <div>
            <strong>{{ o.title }}</strong>
            <span>{{ o.detail }}</span>
          </div>
        </div>
      }
    }
  `,
  styles: `
    :host { display: contents; }
    .od-badge {
      display: inline-flex; align-items: center; gap: 0.3rem; width: fit-content; padding: 0.1rem 0.55rem;
      font-size: 0.76rem; font-weight: 700; white-space: nowrap; color: #b91c1c; background: #fee2e2; border: 1px solid #fca5a5; border-radius: 999px;
    }
    .od-notice {
      display: flex; align-items: flex-start; gap: 0.7rem; margin: 0.5rem 0; padding: 0.65rem 0.85rem;
      color: #7f1d1d; background: #fef2f2; border: 1px solid #fca5a5; border-inline-start: 4px solid #dc2626; border-radius: 6px;
      > i { margin-top: 0.15rem; color: #dc2626; }
      div { display: flex; flex-direction: column; gap: 0.1rem; line-height: 1.4; }
      strong { font-size: 0.92rem; }
      span { font-size: 0.85rem; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverdueComponent {
  private readonly i18n = inject(TranslationService);

  /** Only a checked-in stay can be overdue. */
  readonly status = input<string | null | undefined>();
  readonly due = input<string | Date | null | undefined>();
  readonly variant = input<'badge' | 'notice'>('badge');

  constructor() {
    this.i18n.register(CHECKOUT_DICTIONARY);
  }

  readonly info = computed(() => {
    this.i18n.currentLang();
    const due = this.due();
    if (this.status() !== 'checked_in' || !due) return null;
    const dueAt = new Date(due);
    const ms = Date.now() - dueAt.getTime();
    if (isNaN(ms) || ms <= 0) return null;
    const time = this.duration(ms);
    const dueText = dueAt.toLocaleString(this.i18n.currentLang() === 'ur' ? 'ur-PK' : 'en-GB', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
    return {
      badge: this.i18n.t('checkout.overdueBy', { time: time }),
      title: this.i18n.t('checkout.overdueTitle'),
      detail: this.i18n.t('checkout.overdueDetail', { date: dueText, time }),
      dueText: this.i18n.t('checkout.wasDue', { date: dueText }),
    };
  });

  /** "2 days 3 hours", "5 hours 10 minutes" or "20 minutes" — never more than two units. */
  private duration(ms: number): string {
    const mins = Math.floor(ms / 60000);
    const d = Math.floor(mins / 1440);
    const h = Math.floor((mins % 1440) / 60);
    const m = mins % 60;
    const unit = (n: number, one: string, many: string) => this.i18n.t(n === 1 ? one : many, { n });
    const parts: string[] = [];
    if (d) parts.push(unit(d, 'checkout.time.day', 'checkout.time.days'));
    if (h && parts.length < 2) parts.push(unit(h, 'checkout.time.hour', 'checkout.time.hours'));
    if (m && !d && parts.length < 2) parts.push(unit(m, 'checkout.time.minute', 'checkout.time.minutes'));
    return parts.join(' ') || unit(1, 'checkout.time.minute', 'checkout.time.minutes');
  }
}
