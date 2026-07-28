"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  addDays,
  defaultRuleInput,
  describeDayBlock,
  isDateBlocked,
  startOfWeek,
} from "@/lib/availability";
import { useCma } from "@/lib/store";
import type {
  AvailabilityRule,
  DayBlock,
  DayBlockScope,
  SlotLocationType,
  Weekday,
} from "@/lib/types";
import { SLOT_LOCATION_LABELS, WEEKDAY_LABELS } from "@/lib/types";

const WEEKDAY_OPTIONS: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

type RuleFormState = Omit<
  AvailabilityRule,
  "id" | "createdAt" | "beraterId"
>;

function toDateInputValue(date = new Date()): string {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function SlotDefineForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  lockWeekdays,
}: {
  initial: RuleFormState;
  submitLabel: string;
  onSubmit: (value: RuleFormState) => void;
  onCancel?: () => void;
  lockWeekdays?: Weekday[];
}) {
  const [form, setForm] = useState<RuleFormState>(initial);

  useEffect(() => {
    setForm(initial);
  }, [initial]);

  function toggleDay(day: Weekday) {
    if (lockWeekdays?.includes(day)) return;
    setForm((prev) => {
      const has = prev.weekdays.includes(day);
      return {
        ...prev,
        weekdays: has
          ? prev.weekdays.filter((d) => d !== day)
          : [...prev.weekdays, day],
      };
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (form.weekdays.length === 0) return;
    if (form.startTime >= form.endTime) return;
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="field-label">Wochentage</p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_OPTIONS.map((day) => {
            const active = form.weekdays.includes(day);
            const locked = lockWeekdays?.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                disabled={locked}
                className={`min-w-11 rounded-full px-3.5 py-2 text-[13px] font-bold transition ${
                  active
                    ? "bg-accent text-white shadow-sm"
                    : "bg-hover text-muted hover:text-ink"
                } ${locked ? "cursor-default opacity-80" : ""}`}
              >
                {WEEKDAY_LABELS[day]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Von</span>
          <input
            type="time"
            value={form.startTime}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, startTime: e.target.value }))
            }
            className="field-input"
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Bis</span>
          <input
            type="time"
            value={form.endTime}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, endTime: e.target.value }))
            }
            className="field-input"
            required
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="field-label">Art</span>
          <select
            value={form.locationType}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                locationType: e.target.value as SlotLocationType,
              }))
            }
            className="field-input"
          >
            {(Object.keys(SLOT_LOCATION_LABELS) as SlotLocationType[]).map(
              (key) => (
                <option key={key} value={key}>
                  {SLOT_LOCATION_LABELS[key]}
                </option>
              ),
            )}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Slot (Min)</span>
          <input
            type="number"
            min={15}
            step={5}
            value={form.slotMinutes}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                slotMinutes: Number(e.target.value),
              }))
            }
            className="field-input"
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Puffer (Min)</span>
          <input
            type="number"
            min={0}
            step={5}
            value={form.bufferMinutes}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                bufferMinutes: Number(e.target.value),
              }))
            }
            className="field-input"
            required
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-accent">
          {submitLabel}
        </button>
        {onCancel ? (
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            Abbrechen
          </button>
        ) : null}
      </div>
    </form>
  );
}

type DaySchedule = {
  startTime: string;
  endTime: string;
  slotMinutes: number;
  locationType: SlotLocationType;
};

