import { HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { PaginatedListPayload } from '../../../core/models/api.types';
import type { BookingUnitRow } from '../../../core/models/booking.model';
import { ApiClientService } from '../../../core/services/api-client.service';

/** A booked room/hall line with the booking number, guest and unit code resolved for the front-desk board. */
export interface CheckoutUnitRow extends BookingUnitRow {
  bookingNumber: string | null;
  bookingType: 'room' | 'hall' | null;
  source: string | null;
  primaryGuestName: string | null;
  primaryGuestPhone: string | null;
  unitCode: string | null;
  /** The booking is a family stay. */
  isFamily?: boolean;
  /** Numbers of the vehicles recorded on the booking. */
  vehicleNumbers?: string[];
}

export interface CheckoutUnitFilter {
  branchId: string;
  /** One or more of reserved (awaiting check-in), checked_in (in-house), checked_out — comma separated. */
  status: string;
  bookingNumber?: string;
  /** Only family bookings. */
  family?: boolean;
  /** Only shared (partial) room stays. */
  shared?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CheckoutApiService {
  private readonly api = inject(ApiClientService);

  list(filter: CheckoutUnitFilter, page = 1, limit = 20): Observable<PaginatedListPayload<CheckoutUnitRow>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit))
      .set('branchId', filter.branchId)
      .set('status', filter.status);
    if (filter.bookingNumber) params = params.set('bookingNumber', filter.bookingNumber);
    if (filter.family) params = params.set('family', 'true');
    if (filter.shared) params = params.set('shared', 'true');
    return this.api.getPaginatedList<CheckoutUnitRow>('booking-units', params);
  }
}
