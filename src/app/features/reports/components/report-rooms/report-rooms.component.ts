import { ChangeDetectionStrategy, Component, computed, inject, input, signal, effect, untracked } from '@angular/core';
import { Button } from 'primeng/button';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import type { PrivateRoomRow } from '../../../../core/models/unit-admin.model';
import { EmptyStateComponent } from '../../../../shared/empty-state/empty-state.component';
import { RoomsApiService } from '../../../rooms/services/rooms-api.service';
import { ROOMS_DICTIONARY } from '../../../rooms/rooms.dictionary';
import { downloadCsv } from '../../reports.util';

type RoomState = 'available' | 'occupied' | 'partial' | 'cleaning' | 'maintenance';

/** Right-now snapshot of the branch's rooms (not tied to the period): status counts and the rooms that need attention. */
@Component({
  selector: 'app-report-rooms',
  imports: [Button, Skeleton, TableModule, EmptyStateComponent, TranslatePipe],
  templateUrl: './report-rooms.component.html',
  styleUrl: './report-rooms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportRoomsComponent {
  private readonly api = inject(RoomsApiService);
  readonly i18n = inject(TranslationService);

  readonly branchId = input.required<string>();
  readonly rooms = signal<PrivateRoomRow[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly states: RoomState[] = ['available', 'occupied', 'partial', 'cleaning', 'maintenance'];

  constructor() {
    this.i18n.register(ROOMS_DICTIONARY);
    effect(() => {
      const branchId = this.branchId();
      untracked(() => void this.load(branchId));
    });
  }

  private async load(branchId: string): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const all: PrivateRoomRow[] = [];
      for (let page = 1; ; page++) {
        const res = await new Promise<{ items: PrivateRoomRow[]; pagination: { totalPages: number } }>((resolve, reject) =>
          this.api.list({ branchId }, page, 100).subscribe({ next: resolve, error: reject }),
        );
        all.push(...res.items);
        if (page >= res.pagination.totalPages) break;
      }
      if (branchId === this.branchId()) this.rooms.set(all);
    } catch {
      this.failed.set(true);
    }
    this.loading.set(false);
  }

  stateOf(r: PrivateRoomRow): RoomState {
    if (r.partiallyOccupied) return 'partial';
    return r.status as RoomState;
  }

  readonly counts = computed(() => {
    const c: Record<RoomState, number> = { available: 0, occupied: 0, partial: 0, cleaning: 0, maintenance: 0 };
    for (const r of this.rooms()) c[this.stateOf(r)]++;
    return c;
  });
  readonly total = computed(() => this.rooms().length);
  readonly capacityTotal = computed(() => this.rooms().reduce((n, r) => n + (r.capacity?.total ?? 0), 0));
  readonly guestsIn = computed(() => this.rooms().reduce((n, r) => n + (r.sharedGuests ?? 0), 0));
  readonly usedPct = computed(() => {
    const t = this.total();
    const c = this.counts();
    return t ? Math.round(((c.occupied + c.partial) / t) * 100) : 0;
  });
  /** Everything that isn't simply available, so staff can see what is tying rooms up. */
  readonly attention = computed(() =>
    this.rooms()
      .filter((r) => this.stateOf(r) !== 'available')
      .sort((a, b) => this.states.indexOf(this.stateOf(a)) - this.states.indexOf(this.stateOf(b)) || a.code.localeCompare(b.code, undefined, { numeric: true })),
  );

  pct(n: number): number {
    return this.total() ? Math.round((n / this.total()) * 100) : 0;
  }

  statusLabel(s: RoomState): string {
    return s === 'partial' ? 'rooms.statusPartial' : `status.${s}`;
  }

  export(): void {
    downloadCsv(
      'rooms-status.csv',
      ['Room', 'Status', 'Capacity', 'Shared guests in'],
      this.rooms().map((r) => [r.code, this.stateOf(r), r.capacity?.total ?? '', r.sharedGuests ?? 0]),
    );
  }
}
