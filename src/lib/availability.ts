import type {
  Appointment,
  AvailabilityRule,
  AvailabilitySlot,
  DayBlock,
  SlotLocationType,
  Weekday,
} from "./types";
import { WEEKDAY_LABELS } from "./types";
import { addDays, createId, isSameLocalDay, startOfWeek } from "./data-time";

export function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function generateSlotsFromRule(
  rule: AvailabilityRule,
  fromDate: Date = new Date(),
  idFactory: () => string = () => createId("slot"),
): AvailabilitySlot[] {
  const slots: AvailabilitySlot[] = [];
  const startDay = new Date(fromDate);
  startDay.setHours(0, 0, 0, 0);
  const endExclusive = addDays(startDay, rule.horizonWeeks * 7);
  const windowStart = parseTimeToMinutes(rule.startTime);
  const windowEnd = parseTimeToMinutes(rule.endTime);
  const step = rule.slotMinutes + rule.bufferMinutes;

  if (step <= 0 || rule.slotMinutes <= 0 || windowEnd <= windowStart) {
    return slots;
  }

  for (let cursor = new Date(startDay); cursor < endExclusive; cursor = addDays(cursor, 1)) {
    const weekday = cursor.getDay() as Weekday;
    if (!rule.weekdays.includes(weekday)) continue;

    for (
      let t = windowStart;
      t + rule.slotMinutes <= windowEnd;
      t += step
    ) {
      const starts = new Date(cursor);
      starts.setHours(Math.floor(t / 60), t % 60, 0, 0);
      const ends = new Date(starts.getTime() + rule.slotMinutes * 60_000);
      slots.push({
        id: idFactory(),
        beraterId: rule.beraterId,
        ruleId: rule.id,
        startsAt: starts.toISOString(),
        endsAt: ends.toISOString(),
        isBlocked: false,
        blockReason: null,
        bufferMinutes: rule.bufferMinutes,
        locationType: rule.locationType,
      });
    }
  }

  return slots;
}

export function appointmentOverlapsSlot(
  appointment: Appointment,
  slot: AvailabilitySlot,
): boolean {
  if (appointment.status === "abgesagt") return false;
  const aStart = new Date(appointment.startsAt).getTime();
  const aEnd = new Date(appointment.endsAt).getTime();
  const sStart = new Date(slot.startsAt).getTime();
  const sEnd = new Date(slot.endsAt).getTime();
  return aStart < sEnd && aEnd > sStart;
}

export function isSlotBooked(
  slot: AvailabilitySlot,
  appointments: Appointment[],
): boolean {
  return appointments.some((a) => appointmentOverlapsSlot(a, slot));
}

export function isFutureSlot(slot: AvailabilitySlot, now = new Date()): boolean {
  return new Date(slot.startsAt).getTime() >= now.getTime();
}

export function canDeleteSlot(
  slot: AvailabilitySlot,
  appointments: Appointment[],
  now = new Date(),
): boolean {
  return isFutureSlot(slot, now) && !isSlotBooked(slot, appointments);
}

export function describeRule(rule: AvailabilityRule): string {
  const days = [...rule.weekdays]
    .sort((a, b) => {
      const order = (d: Weekday) => (d === 0 ? 7 : d);
      return order(a) - order(b);
    })
    .map((d) => ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d])
    .join(", ");
  return `${days} · ${rule.startTime}–${rule.endTime} · ${rule.slotMinutes} Min (+${rule.bufferMinutes} Puffer)`;
}

export type SlotKind = "frei" | "geblockt" | "gebucht";

export function getSlotKind(
  slot: AvailabilitySlot,
  appointments: Appointment[],
): SlotKind {
  if (slot.isBlocked) return "geblockt";
  if (isSlotBooked(slot, appointments)) return "gebucht";
  return "frei";
}

export function defaultRuleInput(
  beraterId: string,
  defaults?: {
    bufferMinutes: number;
    locationType: SlotLocationType;
  },
): Omit<AvailabilityRule, "id" | "createdAt"> {
  return {
    beraterId,
    weekdays: [1, 3, 5],
    startTime: "09:00",
    endTime: "12:00",
    slotMinutes: 45,
    bufferMinutes: defaults?.bufferMinutes ?? 15,
    locationType: defaults?.locationType ?? ("beides" as SlotLocationType),
    horizonWeeks: 8,
  };
}

export function applyRecurringDayBlocks(
  slots: AvailabilitySlot[],
  dayBlocks: DayBlock[],
  beraterId: string,
): AvailabilitySlot[] {
  const recurring = dayBlocks.filter(
    (b) => b.beraterId === beraterId && b.scope === "recurring",
  );
  if (recurring.length === 0) return slots;

  const byWeekday = new Map(
    recurring.map((b) => [b.weekday, b.reason ?? "Geblockt"]),
  );

  return slots.map((slot) => {
    if (slot.beraterId !== beraterId || slot.isBlocked) return slot;
    const weekday = new Date(slot.startsAt).getDay() as Weekday;
    const reason = byWeekday.get(weekday);
    if (!reason) return slot;
    return { ...slot, isBlocked: true, blockReason: reason };
  });
}

export function isDateBlocked(
  date: Date,
  dayBlocks: DayBlock[],
  beraterId: string,
): DayBlock | null {
  const weekday = date.getDay() as Weekday;
  const isoDate = date.toISOString().slice(0, 10);

  const once = dayBlocks.find(
    (b) =>
      b.beraterId === beraterId &&
      b.scope === "once" &&
      b.blockedDate === isoDate,
  );
  if (once) return once;

  const recurring = dayBlocks.find(
    (b) =>
      b.beraterId === beraterId &&
      b.scope === "recurring" &&
      b.weekday === weekday,
  );
  return recurring ?? null;
}

export function describeDayBlock(block: DayBlock): string {
  const day = WEEKDAY_LABELS[block.weekday];
  if (block.scope === "once" && block.blockedDate) {
    const d = new Date(`${block.blockedDate}T12:00:00`);
    const fmt = new Intl.DateTimeFormat("de-CH", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    return `Einmal · ${fmt.format(d)}`;
  }
  return `Wiederkehrend · jeden ${day}`;
}

export { isSameLocalDay, addDays, startOfWeek };
