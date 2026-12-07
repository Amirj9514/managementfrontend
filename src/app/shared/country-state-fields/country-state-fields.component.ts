import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { COUNTRIES, DEFAULT_COUNTRY, STATES_BY_COUNTRY } from '../../core/data/countries';
import { pakistanDistrictGroups } from '../../core/data/pakistan-districts';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/**
 * Country + State/Province (+ District) fields for guest forms (new-guest drawer in check-in, Guests page
 * dialog). Country is a searchable list; State is a list when we know the country's provinces,
 * otherwise free text. Changing the country clears a state that doesn't belong to it.
 * For Pakistan a District (ضلع) select appears too, limited to the chosen province's districts.
 */
@Component({
  selector: 'app-country-state-fields',
  imports: [ReactiveFormsModule, Select, InputText, TranslatePipe],
  template: `
    <div class="field">
        <label [for]="idPrefix() + '-country'">{{ 'common.country' | translate }}</label>
        <p-select [inputId]="idPrefix() + '-country'" [formControl]="countryControl()" [options]="countries"
          [filter]="true" filterBy="label" [showClear]="true" [placeholder]="'common.selectCountry' | translate"
          appendTo="body" styleClass="w-full" />
      </div>
      <div class="field">
        <label [for]="idPrefix() + '-state'">{{ 'common.state' | translate }}</label>
        @if (stateOptions().length) {
          <p-select [inputId]="idPrefix() + '-state'" [formControl]="stateControl()" [options]="stateOptions()"
            [filter]="true" [editable]="true" [showClear]="true" [placeholder]="'common.selectState' | translate"
            appendTo="body" styleClass="w-full" />
        } @else {
          <input pInputText [id]="idPrefix() + '-state'" [formControl]="stateControl()" autocomplete="off"
            [placeholder]="'common.enterState' | translate" class="w-full" />
        }
      </div>
      @if (isPakistan()) {
        <div class="field">
          <label [for]="idPrefix() + '-district'">{{ 'common.district' | translate }}</label>
          <p-select [inputId]="idPrefix() + '-district'" [formControl]="districtControl()" [options]="districtGroups()"
            [group]="true" [filter]="true" [showClear]="true" [placeholder]="'common.selectDistrict' | translate"
            appendTo="body" styleClass="w-full" />
        </div>
      }
  `,
  // The host contributes its fields straight into the parent's 2-column grid, so Country / State /
  // District line up with City and the other form fields.
  styles: `
    :host {
      display: contents;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      margin-bottom: 0.9rem;
      min-width: 0;
    }
    .field label {
      font-size: 0.82rem;
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CountryStateFieldsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly countryControl = input.required<FormControl<string>>();
  readonly stateControl = input.required<FormControl<string>>();
  readonly districtControl = input.required<FormControl<string>>();
  readonly idPrefix = input('cs');

  readonly countries = COUNTRIES.map((c) => ({ label: c, value: c }));
  private readonly country = signal('');
  private readonly state = signal('');
  readonly isPakistan = computed(() => this.country() === DEFAULT_COUNTRY);
  readonly districtGroups = computed(() => pakistanDistrictGroups(this.state()));
  readonly stateOptions = computed(() => [...(STATES_BY_COUNTRY[this.country()] ?? [])]);

  ngOnInit(): void {
    const countryCtrl = this.countryControl();
    this.country.set(countryCtrl.value ?? '');
    this.state.set(this.stateControl().value ?? '');
    this.stateControl().valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((v) => {
      this.state.set(v ?? '');
      this.clearStaleDistrict();
    });
    countryCtrl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      const next = value ?? '';
      if (next === this.country()) return;
      this.country.set(next);
      const state = this.stateControl().value;
      const known = STATES_BY_COUNTRY[next];
      // A province typed/picked for the old country almost never applies to the new one.
      if (state && (!known || !known.includes(state))) this.stateControl().setValue('');
      // The district is Pakistan-only.
      if (next !== DEFAULT_COUNTRY) this.districtControl().setValue('');
    });
  }

  /** A district picked under one province no longer applies after switching to another. */
  private clearStaleDistrict(): void {
    const district = this.districtControl().value;
    if (!district) return;
    const known = this.districtGroups().some((g) => g.items.some((i) => i.value === district));
    if (!known) this.districtControl().setValue('');
  }
}
