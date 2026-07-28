import type {
  Appointment,
  AvailabilityRule,
  AvailabilitySlot,
  BeraterSettings,
  ClientNote,
  CmaData,
  DayBlock,
  PracticeTerminart,
} from "./types";
import { generateSlotsFromRule } from "./availability";
import { addDays, createId, isSameLocalDay, startOfWeek } from "./data-time";

export const STORAGE_KEY = "cma-dashboard-v7";
export const SESSION_KEY = "cma-session-v1";
export const CURRENT_BERATER_ID = "ber_1";

export const CAL_DAY_START_HOUR = 7;
export const CAL_DAY_END_HOUR = 17;
export const CAL_PX_PER_MINUTE = 1.7;

export { addDays, createId, isSameLocalDay, startOfWeek };

function todayAt(hours: number, minutes: number): string {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

function daysFromNowAt(days: number, hours: number, minutes: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

let seedSlotCounter = 0;
function seedSlotId(): string {
  seedSlotCounter += 1;
  return `slot_seed_${seedSlotCounter}`;
}

const ruleMorning: AvailabilityRule = {
  id: "rule_morning",
  beraterId: CURRENT_BERATER_ID,
  weekdays: [1, 2, 3, 4, 5],
  startTime: "09:00",
  endTime: "12:00",
  slotMinutes: 50,
  bufferMinutes: 10,
  locationType: "beides",
  horizonWeeks: 8,
  createdAt: new Date().toISOString(),
};

const ruleAfternoon: AvailabilityRule = {
  id: "rule_afternoon",
  beraterId: CURRENT_BERATER_ID,
  weekdays: [1, 3, 4],
  startTime: "14:00",
  endTime: "18:00",
  slotMinutes: 50,
  bufferMinutes: 10,
  locationType: "vor_ort",
  horizonWeeks: 8,
  createdAt: new Date().toISOString(),
};

const generatedSlots = [
  ...generateSlotsFromRule(ruleMorning, new Date(), seedSlotId),
  ...generateSlotsFromRule(ruleAfternoon, new Date(), seedSlotId),
].map((slot) => {
  const fri = startOfWeek(new Date());
  const friday = addDays(fri, 4);
  if (
    isSameLocalDay(slot.startsAt, friday) &&
    new Date(slot.startsAt).getHours() < 13
  ) {
    return {
      ...slot,
      isBlocked: true,
      blockReason: "Fortbildung",
    };
  }
  return slot;
});

export const seedData: CmaData = {
  currentBeraterId: CURRENT_BERATER_ID,
  clients: [
    {
      id: "cli_maya",
      firstName: "Maya",
      lastName: "Chen",
      email: "maya.chen@email.com",
      phone: "+41 79 111 22 33",
    },
    {
      id: "cli_jordan",
      firstName: "Jordan",
      lastName: "Ellis",
      email: "j.ellis@email.com",
      phone: "+41 76 444 55 66",
    },
    {
      id: "cli_riley",
      firstName: "Riley",
      lastName: "Nguyen",
      email: "riley.n@email.com",
      phone: "+41 78 777 88 99",
    },
    {
      id: "cli_sam",
      firstName: "Sam",
      lastName: "Okoro",
      email: "sam.okoro@email.com",
      phone: "+41 77 222 33 44",
    },
  ],
  appointments: [
    {
      id: "apt_1",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_maya",
      startsAt: todayAt(10, 0),
      endsAt: todayAt(10, 50),
      terminart: "Einzelsitzung",
      locationType: "online",
      status: "bestaetigt",
      videoLink: "https://meet.example.com/cma-maya",
      address: null,
      room: null,
      anliegen: "Arbeitsstress und nächtliches Grübeln",
      sessionNotes: "",
    },
    {
      id: "apt_2",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_riley",
      startsAt: todayAt(14, 30),
      endsAt: todayAt(15, 20),
      terminart: "Einzelsitzung",
      locationType: "vor_ort",
      status: "bestaetigt",
      videoLink: null,
      address: "Praxis CMA, Bahnhofstrasse 12, Zürich",
      room: "Raum 2",
      anliegen: "Schlafprobleme, EMDR fortsetzen",
      sessionNotes: "Phase 2 läuft. Tempo niedrig halten.",
    },
    {
      id: "apt_3",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_jordan",
      startsAt: todayAt(16, 0),
      endsAt: todayAt(16, 50),
      terminart: "Paarsitzung",
      locationType: "online",
      status: "bestaetigt",
      videoLink: null,
      address: null,
      room: null,
      anliegen: "Trauersituation in der Familie",
      sessionNotes: "",
    },
    {
      id: "apt_past",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_sam",
      startsAt: todayAt(8, 0),
      endsAt: todayAt(8, 50),
      terminart: "Erstgespräch",
      locationType: "vor_ort",
      status: "durchgefuehrt",
      videoLink: null,
      address: "Praxis CMA, Bahnhofstrasse 12, Zürich",
      room: "Raum 1",
      anliegen: "Orientierung nach Pause",
      sessionNotes: "Wiederaufnahme besprochen.",
    },
    {
      id: "apt_week",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_jordan",
      startsAt: daysFromNowAt(2, 11, 0),
      endsAt: daysFromNowAt(2, 11, 50),
      terminart: "Einzelsitzung",
      locationType: "online",
      status: "bestaetigt",
      videoLink: "https://meet.example.com/cma-jordan",
      address: null,
      room: null,
      anliegen: "Follow-up Trauerprozess",
      sessionNotes: "",
    },
    {
      id: "apt_noshow",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_sam",
      startsAt: daysFromNowAt(-10, 15, 0),
      endsAt: daysFromNowAt(-10, 15, 50),
      terminart: "Einzelsitzung",
      locationType: "vor_ort",
      status: "no_show",
      videoLink: null,
      address: "Praxis CMA, Bahnhofstrasse 12, Zürich",
      room: "Raum 1",
      anliegen: null,
      sessionNotes: "",
    },
    {
      id: "apt_noshow2",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_maya",
      startsAt: daysFromNowAt(-5, 9, 0),
      endsAt: daysFromNowAt(-5, 9, 50),
      terminart: "Nachsorge",
      locationType: "online",
      status: "no_show",
      videoLink: "https://meet.example.com/cma-maya-old",
      address: null,
      room: null,
      anliegen: null,
      sessionNotes: "",
    },
  ],
  availabilityRules: [ruleMorning, ruleAfternoon],
  dayBlocks: [],
  availabilitySlots: generatedSlots,
  clientNotes: [
    {
      id: "cnote_maya",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_maya",
      body: "Bevorzugt vormittags. Arbeitet an Grenzen im Team.",
      updatedAt: new Date().toISOString(),
    },
    {
      id: "cnote_riley",
      beraterId: CURRENT_BERATER_ID,
      clientId: "cli_riley",
      body: "EMDR Phase 2 — Tempo langsam halten.",
      updatedAt: new Date().toISOString(),
    },
    {
      id: "cnote_maya_other",
      beraterId: "ber_2",
      clientId: "cli_maya",
      body: "Notiz eines anderen Beraters — nicht sichtbar für ber_1.",
      updatedAt: new Date().toISOString(),
    },
  ],
  practiceTerminarten: [
    {
      id: "ta_erst",
      name: "Erstgespräch",
      durationMinutes: 50,
      active: true,
    },
    {
      id: "ta_einzeln",
      name: "Einzelsitzung",
      durationMinutes: 50,
      active: true,
    },
    {
      id: "ta_paar",
      name: "Paarsitzung",
      durationMinutes: 75,
      active: true,
    },
    {
      id: "ta_nachsorge",
      name: "Nachsorge",
      durationMinutes: 30,
      active: true,
    },
  ] satisfies PracticeTerminart[],
  beraters: [
    {
      id: CURRENT_BERATER_ID,
      loginEmail: "berater@cma-praxis.ch",
      password: "demo1234",
      internalPhone: "+41 79 000 11 22",
      internalNoteEmail: null,
      notifyNewBooking: true,
      notifyBeforeAppointment: true,
      notifyBeforeHours: 24,
      notifyClientCancellation: true,
      videoProvider: "zoom",
      videoConnected: false,
      videoAccountLabel: null,
      defaultBufferMinutes: 15,
      defaultLocationType: "beides",
      displayName: "Alex Meier",
      photoUrl: null,
      bio: "Beratung mit Fokus auf Stress, Trauer und Beziehungsthemen. Ruhige, strukturierte Begleitung.",
      specializations: ["Angst", "Trauer", "Paarberatung"],
      offeredTerminartIds: ["ta_erst", "ta_einzeln", "ta_paar"],
      canSelectTerminarten: true,
    },
  ],
};

export function clientFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("de-CH", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTimeRange(startIso: string, endIso: string): string {
  return `${formatTime(startIso)} – ${formatTime(endIso)}`;
}

export function getWeekRange(reference = new Date()): {
  start: Date;
  end: Date;
} {
  const start = startOfWeek(reference);
  const end = addDays(start, 7);
  return { start, end };
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "jetzt";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}h ${String(m).padStart(2, "0")}m`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function minutesFromDayStart(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes() - CAL_DAY_START_HOUR * 60;
}

export function calendarHeightPx(pxPerMinute: number = CAL_PX_PER_MINUTE): number {
  return (CAL_DAY_END_HOUR - CAL_DAY_START_HOUR) * 60 * pxPerMinute;
}

export function topPx(
  iso: string,
  pxPerMinute: number = CAL_PX_PER_MINUTE,
): number {
  return Math.max(0, minutesFromDayStart(iso) * pxPerMinute);
}

export function heightPx(
  startsAt: string,
  endsAt: string,
  pxPerMinute: number = CAL_PX_PER_MINUTE,
): number {
  const mins =
    (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60_000;
  return Math.max(mins * pxPerMinute, 18);
}

export function calendarDayMinutes(): number {
  return (CAL_DAY_END_HOUR - CAL_DAY_START_HOUR) * 60;
}

export function normalizeAppointment(
  raw: Partial<Appointment> &
    Pick<
      Appointment,
      | "id"
      | "beraterId"
      | "clientId"
      | "startsAt"
      | "endsAt"
      | "terminart"
      | "locationType"
      | "status"
    >,
): Appointment {
  return {
    id: raw.id,
    beraterId: raw.beraterId,
    clientId: raw.clientId,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    terminart: raw.terminart,
    locationType: raw.locationType,
    status: raw.status,
    videoLink: raw.videoLink ?? null,
    address: raw.address ?? null,
    room: raw.room ?? null,
    anliegen: raw.anliegen ?? null,
    sessionNotes: raw.sessionNotes ?? "",
  };
}

export function normalizeSlot(
  raw: Partial<AvailabilitySlot> &
    Pick<
      AvailabilitySlot,
      "id" | "beraterId" | "startsAt" | "endsAt" | "isBlocked"
    >,
): AvailabilitySlot {
  return {
    id: raw.id,
    beraterId: raw.beraterId,
    ruleId: raw.ruleId ?? null,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    isBlocked: raw.isBlocked,
    blockReason: raw.blockReason ?? null,
    bufferMinutes: raw.bufferMinutes ?? 0,
    locationType: raw.locationType ?? "beides",
  };
}

export function normalizeBerater(
  raw: Partial<BeraterSettings> & Pick<BeraterSettings, "id">,
): BeraterSettings {
  return {
    id: raw.id,
    loginEmail: raw.loginEmail ?? "",
    password: raw.password ?? "",
    internalPhone: raw.internalPhone ?? "",
    internalNoteEmail: raw.internalNoteEmail ?? null,
    notifyNewBooking: raw.notifyNewBooking ?? true,
    notifyBeforeAppointment: raw.notifyBeforeAppointment ?? true,
    notifyBeforeHours: raw.notifyBeforeHours ?? 24,
    notifyClientCancellation: raw.notifyClientCancellation ?? true,
    videoProvider: raw.videoProvider ?? "none",
    videoConnected: raw.videoConnected ?? false,
    videoAccountLabel: raw.videoAccountLabel ?? null,
    defaultBufferMinutes: raw.defaultBufferMinutes ?? 15,
    defaultLocationType: raw.defaultLocationType ?? "beides",
    displayName: raw.displayName ?? "",
    photoUrl: raw.photoUrl ?? null,
    bio: raw.bio ?? "",
    specializations: raw.specializations ?? [],
    offeredTerminartIds: raw.offeredTerminartIds ?? [],
    canSelectTerminarten: raw.canSelectTerminarten ?? true,
  };
}

export function normalizeClientNote(
  raw: Partial<ClientNote> &
    Pick<ClientNote, "beraterId" | "clientId"> & { id?: string },
): ClientNote {
  return {
    id: raw.id ?? `cnote_${raw.clientId}_${raw.beraterId}`,
    beraterId: raw.beraterId,
    clientId: raw.clientId,
    body: raw.body ?? "",
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

export function normalizeRule(
  raw: Partial<AvailabilityRule> &
    Pick<
      AvailabilityRule,
      | "id"
      | "beraterId"
      | "weekdays"
      | "startTime"
      | "endTime"
      | "slotMinutes"
      | "bufferMinutes"
      | "locationType"
      | "horizonWeeks"
    >,
): AvailabilityRule {
  return {
    ...raw,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function normalizeDayBlock(
  raw: Partial<DayBlock> &
    Pick<DayBlock, "beraterId" | "scope" | "weekday"> & { id?: string },
): DayBlock {
  return {
    id: raw.id ?? createId("dblock"),
    beraterId: raw.beraterId,
    scope: raw.scope,
    blockedDate: raw.blockedDate ?? null,
    weekday: raw.weekday,
    reason: raw.reason ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export type FreeSegment = {
  id: string;
  slotId: string;
  startsAt: string;
  endsAt: string;
};

export type BufferSegment = {
  id: string;
  startsAt: string;
  endsAt: string;
};

export function computeDaySegments(
  day: Date,
  slots: AvailabilitySlot[],
  appointments: Appointment[],
): {
  free: FreeSegment[];
  buffers: BufferSegment[];
  blocked: AvailabilitySlot[];
  daySlots: AvailabilitySlot[];
} {
  const daySlots = slots.filter((s) => isSameLocalDay(s.startsAt, day));
  const dayApts = appointments
    .filter(
      (a) => isSameLocalDay(a.startsAt, day) && a.status !== "abgesagt",
    )
    .sort(
      (a, b) =>
        new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );

  const blocked = daySlots.filter((s) => s.isBlocked);
  const free: FreeSegment[] = [];
  const buffers: BufferSegment[] = [];

  for (const slot of daySlots.filter((s) => !s.isBlocked)) {
    const slotStart = new Date(slot.startsAt).getTime();
    const slotEnd = new Date(slot.endsAt).getTime();
    const bufferMs = (slot.bufferMinutes || 0) * 60_000;
    const occupied: { start: number; end: number }[] = [];

    for (const apt of dayApts) {
      const aStart = new Date(apt.startsAt).getTime();
      const aEnd = new Date(apt.endsAt).getTime();
      if (aEnd <= slotStart || aStart >= slotEnd) continue;
      occupied.push({
        start: Math.max(aStart, slotStart),
        end: Math.min(aEnd, slotEnd),
      });
      if (bufferMs > 0) {
        const bufStart = Math.min(aEnd, slotEnd);
        const bufEnd = Math.min(aEnd + bufferMs, slotEnd);
        if (bufEnd > bufStart) {
          occupied.push({ start: bufStart, end: bufEnd });
          buffers.push({
            id: `buf_${apt.id}_${slot.id}`,
            startsAt: new Date(bufStart).toISOString(),
            endsAt: new Date(bufEnd).toISOString(),
          });
        }
      }
    }

    occupied.sort((a, b) => a.start - b.start);
    const merged: { start: number; end: number }[] = [];
    for (const o of occupied) {
      const last = merged[merged.length - 1];
      if (!last || o.start > last.end) {
        merged.push({ ...o });
      } else {
        last.end = Math.max(last.end, o.end);
      }
    }

    let cursor = slotStart;
    let i = 0;
    for (const block of merged) {
      if (block.start > cursor) {
        free.push({
          id: `free_${slot.id}_${i++}`,
          slotId: slot.id,
          startsAt: new Date(cursor).toISOString(),
          endsAt: new Date(block.start).toISOString(),
        });
      }
      cursor = Math.max(cursor, block.end);
    }
    if (cursor < slotEnd) {
      free.push({
        id: `free_${slot.id}_${i++}`,
        slotId: slot.id,
        startsAt: new Date(cursor).toISOString(),
        endsAt: new Date(slotEnd).toISOString(),
      });
    }
  }

  return { free, buffers, blocked, daySlots };
}
