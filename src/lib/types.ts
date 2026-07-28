export type AppointmentStatus =
  | "bestaetigt"
  | "abgesagt"
  | "durchgefuehrt"
  | "no_show";

export type LocationType = "vor_ort" | "online";

export type SlotLocationType = "vor_ort" | "online" | "beides";

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Terminart =
  | "Erstgespräch"
  | "Einzelsitzung"
  | "Paarsitzung"
  | "Nachsorge";

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface ClientNote {
  id: string;
  beraterId: string;
  clientId: string;
  body: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  beraterId: string;
  clientId: string;
  startsAt: string;
  endsAt: string;
  terminart: Terminart;
  locationType: LocationType;
  status: AppointmentStatus;
  videoLink: string | null;
  address: string | null;
  room: string | null;
  anliegen: string | null;
  sessionNotes: string;
}

export type DayBlockScope = "once" | "recurring";

export interface DayBlock {
  id: string;
  beraterId: string;
  scope: DayBlockScope;
  blockedDate: string | null;
  weekday: Weekday;
  reason: string | null;
  createdAt: string;
}

export interface AvailabilityRule {
  id: string;
  beraterId: string;
  weekdays: Weekday[];
  startTime: string;
  endTime: string;
  slotMinutes: number;
  bufferMinutes: number;
  locationType: SlotLocationType;
  horizonWeeks: number;
  createdAt: string;
}

export interface AvailabilitySlot {
  id: string;
  beraterId: string;
  ruleId: string | null;
  startsAt: string;
  endsAt: string;
  isBlocked: boolean;
  blockReason: string | null;
  bufferMinutes: number;
  locationType: SlotLocationType;
}

export type VideoProvider = "none" | "zoom" | "google_meet";

export interface PracticeTerminart {
  id: string;
  name: Terminart;
  durationMinutes: number;
  active: boolean;
}

export interface BeraterSettings {
  id: string;
  loginEmail: string;
  password: string;
  internalPhone: string;
  internalNoteEmail: string | null;
  notifyNewBooking: boolean;
  notifyBeforeAppointment: boolean;
  notifyBeforeHours: number;
  notifyClientCancellation: boolean;
  videoProvider: VideoProvider;
  videoConnected: boolean;
  videoAccountLabel: string | null;
  defaultBufferMinutes: number;
  defaultLocationType: SlotLocationType;
  displayName: string;
  photoUrl: string | null;
  bio: string;
  specializations: string[];
  offeredTerminartIds: string[];
  canSelectTerminarten: boolean;
}

export type BeraterProfileFields = Pick<
  BeraterSettings,
  | "displayName"
  | "photoUrl"
  | "bio"
  | "specializations"
  | "offeredTerminartIds"
>;

export interface CmaData {
  currentBeraterId: string;
  clients: Client[];
  appointments: Appointment[];
  availabilitySlots: AvailabilitySlot[];
  availabilityRules: AvailabilityRule[];
  dayBlocks: DayBlock[];
  clientNotes: ClientNote[];
  beraters: BeraterSettings[];
  practiceTerminarten: PracticeTerminart[];
}

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  bestaetigt: "Bestätigt",
  abgesagt: "Abgesagt",
  durchgefuehrt: "Durchgeführt",
  no_show: "No-Show",
};

export const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
  bestaetigt: "badge badge-ok",
  abgesagt: "badge badge-danger",
  durchgefuehrt: "badge badge-muted",
  no_show: "badge badge-warn",
};

export const STATUS_BLOCK_CLASS: Record<AppointmentStatus, string> = {
  bestaetigt: "border-0 bg-ok-soft text-ink shadow-sm",
  abgesagt: "border-0 bg-danger-soft/70 text-muted line-through",
  durchgefuehrt: "border-0 bg-hover text-muted",
  no_show: "border-0 bg-warn-soft text-ink",
};

export const SLOT_LOCATION_LABELS: Record<SlotLocationType, string> = {
  vor_ort: "Vor-Ort",
  online: "Online",
  beides: "Beides",
};

export const VIDEO_PROVIDER_LABELS: Record<VideoProvider, string> = {
  none: "Kein persönlicher Account",
  zoom: "Zoom",
  google_meet: "Google Meet",
};

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  0: "So",
  1: "Mo",
  2: "Di",
  3: "Mi",
  4: "Do",
  5: "Fr",
  6: "Sa",
};
