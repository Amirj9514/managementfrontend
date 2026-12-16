import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { VEHICLE_TYPES, type BookingVehicle, type VehicleType } from '../../core/models/booking.model';
import { VEHICLE_DICTIONARY } from './vehicle.dictionary';

export function emptyVehicle(): BookingVehicle {
  return { type: 'car', number: '', hasDriver: false, driverStaying: false };
}

/**
 * Add / edit the vehicles a guest arrived with. Only the vehicle number is required; the driver section appears
 * when "has a driver" is on, and the driver's room when the driver is staying with us. Used by the check-in wizard
 * and by the booking details (after check-in).
 */
@Component({
  selector: 'app-vehicle-editor',
  imports: [FormsModule, Button, InputText, Select, TextareaModule, ToggleSwitch, TranslatePipe],
  templateUrl: './vehicle-editor.component.html',
  styleUrl: './vehicle-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehicleEditorComponent {
  private readonly i18n = inject(TranslationService);

  readonly vehicles = model<BookingVehicle[]>([]);
  /** Show "number is required" under empty numbers (set once the user tried to continue). */
  readonly showErrors = model(false);

  readonly typeOptions = computed(() => {
    this.i18n.currentLang();
    return VEHICLE_TYPES.map((v) => ({ value: v as VehicleType, label: this.i18n.t(`vehicle.type.${v}`) }));
  });

  constructor() {
    this.i18n.register(VEHICLE_DICTIONARY);
  }

  add(): void {
    this.vehicles.update((l) => [...l, emptyVehicle()]);
  }

  remove(i: number): void {
    this.vehicles.update((l) => l.filter((_, idx) => idx !== i));
  }

  patch(i: number, change: Partial<BookingVehicle>): void {
    this.vehicles.update((l) => l.map((v, idx) => (idx === i ? { ...v, ...change } : v)));
  }

  numberMissing(v: BookingVehicle): boolean {
    return this.showErrors() && !v.number.trim();
  }
}
