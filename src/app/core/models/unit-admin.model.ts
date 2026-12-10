/** Shapes aligned with managementBackend /private-rooms, /public-halls, /amenities routes. */

export type UnitStatus = 'available' | 'occupied' | 'cleaning' | 'maintenance';

export interface UnitImage {
  url: string;
  caption?: string;
  sortOrder?: number;
}

export interface PrivateRoomCapacity {
  adults: number;
  children: number;
  total: number;
}

export interface PrivateRoomRow {
  _id: string;
  floorId: string;
  buildingId?: string | null;
  branchId?: string | null;
  unitType: 'private_room';
  code: string;
  status: UnitStatus;
  amenityIds: string[];
  images: UnitImage[];
  active: boolean;
  roomTypeId: string;
  capacity: PrivateRoomCapacity;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  /** Present only when the list was queried with checkInDate/expectedCheckOut. */
  availableForRange?: boolean;
  unavailableReason?: 'booked' | 'partial' | UnitStatus | null;
  /** Guests of shared (partial) stays checked in right now. The room is not "occupied" — it is partially occupied. */
  sharedGuests?: number;
  /** Some shared guests are in (live, or for the queried dates) and spots remain. */
  partiallyOccupied?: boolean;
  /** Date-range queries: the room can still take a shared stay, with this many spots left. */
  canShare?: boolean;
  remainingCapacity?: number;
  /** Date-range queries: guests already sharing the room at its busiest moment. */
  rangeSharedGuests?: number;
  /** Date-range queries: shared capacity is used up (more can still be added, with a warning). */
  shareFull?: boolean;
}

export interface PrivateRoomCreateRequest {
  floorId: string;
  roomTypeId: string;
  code: string;
  capacity: PrivateRoomCapacity;
  amenityIds?: string[];
  status?: UnitStatus;
  active?: boolean;
}

export type PrivateRoomUpdateRequest = Partial<PrivateRoomCreateRequest>;

/** Who a public hall is for — gents and ladies halls are booked separately. */
export type HallAudience = 'gents' | 'ladies' | 'mixed';

export interface HallOccupancySnapshot {
  maxCapacity: number;
  occupied: number;
  remaining: number;
}

export interface PublicHallRow {
  _id: string;
  floorId: string;
  buildingId?: string | null;
  branchId?: string | null;
  unitType: 'public_hall';
  code: string;
  status: UnitStatus;
  amenityIds: string[];
  images: UnitImage[];
  active: boolean;
  maxCapacity: number;
  audience?: HallAudience;
  occupancy?: HallOccupancySnapshot;
  /** Present only when the list was queried with checkInDate/expectedCheckOut — occupancy projected for that specific range, not "right now". */
  rangeOccupancy?: HallOccupancySnapshot;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface PublicHallCreateRequest {
  floorId: string;
  code: string;
  maxCapacity: number;
  audience?: HallAudience;
  amenityIds?: string[];
  status?: UnitStatus;
  active?: boolean;
}

export type PublicHallUpdateRequest = Partial<PublicHallCreateRequest>;

export interface AmenityRow {
  _id: string;
  branchId?: string | null;
  name: string;
  icon?: string | null;
  category?: string | null;
  active: boolean;
  createdAt?: string;
  deletedAt?: string | null;
  /** How many rooms / halls use it (list endpoint only). */
  usage?: { rooms: number; halls: number };
  /** Name of the branch it belongs to; null = shared by every branch. */
  branchName?: string | null;
}

export interface AmenityRequest {
  branchId?: string | null;
  name: string;
  icon?: string;
  category?: string;
  active?: boolean;
}

export function unitRowId(row: { _id: string }): string {
  return row._id;
}

export const UNIT_STATUS_OPTIONS: { label: string; value: UnitStatus }[] = [
  { label: 'Available', value: 'available' },
  { label: 'Occupied', value: 'occupied' },
  { label: 'Cleaning', value: 'cleaning' },
  { label: 'Maintenance', value: 'maintenance' },
];

export function unitStatusSeverity(status: UnitStatus): 'success' | 'info' | 'warn' | 'danger' {
  switch (status) {
    case 'available':
      return 'success';
    case 'occupied':
      return 'info';
    case 'cleaning':
      return 'warn';
    case 'maintenance':
      return 'danger';
  }
}
