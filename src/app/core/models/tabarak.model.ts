export type TabarakOrigin = 'rabwah' | 'other';
export type TabarakTimeSlot = 'morning' | 'afternoon' | 'night';

export const TABARAK_TIME_SLOTS: readonly TabarakTimeSlot[] = ['morning', 'afternoon', 'night'];

export interface TabarakRow {
  _id: string;
  origin: TabarakOrigin;
  recipientName: string;
  fatherName?: string | null;
  /** Number of people (kus) the food is for. */
  persons: number;
  timeSlot: TabarakTimeSlot;
  /** ISO timestamp of the day the food is for (UTC midnight). */
  date: string;
  phone?: string | null;
  mohalla?: string | null;
  galiNumber?: string | null;
  houseNumber?: string | null;
  address?: string | null;
  createdAt?: string;
}

export interface TabarakRequestBody {
  origin: TabarakOrigin;
  recipientName: string;
  fatherName?: string;
  persons: number;
  timeSlot: TabarakTimeSlot;
  /** "YYYY-MM-DD" */
  date: string;
  phone?: string;
  mohalla?: string;
  galiNumber?: string;
  houseNumber?: string;
  address?: string;
}

export interface TabarakListFilter {
  q?: string;
  origin?: TabarakOrigin | null;
  timeSlot?: TabarakTimeSlot | null;
  from?: string;
  to?: string;
}

export interface TabarakGroup {
  key: string;
  requests: number;
  persons: number;
}

export interface TabarakReport {
  range: { from: string | null; to: string | null };
  totals: { requests: number; persons: number };
  byOrigin: TabarakGroup[];
  byTimeSlot: TabarakGroup[];
  byDay: TabarakGroup[];
  byMohalla: TabarakGroup[];
  rows: TabarakRow[];
}
