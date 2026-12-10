import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Drawer } from 'primeng/drawer';
import { Fluid } from 'primeng/fluid';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Paginator, type PaginatorState } from 'primeng/paginator';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { Textarea } from 'primeng/textarea';
import { CanDirective } from '../../../../core/directives/can.directive';
import { applyApiFieldErrors } from '../../../../core/http/api-error.util';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../../core/i18n/translation.service';
import {
  TABARAK_TIME_SLOTS,
  type TabarakListFilter,
  type TabarakOrigin,
  type TabarakRequestBody,
  type TabarakRow,
  type TabarakTimeSlot,
} from '../../../../core/models/tabarak.model';
import { ConfirmService } from '../../../../core/services/confirm.service';
import { EmptyStateComponent } from '../../../../shared/empty-state/empty-state.component';
import { FieldErrorComponent } from '../../../../shared/field-error/field-error.component';
import { PageHeaderComponent } from '../../../../shared/page-header/page-header.component';
import { TABARAK_DICTIONARY } from '../../tabarak.dictionary';
import { TabarakApiService } from '../../services/tabarak-api.service';

/** Local calendar day as "YYYY-MM-DD" (the API stores the day, not a moment). */
export function toDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Tabarak (food) requests kept as a record: Rabwah requests by mohalla/gali/house, other cities by address. */
@Component({
  selector: 'app-tabarak-list',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    Button,
    DatePicker,
    Drawer,
    Fluid,
    IconField,
    InputIcon,
    InputNumber,
    InputText,
    Paginator,
    Select,
    SelectButton,
    Skeleton,
    TableModule,
    Textarea,
    CanDirective,
    EmptyStateComponent,
    FieldErrorComponent,
    PageHeaderComponent,
    TranslatePipe,
  ],
  templateUrl: './tabarak-list.component.html',
  styleUrl: './tabarak-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabarakListComponent {
  private readonly api = inject(TabarakApiService);
  private readonly fb = inject(FormBuilder);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmService);
  readonly i18n = inject(TranslationService);

  // ---- list state
  readonly rows = signal<TabarakRow[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly first = signal(0);
  readonly pageSize = 20;
  readonly search = signal('');
  readonly originFilter = signal<TabarakOrigin | null>(null);
  readonly slotFilter = signal<TabarakTimeSlot | null>(null);
  readonly range = signal<Date[] | null>(null);

  readonly originFilterOptions = computed(() => [
    { label: this.i18n.t('tabarak.origin.all'), value: null },
    { label: this.i18n.t('tabarak.origin.rabwah'), value: 'rabwah' as TabarakOrigin },
    { label: this.i18n.t('tabarak.origin.other'), value: 'other' as TabarakOrigin },
  ]);
  readonly slotOptions = computed(() =>
    TABARAK_TIME_SLOTS.map((s) => ({ label: this.i18n.t(`tabarak.timeSlot.${s}`), value: s })),
  );
  readonly originFormOptions = computed(() => [
    { label: this.i18n.t('tabarak.origin.rabwah'), value: 'rabwah' as TabarakOrigin },
    { label: this.i18n.t('tabarak.origin.other'), value: 'other' as TabarakOrigin },
  ]);
  readonly hasFilters = computed(
    () => !!(this.search().trim() || this.originFilter() || this.slotFilter() || this.range()?.[0]),
  );

  // ---- form state
  readonly formVisible = signal(false);
  readonly editTarget = signal<TabarakRow | null>(null);
  readonly saving = signal(false);
  readonly isEdit = computed(() => !!this.editTarget());

  readonly form = this.fb.nonNullable.group({
    origin: ['rabwah' as TabarakOrigin, Validators.required],
    recipientName: ['', [Validators.required, Validators.maxLength(120)]],
    fatherName: ['', Validators.maxLength(120)],
    persons: [1, [Validators.required, Validators.min(1)]],
    timeSlot: ['morning' as TabarakTimeSlot, Validators.required],
    date: [new Date() as Date | null, Validators.required],
    phone: ['', Validators.maxLength(40)],
    mohalla: ['', Validators.maxLength(120)],
    galiNumber: ['', Validators.maxLength(40)],
    houseNumber: ['', Validators.maxLength(40)],
    address: ['', Validators.maxLength(500)],
  });
  /** Mirror the form's origin / time slot so the template can react (OnPush). */
  readonly formOrigin = signal<TabarakOrigin>('rabwah');
  readonly formSlot = signal<TabarakTimeSlot>('morning');
  readonly originCards: { value: TabarakOrigin; icon: string; label: string; hint: string }[] = [
    { value: 'rabwah', icon: 'pi-home', label: 'tabarak.origin.rabwah', hint: 'tabarak.origin.rabwahHint' },
    { value: 'other', icon: 'pi-map', label: 'tabarak.origin.other', hint: 'tabarak.origin.otherHint' },
  ];
  readonly slotCards: { value: TabarakTimeSlot; icon: string }[] = [
    { value: 'morning', icon: 'pi-sun' },
    { value: 'afternoon', icon: 'pi-cloud' },
    { value: 'night', icon: 'pi-moon' },
  ];

  setFormOrigin(o: TabarakOrigin): void {
    this.form.controls.origin.setValue(o);
  }

  setFormSlot(s: TabarakTimeSlot): void {
    this.form.controls.timeSlot.setValue(s);
    this.formSlot.set(s);
  }

  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.i18n.register(TABARAK_DICTIONARY);
    this.form.controls.origin.valueChanges.subscribe((o) => {
      this.formOrigin.set(o);
      this.applyOriginValidators(o);
    });
    this.applyOriginValidators('rabwah');
    this.reload();
  }

  /** Rabwah needs a mohalla, any other city needs an address. */
  private applyOriginValidators(origin: TabarakOrigin): void {
    const { mohalla, address } = this.form.controls;
    mohalla.setValidators(origin === 'rabwah' ? [Validators.required, Validators.maxLength(120)] : [Validators.maxLength(120)]);
    address.setValidators(origin === 'other' ? [Validators.required, Validators.maxLength(500)] : [Validators.maxLength(500)]);
    mohalla.updateValueAndValidity({ emitEvent: false });
    address.updateValueAndValidity({ emitEvent: false });
  }

  // ---- loading
  private filter(): TabarakListFilter {
    const [from, to] = this.range() ?? [];
    return {
      q: this.search(),
      origin: this.originFilter(),
      timeSlot: this.slotFilter(),
      from: from ? toDay(from) : undefined,
      // A single picked day is a one-day range.
      to: to ? toDay(to) : from ? toDay(from) : undefined,
    };
  }

  reload(): void {
    this.loading.set(true);
    const page = Math.floor(this.first() / this.pageSize) + 1;
    this.api.list(this.filter(), page, this.pageSize).subscribe({
      next: (res) => {
        this.rows.set(res.items);
        this.total.set(res.pagination.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private refilter(): void {
    this.first.set(0);
    this.reload();
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.refilter(), 300);
  }

  setOrigin(v: TabarakOrigin | null): void {
    this.originFilter.set(v);
    this.refilter();
  }

  setSlot(v: TabarakTimeSlot | null): void {
    this.slotFilter.set(v);
    this.refilter();
  }

  setRange(v: Date[] | null): void {
    this.range.set(v);
    // Wait for the second click of a range before querying.
    if (!v || v[1] || !v[0]) this.refilter();
  }

  clearFilters(): void {
    this.search.set('');
    this.originFilter.set(null);
    this.slotFilter.set(null);
    this.range.set(null);
    this.refilter();
  }

  onPage(e: PaginatorState): void {
    this.first.set(e.first ?? 0);
    this.reload();
  }

  // ---- display helpers
  dayOf(row: TabarakRow): string {
    return row.date.slice(0, 10);
  }

  locationOf(row: TabarakRow): string {
    if (row.origin === 'other') return row.address ?? '—';
    const parts = [
      row.mohalla,
      row.galiNumber ? `${this.i18n.t('tabarak.galiShort')} ${row.galiNumber}` : '',
      row.houseNumber ? `${this.i18n.t('tabarak.houseShort')} ${row.houseNumber}` : '',
    ].filter(Boolean);
    return parts.join(' · ') || '—';
  }

  // ---- form
  openCreate(): void {
    this.editTarget.set(null);
    this.form.reset({
      origin: 'rabwah',
      recipientName: '',
      fatherName: '',
      persons: 1,
      timeSlot: 'morning',
      date: new Date(),
      phone: '',
      mohalla: '',
      galiNumber: '',
      houseNumber: '',
      address: '',
    });
    this.formOrigin.set('rabwah');
    this.formSlot.set('morning');
    this.applyOriginValidators('rabwah');
    this.formVisible.set(true);
  }

  openEdit(row: TabarakRow): void {
    this.editTarget.set(row);
    const [y, m, d] = this.dayOf(row).split('-').map(Number);
    this.form.reset({
      origin: row.origin,
      recipientName: row.recipientName,
      fatherName: row.fatherName ?? '',
      persons: row.persons,
      timeSlot: row.timeSlot,
      date: new Date(y, m - 1, d),
      phone: row.phone ?? '',
      mohalla: row.mohalla ?? '',
      galiNumber: row.galiNumber ?? '',
      houseNumber: row.houseNumber ?? '',
      address: row.address ?? '',
    });
    this.formOrigin.set(row.origin);
    this.formSlot.set(row.timeSlot);
    this.applyOriginValidators(row.origin);
    this.formVisible.set(true);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: TabarakRequestBody = {
      origin: v.origin,
      recipientName: v.recipientName.trim(),
      fatherName: v.fatherName.trim() || undefined,
      persons: v.persons,
      timeSlot: v.timeSlot,
      date: toDay(v.date ?? new Date()),
      phone: v.phone.trim() || undefined,
      ...(v.origin === 'rabwah'
        ? { mohalla: v.mohalla.trim(), galiNumber: v.galiNumber.trim() || undefined, houseNumber: v.houseNumber.trim() || undefined }
        : { address: v.address.trim() }),
    };
    this.saving.set(true);
    const target = this.editTarget();
    const req = target ? this.api.update(target._id, body) : this.api.create(body);
    req.subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.i18n.t(target ? 'common.updated' : 'common.created'), detail: body.recipientName });
        this.saving.set(false);
        this.formVisible.set(false);
        this.reload();
      },
      error: (err) => {
        applyApiFieldErrors(this.form, err);
        this.saving.set(false);
      },
    });
  }

  remove(row: TabarakRow): void {
    this.confirmation.confirm({
      header: this.i18n.t('tabarak.confirmDeleteHeader'),
      message: this.i18n.t('tabarak.confirmDelete', { name: row.recipientName }),
      variant: 'danger',
      accept: () =>
        this.api.delete(row._id).subscribe({
          next: () => {
            this.messages.add({ severity: 'success', summary: this.i18n.t('tabarak.deleted'), detail: row.recipientName });
            this.reload();
          },
        }),
    });
  }
}
