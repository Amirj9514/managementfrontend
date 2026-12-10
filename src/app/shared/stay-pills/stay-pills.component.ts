import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { BOOKINGS_DICTIONARY } from '../../features/bookings/bookings.dictionary';

/**
 * Small coloured pills for how a stay is set up: "Family" (a family stay) and "Partial" (the guests share
 * a room with others instead of taking it whole). Used on the check-ins board, bookings list and room cards.
 */
@Component({
  selector: 'app-stay-pills',
  imports: [TranslatePipe],
  template: `
    @if (family()) {
      <span class="pill pill--family"><i class="pi pi-users"></i> {{ 'bookings.pill.family' | translate }}</span>
    }
    @if (partial()) {
      <span class="pill pill--partial"><i class="pi pi-clone"></i> {{ 'bookings.pill.partial' | translate }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 0.3rem;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.12rem 0.55rem;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 700;
      white-space: nowrap;
      line-height: 1.4;
    }
    .pill i {
      font-size: 0.65rem;
    }
    .pill--family {
      color: #6d28d9;
      background: color-mix(in srgb, #7c3aed 14%, transparent);
    }
    .pill--partial {
      color: #0e7490;
      background: color-mix(in srgb, #06b6d4 16%, transparent);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StayPillsComponent {
  readonly family = input<boolean | null | undefined>(false);
  readonly partial = input<boolean | null | undefined>(false);

  constructor() {
    inject(TranslationService).register(BOOKINGS_DICTIONARY);
  }
}
