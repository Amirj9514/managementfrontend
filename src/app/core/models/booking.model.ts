/** Shapes aligned with managementBackend /bookings routes. */

import type { PrivateRoomRow, PublicHallRow } from './unit-admin.model';

export type BookingAccommodationType = 'room' | 'hall';
export type BookingSource = 'reservation' | 'walk_in';
export type BookingStatus = 'reserved' | 'checked_in' | 'checked_out' | 'cancelled' | 'no_show';

export interface BookingOccupancy {
  adults?: number;
  children?: number;
  totalGuests?: number;
  partySize?: number;
}

export interface BookingUnitTransfer {
  fromUnitId: string;
  toUnitId: string;
  transferredAt: string;
  reason?: string;
}

export interface BookingUnitRow {
  _id: string;
  bookingId: string;
  branchId: string;
  unitId: string;
  unitType: 'private_room' | 'public_hall';
  checkInDate: string;
  expectedCheckOut: string;
  actualCheckIn?: string | null;
  actualCheckOut?: string | null;
  status: BookingStatus;
  occupancy: BookingOccupancy;
  guestIds: string[];
  /** Private room taken only in part (shared with other parties) — shown as "Partial". */
  shared?: boolean;
  transferHistory?: BookingUnitTransfer[];
}

/** Amenity catalog entry resolved on booking GET/create for stay-service chips. */
export interface BookingServiceSummary {
  _id: string;
  name: string;
}

export interface BookingRow {
  _id: string;
  bookingNumber: string;
  branchId: string;
  bookingType: BookingAccommodationType;
  source: BookingSource;
  primaryGuestId: string;
  guestIds: string[];
  status: BookingStatus;
  /** Amenity IDs enabled for this stay. */
  serviceIds?: string[];
  /** Resolved names for `serviceIds` (populated on create/GET). */
  services?: BookingServiceSummary[];
  /** Who authorized the stay services (required when services are selected). */
  allowedBy?: string;
  notes?: string;
  /** A family stay — shown as a "Family" pill. */
  isFamily?: boolean;
  referenceBy?: string;
  /** Waqf-e-Zindagi guests are identified by a Hadeeqa number instead of documents. */
  guestCategory?: BookingGuestCategory;
  hadeeqaNumber?: string;
  companions?: BookingCompanion[];
  vehicles?: BookingVehicle[];
  documents?: BookingDocument[];
  createdByUserId?: string | null;
  updatedByUserId?: string | null;
  createdAt?: string;
  // List-only summaries (GET /bookings) — resolved server-side so a card/table row can show who,
  // where and when without fetching the full booking. Absent on single-booking responses.
  primaryGuestName?: string | null;
  primaryGuestPhone?: string | null;
  unitCodes?: string[];
  checkInDate?: string | null;
  expectedCheckOut?: string | null;
  guestCount?: number;
  /** List-only: any room on this booking is a shared (partial) stay. */
  hasShared?: boolean;
}

export type BookingGuestCategory = 'common' | 'waqf';

export type VehicleType = 'car' | 'jeep' | 'van' | 'bus' | 'bike' | 'rickshaw' | 'other';
export const VEHICLE_TYPES: readonly VehicleType[] = ['car', 'jeep', 'van', 'bus', 'bike', 'rickshaw', 'other'];

/** A vehicle the guest came with, plus its driver. Only `number` is required. */
export interface BookingVehicle {
  _id?: string;
  type: VehicleType;
  number: string;
  color?: string;
  makeModel?: string;
  parkingSpot?: string;
  hasDriver: boolean;
  driverName?: string;
  driverCnic?: string;
  driverPhone?: string;
  driverStaying: boolean;
  driverRoom?: string;
  notes?: string;
}

export type CompanionIdType = 'cnic' | 'passport';

/** Someone staying with the primary guest — recorded on the check-in itself, not as a Guest. */
export interface BookingCompanion {
  _id?: string;
  fullName: string;
  idType: CompanionIdType;
  idNumber?: string;
  relation?: string;
}

/** One uploaded document attached to a booking (e.g. guest ID/photo captured at confirmation). */
export interface BookingDocument {
  _id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

/** Trimmed guest fields resolved server-side for the booking-detail view — enough to show
 *  who's on the booking without a follow-up request per guest. */
export interface BookingGuestSummary {
  _id: string;
  fullName: string;
  phone?: string | null;
  email?: string | null;
  cnic?: string | null;
  fatherName?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  /** Pakistan only (zila). */
  district?: string | null;
}

export interface BookingWithLines {
  booking: BookingRow;
  lines: BookingUnitRow[];
  /** Every guest referenced by `booking.guestIds` (includes the primary guest). */
  guests: BookingGuestSummary[];
  /** The room/hall each line's `unitId` points to, resolved server-side. */
  units: (PrivateRoomRow | PublicHallRow)[];
}

export interface BookingLineRequest {
  unitId: string;
  unitType: 'private_room' | 'public_hall';
  checkInDate: string;
  expectedCheckOut: string;
  occupancy: BookingOccupancy;
  /** Take only part of the room so other parties can share it (private rooms only). */
  shared?: boolean;
  guestIds: string[];
}

/** Fields of a check-in that can be edited afterwards (needs bookings.edit). */
export interface BookingUpdateRequest {
  notes?: string;
  referenceBy?: string;
  guestCategory?: BookingGuestCategory;
  hadeeqaNumber?: string;
  companions?: BookingCompanion[];
  vehicles?: BookingVehicle[];
}

export interface BookingCreateRequest {
  branchId: string;
  bookingType: BookingAccommodationType;
  source?: BookingSource;
  primaryGuestId: string;
  guestIds?: string[];
  serviceIds?: string[];
  allowedBy?: string;
  notes?: string;
  referenceBy?: string;
  companions?: BookingCompanion[];
  vehicles?: BookingVehicle[];
  /** A family stay. */
  isFamily?: boolean;
  guestCategory?: BookingGuestCategory;
  hadeeqaNumber?: string;
  lines: BookingLineRequest[];
  checkInNow?: boolean;
}

export interface HallGroupCheckInRequest {
  branchId: string;
  primaryGuestId: string;
  guestIds: string[];
  partySize: number;
  expectedCheckOut: string;
  notes?: string;
}

export const BOOKING_STATUS_SEVERITY: Record<BookingStatus, 'success' | 'info' | 'warn' | 'danger' | 'secondary'> = {
  reserved: 'info',
  checked_in: 'success',
  checked_out: 'secondary',
  cancelled: 'danger',
  no_show: 'warn',
};

export function bookingStatusLabel(status: BookingStatus): string {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
