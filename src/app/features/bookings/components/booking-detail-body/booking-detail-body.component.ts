import { DatePipe } from '@angular/common';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Textarea } from 'primeng/textarea';
import { Drawer } from 'primeng/drawer';
import { VehicleEditorComponent } from '../../../../shared/vehicle-editor/vehicle-editor.component';
import { VEHICLE_DICTIONARY } from '../../../../shared/vehicle-editor/vehicle.dictionary';
import { OverdueComponent } from '../../../../shared/overdue/overdue.component';
import { ChangeDetectionStrategy, Component, type OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import {
  BOOKING_STATUS_SEVERITY,
  type BookingDocument,
  type BookingGuestSummary,
  type BookingRow,
  type BookingUnitRow,
  type BookingCompanion,
  type BookingGuestCategory,
  type BookingVehicle,
  type BookingWithLines,
} from '../../../../core/models/booking.model';
import type { BuildingListRow } from '../../../../core/models/building-admin.model';
import type { FloorListRow } from '../../../../core/models/floor-admin.model';
import type { RoomTypeRow } from '../../../../core/models/room-type-admin.model';
import type { PrivateRoomRow, PublicHallRow } from '../../../../core/models/unit-admin.model';
import { StatusBadgeComponent } from '../../../../shared/status-badge/status-badge.component';
import { CanDirective } from '../../../../core/directives/can.directive';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import { BuildingsApiService } from '../../../property/services/buildings-api.service';
import { FloorsApiService } from '../../../property/services/floors-api.service';
import { RoomsApiService } from '../../../rooms/services/rooms-api.service';
import { RoomTypesApiService } from '../../../rooms/services/room-types-api.service';
import { BookingDetailDrawerService } from '../../services/booking-detail-drawer.service';
import { BookingsApiService } from '../../services/bookings-api.service';
import { BOOKINGS_DICTIONARY } from '../../bookings.dictionary';

/**
 * Reusable body for a single booking's detail view — check-in/out, cancel, extend, and
 * transfer. Used both by the routed `/bookings/:id` page (for deep links) and by the
 * booking-detail drawer (opened from the booking list, guest history, and the wizard's
 * confirmation step) so a booking can be inspected without leaving the current screen.
 */
@Component({
  selector: 'app-booking-detail-body',
  imports: [
    SelectButton,
    Select,
    InputText,
    Textarea,
    Drawer,
    VehicleEditorComponent,
    OverdueComponent,
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    Card,
    StatusBadgeComponent,
    Button,
    TranslatePipe,
    CanDirective,
  ],
  templateUrl: './booking-detail-body.component.html',
  styleUrl: './booking-detail-body.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingDetailBodyComponent implements OnDestroy {
  private readonly api = inject(BookingsApiService);
  private readonly roomsApi = inject(RoomsApiService);
  private readonly roomTypesApi = inject(RoomTypesApiService);
  private readonly buildingsApi = inject(BuildingsApiService);
  private readonly floorsApi = inject(FloorsApiService);
  private readonly fb = inject(FormBuilder);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  private readonly drawerSvc = inject(BookingDetailDrawerService);
  readonly i18n = inject(TranslationService);

  /** The drawer reuses a single component instance across different bookings, so this is a
   *  required input (not a route param) and reloads are driven by an effect below rather
   *  than only once in the constructor. */
  readonly bookingId = input.required<string>();

  readonly statusSeverityMap = BOOKING_STATUS_SEVERITY;

  readonly data = signal<BookingWithLines | null>(null);
  readonly loading = signal(true);

  /** Property context for resolving each line's room type / building / floor names —
   *  fetched once per booking's branch, same lookup pattern as the booking wizard. */
  readonly roomTypes = signal<RoomTypeRow[]>([]);
  readonly buildings = signal<BuildingListRow[]>([]);
  readonly floors = signal<FloorListRow[]>([]);

  readonly guestById = computed(() => new Map(this.data()?.guests.map((g) => [g._id, g]) ?? []));
  readonly unitById = computed(() => new Map(this.data()?.units.map((u) => [u._id, u]) ?? []));

  /** Primary guest first, then any additional guests on the booking. */
  /** The first line still checked in past its expected check-out, if any — drives the overdue notice. */
  readonly overdueLine = computed(() => {
    const now = Date.now();
    return this.data()?.lines.find((l) => l.status === 'checked_in' && new Date(l.expectedCheckOut).getTime() < now) ?? null;
  });

  /** True when a checked-in stay is past its expected check-out. */
  isLate(x: { status: string; expectedCheckOut?: string | null }): boolean {
    return x.status === 'checked_in' && !!x.expectedCheckOut && new Date(x.expectedCheckOut).getTime() < Date.now();
  }

  nowKey(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}`;
  }

  readonly orderedGuests = computed<Array<BookingGuestSummary & { isPrimary: boolean }>>(() => {
    const d = this.data();
    if (!d) return [];
    const primaryId = d.booking.primaryGuestId;
    return d.guests
      .map((g) => ({ ...g, isPrimary: g._id === primaryId }))
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  });

  // Documents — same rules as the check-in wizard (images/PDF, 5 MB each).
  readonly documents = computed(() => this.data()?.booking.documents ?? []);
  readonly companions = computed(() => this.data()?.booking.companions ?? []);
  // ---- edit check-in (bookings.edit; admin / super_admin always)
  readonly editDrawer = signal(false);
  readonly editSaving = signal(false);
  readonly editErrors = signal(false);
  readonly editCategory = signal<BookingGuestCategory>('common');
  readonly editHadeeqa = signal('');
  readonly editReference = signal('');
  readonly editNotes = signal('');
  readonly editCompanions = signal<BookingCompanion[]>([]);
  readonly categoryOptions = computed(() => {
    this.i18n.currentLang();
    return [
      { label: this.i18n.t('bookings.category.common'), value: 'common' as BookingGuestCategory },
      { label: this.i18n.t('bookings.category.waqf'), value: 'waqf' as BookingGuestCategory },
    ];
  });
  readonly idTypeOptions = computed(() => {
    this.i18n.currentLang();
    return [
      { label: this.i18n.t('common.cnic'), value: 'cnic' as const },
      { label: this.i18n.t('bookings.idType.passport'), value: 'passport' as const },
    ];
  });

  openEdit(): void {
    const b = this.data()?.booking;
    if (!b) return;
    this.editCategory.set(b.guestCategory ?? 'common');
    this.editHadeeqa.set(b.hadeeqaNumber ?? '');
    this.editReference.set(b.referenceBy ?? '');
    this.editNotes.set(b.notes ?? '');
    this.editCompanions.set((b.companions ?? []).map((c) => ({ ...c })));
    this.editErrors.set(false);
    this.editDrawer.set(true);
  }

  patchCompanion(i: number, change: Partial<BookingCompanion>): void {
    this.editCompanions.update((l) => l.map((c, idx) => (idx === i ? { ...c, ...change } : c)));
  }

  addCompanion(): void {
    this.editCompanions.update((l) => [...l, { fullName: '', idType: 'cnic' }]);
  }

  removeCompanion(i: number): void {
    this.editCompanions.update((l) => l.filter((_, idx) => idx !== i));
  }

  saveEdit(): void {
    const waqfMissing = this.editCategory() === 'waqf' && !this.editHadeeqa().trim();
    if (waqfMissing || this.editCompanions().some((c) => !c.fullName.trim())) {
      this.editErrors.set(true);
      return;
    }
    this.editSaving.set(true);
    this.api
      .update(this.bookingId(), {
        guestCategory: this.editCategory(),
        hadeeqaNumber: this.editCategory() === 'waqf' ? this.editHadeeqa().trim() : '',
        referenceBy: this.editReference().trim(),
        notes: this.editNotes().trim(),
        companions: this.editCompanions().map((c) => ({ ...c, fullName: c.fullName.trim() })),
      })
      .subscribe({
        next: () => {
          this.editSaving.set(false);
          this.editDrawer.set(false);
          this.messages.add({ severity: 'success', summary: this.i18n.t('bookings.edit.saved') });
          this.reload();
        },
        error: () => this.editSaving.set(false),
      });
  }

  readonly vehicleList = computed(() => this.data()?.booking.vehicles ?? []);
  readonly vehicleDrawer = signal(false);
  readonly vehicleDraft = signal<BookingVehicle[]>([]);
  readonly vehicleSaving = signal(false);
  readonly vehicleErrors = signal(false);
  /** Vehicles can be edited until the booking is cancelled. */
  readonly canEditVehicles = computed(() => this.data()?.booking.status !== 'cancelled');

  openVehicles(): void {
    this.vehicleDraft.set(this.vehicleList().map((v) => ({ ...v })));
    this.vehicleErrors.set(false);
    this.vehicleDrawer.set(true);
  }

  saveVehicles(): void {
    if (this.vehicleDraft().some((v) => !v.number.trim())) {
      this.vehicleErrors.set(true);
      return;
    }
    this.vehicleSaving.set(true);
    this.api.setVehicles(this.bookingId(), this.vehicleDraft()).subscribe({
      next: () => {
        this.vehicleSaving.set(false);
        this.vehicleDrawer.set(false);
        this.messages.add({ severity: 'success', summary: this.i18n.t('vehicle.saved') });
        this.reload();
      },
      error: () => this.vehicleSaving.set(false),
    });
  }

  readonly stayServices = computed(() => this.data()?.booking.services ?? []);
  readonly uploadingDocuments = signal(false);
  readonly maxDocumentSize = 5 * 1024 * 1024;
  readonly documentAccept = 'image/*,application/pdf';
  private readonly objectUrls = new Set<string>();

  constructor() {
    this.i18n.register(BOOKINGS_DICTIONARY);
    this.i18n.register(VEHICLE_DICTIONARY);
    // Reload whenever bookingId() changes — not just once — since the drawer swaps this
    // input across bookings without destroying/recreating the component.
    effect(() => {
      this.bookingId();
      this.reload();
    });
  }

  reload(): void {
    this.loading.set(true);
    this.api.getById(this.bookingId()).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
        this.loadPropertyContext(data.booking.branchId);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Room type / building / floor names for whichever units this booking's lines reference —
   *  fetched once per reload rather than per line. */
  private loadPropertyContext(branchId: string): void {
    this.roomTypesApi.list(branchId).subscribe({ next: ({ items }) => this.roomTypes.set(items) });
    this.buildingsApi.list(1, 100, 'active', branchId).subscribe({
      next: ({ items }) => {
        this.buildings.set(items);
        if (!items.length) {
          this.floors.set([]);
          return;
        }
        forkJoin(items.map((b) => this.floorsApi.list(b._id, 1, 100, 'active'))).subscribe({
          next: (results) => this.floors.set(results.flatMap((r) => r.items)),
          error: () => this.floors.set([]),
        });
      },
      error: () => {
        this.buildings.set([]);
        this.floors.set([]);
      },
    });
  }

  roomTypeName(unit: PrivateRoomRow | PublicHallRow): string {
    if (unit.unitType !== 'private_room') return this.i18n.t('bookings.publicHall');
    return this.roomTypes().find((t) => t._id === unit.roomTypeId)?.name ?? this.i18n.t('common.room');
  }

  locationLabel(unit: PrivateRoomRow | PublicHallRow): string {
    const building = unit.buildingId ? this.buildings().find((b) => b._id === unit.buildingId)?.name : null;
    const floor = unit.floorId ? this.floors().find((f) => f._id === unit.floorId)?.label : null;
    const parts = [building, floor].filter((p): p is string => !!p);
    return parts.length ? parts.join(' · ') : this.i18n.t('bookings.locationUnassigned');
  }

  capacityText(unit: PrivateRoomRow | PublicHallRow): string {
    if (unit.unitType === 'private_room') {
      const c = unit.capacity;
      return (
        `${c.adults} ${this.i18n.t('common.adults')}` +
        (c.children ? `, ${c.children} ${this.i18n.t('common.children')}` : '')
      );
    }
    return this.i18n.t('bookings.upToGuests', { count: unit.maxCapacity });
  }

  openGuest(guestId: string): void {
    // Close the drawer first — otherwise it stays open floating over the guest detail page
    // this navigation is about to land on. Harmless no-op when this body is rendered on the
    // routed /bookings/:id page instead of inside the drawer.
    this.drawerSvc.close();
    void this.router.navigate(['/guests', guestId]);
  }

  /** Jumps to the Rooms/Halls admin screen, pre-driven straight to this unit via query params
   *  (branch → building → floor cascade + the unit's own id) so it opens the same way a
   *  guest's name opens their guest detail page — a direct link, not a generic list. */
  openUnit(unit: PrivateRoomRow | PublicHallRow): void {
    this.drawerSvc.close();
    const path = unit.unitType === 'private_room' ? '/rooms' : '/halls';
    void this.router.navigate([path], {
      queryParams: {
        branchId: unit.branchId ?? undefined,
        buildingId: unit.buildingId ?? undefined,
        floorId: unit.floorId,
        unitId: unit._id,
      },
    });
  }

  checkIn(line: BookingUnitRow): void {
    this.api.checkIn(this.bookingId(), line._id).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.i18n.t('status.checkedIn') });
        this.reload();
      },
      error: () => undefined,
    });
  }

  checkOut(line: BookingUnitRow): void {
    this.api.checkOut(this.bookingId(), line._id).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.i18n.t('status.checkedOut') });
        this.reload();
      },
      error: () => undefined,
    });
  }

  cancelLine(line: BookingUnitRow): void {
    this.api.cancelUnit(this.bookingId(), line._id).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.i18n.t('bookings.toast.lineCancelled') });
        this.reload();
      },
      error: () => undefined,
    });
  }

  cancelWholeBooking(): void {
    this.api.cancelBooking(this.bookingId()).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.i18n.t('bookings.toast.bookingCancelled') });
        this.reload();
      },
      error: () => undefined,
    });
  }

  /** Opens the full extend-stay screen (availability, next booking, live check) for this line. */
  openExtend(line: BookingUnitRow): void {
    this.drawerSvc.close();
    void this.router.navigate(['/bookings', this.bookingId(), 'extend', line._id]);
  }

  /** Opens the full transfer screen (rooms grouped by floor) for this room line. */
  openTransfer(line: BookingUnitRow): void {
    this.drawerSvc.close();
    void this.router.navigate(['/bookings', this.bookingId(), 'transfer', line._id]);
  }

  relationLabel(value: string | null | undefined): string {
    return value ? this.i18n.t(`bookings.relation.${value}`) : '—';
  }

  idTypeLabel(idType: string): string {
    return this.i18n.t(idType === 'passport' ? 'bookings.idType.passport' : 'common.cnic');
  }

  /** Swaps in the updated booking (documents changed) without refetching lines/guests/units. */
  private patchBooking(booking: BookingRow): void {
    const current = this.data();
    if (current) this.data.set({ ...current, booking: { ...current.booking, documents: booking.documents ?? [] } });
  }

  onDocumentFilesPicked(input: HTMLInputElement): void {
    const picked = Array.from(input.files ?? []);
    input.value = '';
    const files: File[] = [];
    for (const file of picked) {
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') continue;
      if (file.size > this.maxDocumentSize) {
        this.messages.add({
          severity: 'warn',
          summary: this.i18n.t('bookings.toast.documentUploadFailed'),
          detail: this.i18n.t('bookings.toast.fileTooLarge', { name: file.name }),
        });
        continue;
      }
      files.push(file);
    }
    if (!files.length) return;
    this.uploadingDocuments.set(true);
    this.api.uploadDocuments(this.bookingId(), files).subscribe({
      next: (updated) => {
        this.patchBooking(updated);
        this.uploadingDocuments.set(false);
      },
      error: () => {
        this.uploadingDocuments.set(false);
      },
    });
  }

  removeDocument(doc: BookingDocument): void {
    this.api.deleteDocument(this.bookingId(), doc._id).subscribe({
      next: (updated) => this.patchBooking(updated),
      error: () => undefined,
    });
  }

  /** Opens the document in a new tab via a blob URL — auth is header-based, so a plain <a href> can't be used. */
  viewDocument(doc: BookingDocument): void {
    this.api.downloadDocument(this.bookingId(), doc._id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        this.objectUrls.add(url);
        window.open(url, '_blank');
        setTimeout(() => {
          if (this.objectUrls.delete(url)) URL.revokeObjectURL(url);
        }, 60_000);
      },
      error: () => undefined,
    });
  }

  formatDocumentSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  documentIcon(mimeType: string): string {
    if (mimeType.startsWith('image/')) return 'pi pi-image';
    if (mimeType === 'application/pdf') return 'pi pi-file-pdf';
    return 'pi pi-file';
  }

  ngOnDestroy(): void {
    for (const url of this.objectUrls) URL.revokeObjectURL(url);
    this.objectUrls.clear();
  }
}