function SlotDefineSection({
  beraterDefaults,
  onSave,
}: {
  beraterDefaults: {
    bufferMinutes: number;
    locationType: SlotLocationType;
  };
  onSave: (value: RuleFormState) => void;
}) {
  const [availableDays, setAvailableDays] = useState<Weekday[]>([1, 2, 3, 4, 5]);
  const [bufferMinutes, setBufferMinutes] = useState(
    beraterDefaults.bufferMinutes,
  );
  const [schedules, setSchedules] = useState<Partial<Record<Weekday, DaySchedule>>>(
    () =>
      Object.fromEntries(
        ([1, 2, 3, 4, 5] as Weekday[]).map((day) => [
          day,
          {
            startTime: "09:00",
            endTime: "12:00",
            slotMinutes: 50,
            locationType: beraterDefaults.locationType,
          },
        ]),
      ),
  );

  function toggleDay(day: Weekday) {
    setAvailableDays((prev) => {
      const has = prev.includes(day);
      if (has) {
        setSchedules((s) => {
          const next = { ...s };
          delete next[day];
          return next;
        });
        return prev.filter((d) => d !== day);
      }
      setSchedules((s) => ({
        ...s,
        [day]:
          s[day] ??
          ({
            startTime: "09:00",
            endTime: "12:00",
            slotMinutes: 50,
            locationType: beraterDefaults.locationType,
          } satisfies DaySchedule),
      }));
      return [...prev, day].sort((a, b) => {
        const order = (d: Weekday) => (d === 0 ? 7 : d);
        return order(a) - order(b);
      });
    });
  }

  function updateSchedule(day: Weekday, patch: Partial<DaySchedule>) {
    setSchedules((prev) => ({
      ...prev,
      [day]: { ...(prev[day] as DaySchedule), ...patch },
    }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (availableDays.length === 0) return;

    for (const day of availableDays) {
      const schedule = schedules[day];
      if (!schedule) continue;
      if (schedule.startTime >= schedule.endTime) continue;
      onSave({
        weekdays: [day],
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        slotMinutes: schedule.slotMinutes,
        bufferMinutes,
        locationType: schedule.locationType,
        horizonWeeks: 8,
      });
    }
  }

  return (
    <section className="surface rounded-[24px] p-5 sm:p-6">
      <h2 className="text-[17px] font-bold tracking-tight">Slots definieren</h2>
      <p className="mt-1 text-[13px] text-muted">
        Zuerst verfügbare Tage, dann pro Tag Zeit und Slot-Länge.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        <div>
          <p className="field-label">1. Verfügbare Tage</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_OPTIONS.map((day) => {
              const active = availableDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`min-w-11 rounded-full px-3.5 py-2 text-[13px] font-bold transition ${
                    active
                      ? "bg-accent text-white shadow-sm"
                      : "bg-hover text-muted hover:text-ink"
                  }`}
                >
                  {WEEKDAY_LABELS[day]}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="field-label">2. Einteilung pro Tag</p>
          {availableDays.length === 0 ? (
            <p className="rounded-2xl bg-bg px-4 py-6 text-center text-[13px] text-muted">
              Wähle oben mindestens einen Tag.
            </p>
          ) : (
            <div className="space-y-2">
              {availableDays.map((day) => {
                const schedule = schedules[day];
                if (!schedule) return null;
                return (
                  <div key={day} className="rounded-2xl bg-bg p-3">
                    <p className="mb-2 text-[13px] font-bold text-accent-ink">
                      {WEEKDAY_LABELS[day]}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="block">
                        <span className="field-label">Von</span>
                        <input
                          type="time"
                          value={schedule.startTime}
                          onChange={(e) =>
                            updateSchedule(day, { startTime: e.target.value })
                          }
                          className="field-input"
                          required
                        />
                      </label>
                      <label className="block">
                        <span className="field-label">Bis</span>
                        <input
                          type="time"
                          value={schedule.endTime}
                          onChange={(e) =>
                            updateSchedule(day, { endTime: e.target.value })
                          }
                          className="field-input"
                          required
                        />
                      </label>
                      <label className="block">
                        <span className="field-label">Slot (Min)</span>
                        <input
                          type="number"
                          min={15}
                          step={5}
                          value={schedule.slotMinutes}
                          onChange={(e) =>
                            updateSchedule(day, {
                              slotMinutes: Number(e.target.value),
                            })
                          }
                          className="field-input"
                          required
                        />
                      </label>
                      <label className="block">
                        <span className="field-label">Art</span>
                        <select
                          value={schedule.locationType}
                          onChange={(e) =>
                            updateSchedule(day, {
                              locationType: e.target.value as SlotLocationType,
                            })
                          }
                          className="field-input"
                        >
                          {(
                            Object.keys(SLOT_LOCATION_LABELS) as SlotLocationType[]
                          ).map((key) => (
                            <option key={key} value={key}>
                              {SLOT_LOCATION_LABELS[key]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <label className="block max-w-[12rem]">
          <span className="field-label">Puffer zwischen Slots (Min)</span>
          <input
            type="number"
            min={0}
            step={5}
            value={bufferMinutes}
            onChange={(e) => setBufferMinutes(Number(e.target.value))}
            className="field-input"
            required
          />
        </label>

        <button
          type="submit"
          className="btn btn-accent"
          disabled={availableDays.length === 0}
        >
          Slots speichern
        </button>
      </form>
    </section>
  );
}

function DayEditDialog({
  weekday,
  date,
  rules,
  beraterDefaults,
  beraterId,
  onClose,
  onSave,
  onUpdate,
  onDelete,
}: {
  weekday: Weekday;
  date: Date;
  rules: AvailabilityRule[];
  beraterDefaults: {
    bufferMinutes: number;
    locationType: SlotLocationType;
  };
  beraterId: string;
  onClose: () => void;
  onSave: (value: RuleFormState) => void;
  onUpdate: (ruleId: string, value: RuleFormState) => void;
  onDelete: (ruleId: string) => void;
}) {
  const dayRules = rules.filter((r) => r.weekdays.includes(weekday));
  const [selectedId, setSelectedId] = useState<string>(
    dayRules[0]?.id ?? "new",
  );

  const title = new Intl.DateTimeFormat("de-CH", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);

  const selectedRule = dayRules.find((r) => r.id === selectedId);

  const formInitial: RuleFormState = selectedRule
    ? {
        weekdays: selectedRule.weekdays,
        startTime: selectedRule.startTime,
        endTime: selectedRule.endTime,
        slotMinutes: selectedRule.slotMinutes,
        bufferMinutes: selectedRule.bufferMinutes,
        locationType: selectedRule.locationType,
        horizonWeeks: selectedRule.horizonWeeks,
      }
    : {
        ...defaultRuleInput(beraterId, beraterDefaults),
        weekdays: [weekday],
      };

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-dark/20 backdrop-blur-[2px]"
        aria-label="Dialog schließen"
        onClick={onClose}
      />
      <aside className="fixed top-3 right-3 bottom-3 z-50 flex w-[min(100%-1.5rem,28rem)] flex-col rounded-[24px] bg-white shadow-card">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-muted uppercase">
              Tag bearbeiten
            </p>
            <h2 className="text-[18px] font-bold tracking-tight">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-hover text-muted hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {dayRules.length > 0 ? (
            <div className="mb-4">
              <p className="field-label">Zeitfenster</p>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="field-input"
              >
                {dayRules.map((rule) => (
                  <option key={rule.id} value={rule.id}>
                    {rule.startTime}–{rule.endTime} ·{" "}
                    {SLOT_LOCATION_LABELS[rule.locationType]}
                  </option>
                ))}
                <option value="new">+ Neues Fenster</option>
              </select>
            </div>
          ) : null}

          <SlotDefineForm
            key={selectedId}
            initial={
              selectedId === "new"
                ? {
                    ...defaultRuleInput(beraterId, beraterDefaults),
                    weekdays: [weekday],
                  }
                : formInitial
            }
            submitLabel={selectedId === "new" ? "Hinzufügen" : "Speichern"}
            lockWeekdays={selectedId === "new" ? [weekday] : undefined}
            onSubmit={(value) => {
              if (selectedId === "new") {
                onSave({ ...value, weekdays: [weekday] });
              } else {
                onUpdate(selectedId, value);
              }
              onClose();
            }}
            onCancel={onClose}
          />

          {selectedRule ? (
            <button
              type="button"
              onClick={() => {
                onDelete(selectedRule.id);
                onClose();
              }}
              className="mt-4 text-[13px] font-semibold text-danger hover:underline"
            >
              Dieses Fenster löschen
            </button>
          ) : null}
        </div>
      </aside>
    </>
  );
}

function WeekAvailability({
  rules,
  dayBlocks,
  beraterId,
  onDayDoubleClick,
}: {
  rules: AvailabilityRule[];
  dayBlocks: DayBlock[];
  beraterId: string;
  onDayDoubleClick: (weekday: Weekday, date: Date) => void;
}) {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(anchor, i)),
    [anchor],
  );

  const weekLabel = useMemo(() => {
    const start = weekDays[0];
    const end = weekDays[6];
    const fmt = new Intl.DateTimeFormat("de-CH", {
      day: "numeric",
      month: "short",
    });
    return `${fmt.format(start)} – ${fmt.format(end)}`;
  }, [weekDays]);

  const isCurrentWeek = useMemo(() => {
    const todayStart = startOfWeek(new Date()).getTime();
    return anchor.getTime() === todayStart;
  }, [anchor]);

  const byDay = useMemo(() => {
    const today = new Date();
    return weekDays.map((date) => {
      const weekday = date.getDay() as Weekday;
      const block = isDateBlocked(date, dayBlocks, beraterId);
      const windows = rules
        .filter((r) => r.weekdays.includes(weekday))
        .map((r) => ({
          startTime: r.startTime,
          endTime: r.endTime,
          slotMinutes: r.slotMinutes,
          locationType: r.locationType,
        }))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      const isToday =
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate();
      return { date, weekday, windows, isToday, block };
    });
  }, [rules, weekDays, dayBlocks, beraterId]);

  return (
    <section className="surface mb-5 rounded-[24px] p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[17px] font-bold tracking-tight">
          {isCurrentWeek ? "Aktuelle Woche" : "Woche"}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchor((prev) => addDays(prev, -7))}
            className="btn btn-secondary"
            aria-label="Vorherige Woche"
          >
            ←
          </button>
          <p className="min-w-[7.5rem] text-center text-[13px] font-semibold text-muted">
            {weekLabel}
          </p>
          <button
            type="button"
            onClick={() => setAnchor((prev) => addDays(prev, 7))}
            className="btn btn-secondary"
            aria-label="Nächste Woche"
          >
            →
          </button>
          {!isCurrentWeek ? (
            <button
              type="button"
              onClick={() => setAnchor(startOfWeek(new Date()))}
              className="btn btn-accent"
            >
              Heute
            </button>
          ) : null}
        </div>
      </div>
      <p className="mb-3 text-[12px] text-muted">
        Doppelklick auf einen Tag zum Bearbeiten
      </p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
        {byDay.map(({ date, weekday, windows, isToday, block }) => {
          const open = windows.length > 0 && !block;
          return (
            <button
              key={date.toISOString()}
              type="button"
              onDoubleClick={() => onDayDoubleClick(weekday, date)}
              className={`rounded-2xl p-3 text-left transition hover:ring-2 hover:ring-accent/30 ${
                block
                  ? "bg-danger-soft/70"
                  : isToday
                    ? "bg-accent-soft ring-1 ring-accent/30"
                    : open
                      ? "bg-accent-soft/50"
                      : "bg-bg"
              }`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <p
                  className={`text-[12px] font-bold tracking-wide uppercase ${
                    block
                      ? "text-danger"
                      : open || isToday
                        ? "text-accent-ink"
                        : "text-muted-2"
                  }`}
                >
                  {WEEKDAY_LABELS[weekday]}
                </p>
                <p
                  className={`text-[13px] font-bold tabular-nums ${
                    isToday ? "text-accent" : "text-muted"
                  }`}
                >
                  {date.getDate()}
                </p>
              </div>
              {block ? (
                <p className="mt-2 text-[12px] font-semibold text-danger">
                  Geblockt
                  {block.reason ? ` · ${block.reason}` : ""}
                </p>
              ) : open ? (
                <ul className="mt-2 space-y-1.5">
                  {windows.map((w) => (
                    <li key={`${w.startTime}-${w.endTime}`}>
                      <p className="text-[14px] font-bold tabular-nums">
                        {w.startTime}–{w.endTime}
                      </p>
                      <p className="text-[11px] text-muted">
                        {w.slotMinutes} Min · {SLOT_LOCATION_LABELS[w.locationType]}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[12px] text-muted-2">Keine Slots</p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DayBlockSection({
  dayBlocks,
  onAdd,
  onRemove,
}: {
  dayBlocks: DayBlock[];
  onAdd: (input: {
    date: string;
    scope: DayBlockScope;
    reason: string | null;
  }) => void;
  onRemove: (id: string) => void;
}) {
  const [date, setDate] = useState(toDateInputValue());
  const [scope, setScope] = useState<DayBlockScope>("once");
  const [reason, setReason] = useState("");

  const pickedWeekday = useMemo(() => {
    const d = new Date(`${date}T12:00:00`);
    return WEEKDAY_LABELS[d.getDay() as Weekday];
  }, [date]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!date) return;
    onAdd({ date, scope, reason: reason.trim() || null });
    setReason("");
  }

  return (
    <section className="surface rounded-[24px] p-5 sm:p-6">
      <h2 className="text-[17px] font-bold tracking-tight">Absenzen</h2>
      <p className="mt-1 text-[13px] text-muted">
        An diesem Tag keine Slots — einmalig oder wiederkehrend.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <label className="block">
          <span className="field-label">Tag</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field-input"
            required
          />
        </label>

        <div>
          <p className="field-label">Art</p>
          <div className="flex rounded-full bg-bg p-1">
            <button
              type="button"
              onClick={() => setScope("once")}
              className={`flex-1 rounded-full px-3 py-2 text-[13px] font-bold ${
                scope === "once"
                  ? "bg-dark text-white"
                  : "text-muted hover:text-ink"
              }`}
            >
              Einmal
            </button>
            <button
              type="button"
              onClick={() => setScope("recurring")}
              className={`flex-1 rounded-full px-3 py-2 text-[13px] font-bold ${
                scope === "recurring"
                  ? "bg-dark text-white"
                  : "text-muted hover:text-ink"
              }`}
            >
              Wiederkehrend
            </button>
          </div>
          {scope === "recurring" ? (
            <p className="mt-2 text-[12px] text-muted">
              Jeden {pickedWeekday} ohne Slots
            </p>
          ) : null}
        </div>

        <label className="block">
          <span className="field-label">Grund</span>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="field-input"
            placeholder="Optional, z. B. Ferien"
          />
        </label>

        <button type="submit" className="btn btn-secondary">
          Tag blockieren
        </button>
      </form>

      {dayBlocks.length > 0 ? (
        <ul className="mt-5 space-y-2 border-t border-line pt-4">
          {dayBlocks.map((block) => (
            <li
              key={block.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-bg px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold">
                  {describeDayBlock(block)}
                </p>
                {block.reason ? (
                  <p className="text-[12px] text-muted">{block.reason}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onRemove(block.id)}
                className="shrink-0 text-[12px] font-semibold text-danger hover:underline"
              >
                Entfernen
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function VerfuegbarkeitenView() {
  const {
    ready,
    currentBeraterId,
    myRules,
    myDayBlocks,
    berater,
    addRule,
    updateRule,
    deleteRule,
    addDayBlock,
    removeDayBlock,
  } = useCma();

  const [dayEdit, setDayEdit] = useState<{
    weekday: Weekday;
    date: Date;
  } | null>(null);

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  const openDays = new Set(myRules.flatMap((r) => r.weekdays)).size;
  const beraterDefaults = {
    bufferMinutes: berater.defaultBufferMinutes,
    locationType: berater.defaultLocationType,
  };

  return (
    <div>
      <div className="mb-5">
        <h1 className="page-title">Verfügbarkeiten</h1>
        <p className="page-desc">
          {openDays === 0
            ? "Slots und Blockierungen verwalten"
            : `${openDays} Wochentag${openDays === 1 ? "" : "e"} mit Slots`}
        </p>
      </div>

      <WeekAvailability
        rules={myRules}
        dayBlocks={myDayBlocks}
        beraterId={currentBeraterId}
        onDayDoubleClick={(weekday, date) => setDayEdit({ weekday, date })}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <SlotDefineSection
          beraterDefaults={beraterDefaults}
          onSave={(value) => addRule(value)}
        />

        <DayBlockSection
          dayBlocks={myDayBlocks}
          onAdd={addDayBlock}
          onRemove={removeDayBlock}
        />
      </div>

      {dayEdit ? (
        <DayEditDialog
          weekday={dayEdit.weekday}
          date={dayEdit.date}
          rules={myRules}
          beraterDefaults={beraterDefaults}
          beraterId={currentBeraterId}
          onClose={() => setDayEdit(null)}
          onSave={(value) => addRule(value)}
          onUpdate={(ruleId, value) => updateRule(ruleId, value)}
          onDelete={deleteRule}
        />
      ) : null}
    </div>
  );
}
