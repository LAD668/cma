"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  calendarDayMinutes,
  calendarHeightPx,
  clientFullName,
  computeDaySegments,
  formatTime,
  formatTimeRange,
  heightPx,
  isSameLocalDay,
  startOfWeek,
  topPx,
  CAL_DAY_END_HOUR,
  CAL_DAY_START_HOUR,
  CAL_PX_PER_MINUTE,
  type FreeSegment,
} from "@/lib/data";
import { useCma } from "@/lib/store";
import type { Appointment, AppointmentStatus, Client } from "@/lib/types";
import { STATUS_BADGE_CLASS, STATUS_LABELS } from "@/lib/types";

function IconOnline({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 10l4.5-3.5v11L15 14" />
      <rect x="3" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

function IconVorOrt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

const APT_BLOCK: Record<AppointmentStatus, string> = {
  bestaetigt: "bg-accent text-white shadow-sm",
  abgesagt: "bg-danger-soft text-danger line-through",
  durchgefuehrt: "bg-hover text-muted",
  no_show: "bg-warn-soft text-ink",
};

function HourLabels({ pxPerMinute }: { pxPerMinute: number }) {
  const hours = [];
  for (let h = CAL_DAY_START_HOUR; h <= CAL_DAY_END_HOUR; h++) hours.push(h);
  return (
    <div
      className="relative w-14 shrink-0"
      style={{ height: calendarHeightPx(pxPerMinute) }}
    >
      {hours.map((h) => {
        const isFirst = h === CAL_DAY_START_HOUR;
        const isLast = h === CAL_DAY_END_HOUR;
        return (
          <div
            key={h}
            className={`absolute right-3 text-[11px] font-medium tabular-nums text-muted-2 ${
              isFirst
                ? "top-0"
                : isLast
                  ? "bottom-0"
                  : "-translate-y-1/2"
            }`}
            style={
              isFirst || isLast
                ? undefined
                : { top: (h - CAL_DAY_START_HOUR) * 60 * pxPerMinute }
            }
          >
            {String(h).padStart(2, "0")}:00
          </div>
        );
      })}
    </div>
  );
}

function GridLines({ pxPerMinute }: { pxPerMinute: number }) {
  const hours = CAL_DAY_END_HOUR - CAL_DAY_START_HOUR;
  return (
    <>
      {Array.from({ length: hours + 1 }, (_, i) => (
        <div
          key={i}
          className="pointer-events-none absolute right-0 left-0 border-t border-line"
          style={{ top: i * 60 * pxPerMinute }}
        />
      ))}
    </>
  );
}

function AppointmentBlock({
  appointment,
  clientName,
  compact,
  pxPerMinute,
  onClick,
}: {
  appointment: Appointment;
  clientName: string;
  compact?: boolean;
  pxPerMinute: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`absolute right-1.5 left-1.5 z-20 overflow-hidden rounded-xl px-2 py-1.5 text-left transition hover:brightness-95 ${APT_BLOCK[appointment.status]}`}
      style={{
        top: topPx(appointment.startsAt, pxPerMinute),
        height: Math.max(
          heightPx(appointment.startsAt, appointment.endsAt, pxPerMinute),
          28,
        ),
      }}
    >
      <p className="truncate text-[10px] font-semibold leading-tight opacity-90">
        {formatTime(appointment.startsAt)}
      </p>
      <p className="truncate text-[12px] font-bold leading-tight">{clientName}</p>
      {!compact ? (
        <div className="mt-0.5 flex items-center gap-1 text-[10px] opacity-85">
          <span className="truncate">{appointment.terminart}</span>
          {appointment.locationType === "online" ? (
            <IconOnline className="h-3 w-3 shrink-0" />
          ) : (
            <IconVorOrt className="h-3 w-3 shrink-0" />
          )}
        </div>
      ) : (
        <span className="mt-0.5 inline-flex opacity-90">
          {appointment.locationType === "online" ? (
            <IconOnline className="h-3 w-3" />
          ) : (
            <IconVorOrt className="h-3 w-3" />
          )}
        </span>
      )}
    </button>
  );
}

function DayColumn({
  day,
  appointments,
  getClientName,
  compact,
  pxPerMinute,
  onSelectAppointment,
  onSelectFree,
}: {
  day: Date;
  appointments: Appointment[];
  getClientName: (clientId: string) => string;
  compact?: boolean;
  pxPerMinute: number;
  onSelectAppointment: (a: Appointment) => void;
  onSelectFree: (segment: FreeSegment) => void;
}) {
  const { mySlots, myAppointments } = useCma();
  const segments = useMemo(
    () => computeDaySegments(day, mySlots, myAppointments),
    [day, mySlots, myAppointments],
  );
  const dayApts = appointments.filter((a) => isSameLocalDay(a.startsAt, day));

  return (
    <div
      className="relative min-w-0 flex-1 border-l border-line first:border-l-0"
      style={{ height: calendarHeightPx(pxPerMinute) }}
    >
      <GridLines pxPerMinute={pxPerMinute} />

      {segments.blocked.map((slot) => (
        <div
          key={slot.id}
          className="absolute right-1.5 left-1.5 z-10 rounded-xl bg-danger-soft/60 px-2 py-1"
          style={{
            top: topPx(slot.startsAt, pxPerMinute),
            height: heightPx(slot.startsAt, slot.endsAt, pxPerMinute),
          }}
        >
          <p className="text-[10px] font-bold text-danger">Geblockt</p>
          {!compact && slot.blockReason ? (
            <p className="truncate text-[10px] text-danger/70">{slot.blockReason}</p>
          ) : null}
        </div>
      ))}

      {segments.buffers.map((buf) => (
        <div
          key={buf.id}
          className="pointer-events-none absolute right-1.5 left-1.5 z-[11] rounded-lg bg-hover/80"
          style={{
            top: topPx(buf.startsAt, pxPerMinute),
            height: heightPx(buf.startsAt, buf.endsAt, pxPerMinute),
          }}
          title="Puffer"
        />
      ))}

      {segments.free.map((seg) => (
        <button
          type="button"
          key={seg.id}
          onClick={() => onSelectFree(seg)}
          className="absolute right-1.5 left-1.5 z-[12] rounded-xl border border-dashed border-accent/30 bg-accent-soft/40 px-2 py-1 text-left transition hover:border-accent hover:bg-accent-soft"
          style={{
            top: topPx(seg.startsAt, pxPerMinute),
            height: heightPx(seg.startsAt, seg.endsAt, pxPerMinute),
          }}
        >
          <p className="text-[10px] font-semibold text-accent-ink">Frei</p>
          {!compact ? (
            <p className="text-[10px] tabular-nums text-accent/70">
              {formatTime(seg.startsAt)}–{formatTime(seg.endsAt)}
            </p>
          ) : null}
        </button>
      ))}

      {dayApts.map((apt) => (
        <AppointmentBlock
          key={apt.id}
          appointment={apt}
          clientName={getClientName(apt.clientId)}
          compact={compact}
          pxPerMinute={pxPerMinute}
          onClick={() => onSelectAppointment(apt)}
        />
      ))}
    </div>
  );
}

function DetailPanel({
  appointment,
  client,
  onClose,
  onUpdate,
}: {
  appointment: Appointment;
  client: Client | undefined;
  onClose: () => void;
  onUpdate: (
    id: string,
    patch: Partial<Pick<Appointment, "status">>,
  ) => void;
}) {
  const [status, setStatus] = useState<AppointmentStatus>(appointment.status);

  useEffect(() => {
    setStatus(appointment.status);
  }, [appointment]);

  const isOnline = appointment.locationType === "online";

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-dark/20 backdrop-blur-[2px]"
        aria-label="Panel schließen"
        onClick={onClose}
      />
      <aside className="fixed top-3 right-3 bottom-3 z-50 flex w-[min(100%-1.5rem,26rem)] flex-col rounded-[24px] bg-white shadow-card">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-muted uppercase">Termin</p>
            <h2 className="text-[18px] font-bold tracking-tight">
              {client ? clientFullName(client.firstName, client.lastName) : "Unbekannt"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-hover text-muted hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-5">
          <div className="rounded-2xl bg-bg p-4">
            <p className="text-[15px] font-bold">
              {formatTimeRange(appointment.startsAt, appointment.endsAt)}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {new Intl.DateTimeFormat("de-CH", {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date(appointment.startsAt))}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={STATUS_BADGE_CLASS[status]}>{STATUS_LABELS[status]}</span>
              <span className={`badge ${isOnline ? "badge-info" : "badge-ok"}`}>
                {isOnline ? "Online" : "Vor Ort"}
              </span>
              <span className="badge badge-muted">{appointment.terminart}</span>
            </div>
          </div>

          {client ? (
            <div>
              <p className="field-label">Kontakt</p>
              <p className="text-[13px] font-medium">{client.email}</p>
              <p className="text-[13px] text-muted">{client.phone}</p>
            </div>
          ) : null}

          <div>
            <p className="field-label">Status</p>
            <select
              value={status}
              onChange={(e) => {
                const next = e.target.value as AppointmentStatus;
                setStatus(next);
                onUpdate(appointment.id, { status: next });
              }}
              className="field-input"
            >
              {(Object.keys(STATUS_LABELS) as AppointmentStatus[]).map((key) => (
                <option key={key} value={key}>
                  {STATUS_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          {isOnline ? (
            <div>
              <p className="field-label">Video</p>
              {appointment.videoLink ? (
                <div className="space-y-3">
                  <p className="break-all text-[12px] text-muted">{appointment.videoLink}</p>
                  <a
                    href={appointment.videoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-accent"
                  >
                    Sitzung starten
                  </a>
                </div>
              ) : (
                <p className="text-[13px] text-muted">Link noch nicht verfügbar</p>
              )}
            </div>
          ) : (
            <div>
              <p className="field-label">Ort</p>
              <p className="text-[13px]">{appointment.address || "Adresse fehlt"}</p>
              {appointment.room ? (
                <p className="mt-1 text-[13px] text-muted">{appointment.room}</p>
              ) : null}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function BlockFreeDialog({
  segment,
  onClose,
  onBlock,
  onCreateBlocked,
}: {
  segment: FreeSegment;
  onClose: () => void;
  onBlock: (slotId: string, reason: string | null) => void;
  onCreateBlocked: (input: {
    startsAt: string;
    endsAt: string;
    blockReason: string | null;
  }) => void;
}) {
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const reason = String(data.get("reason") ?? "").trim() || null;
    const scope = String(data.get("scope") ?? "segment");
    if (scope === "full") onBlock(segment.slotId, reason);
    else
      onCreateBlocked({
        startsAt: segment.startsAt,
        endsAt: segment.endsAt,
        blockReason: reason,
      });
    onClose();
  }

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-dark/20 backdrop-blur-[2px]"
        aria-label="Dialog schließen"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="fixed top-1/2 left-1/2 z-50 w-[min(100%-2rem,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-[24px] bg-white p-6 shadow-card"
      >
        <h3 className="text-[18px] font-bold tracking-tight">Blockieren</h3>
        <p className="mt-1 text-[13px] text-muted">
          {formatTimeRange(segment.startsAt, segment.endsAt)}
        </p>

        <label className="mt-4 block">
          <span className="field-label">Umfang</span>
          <select name="scope" defaultValue="segment" className="field-input">
            <option value="segment">Nur dieses Fenster</option>
            <option value="full">Ganzer Slot</option>
          </select>
        </label>

        <label className="mt-3 block">
          <span className="field-label">Grund</span>
          <input name="reason" className="field-input" placeholder="Optional" />
        </label>

        <div className="mt-5 flex gap-2">
          <button type="submit" className="btn btn-accent">
            Blockieren
          </button>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Abbrechen
          </button>
        </div>
      </form>
    </>
  );
}

export function CalendarView() {
  const {
    ready,
    myAppointments,
    getClient,
    updateAppointment,
    blockSlot,
    addBlockedSlot,
  } = useCma();

  const [view, setView] = useState<"day" | "week">("week");
  const [anchor, setAnchor] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [freeToBlock, setFreeToBlock] = useState<FreeSegment | null>(null);
  const [pxPerMinute, setPxPerMinute] = useState(CAL_PX_PER_MINUTE);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;

    const update = () => {
      const height = el.clientHeight;
      if (height <= 0) return;
      setPxPerMinute(height / calendarDayMinutes());
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready]);

  const days = useMemo(() => {
    if (view === "day") return [anchor];
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [view, anchor]);

  const title = useMemo(() => {
    if (view === "day") {
      return new Intl.DateTimeFormat("de-CH", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(anchor);
    }
    const start = startOfWeek(anchor);
    const end = addDays(start, 6);
    const fmt = new Intl.DateTimeFormat("de-CH", {
      day: "numeric",
      month: "short",
    });
    return `${fmt.format(start)} – ${fmt.format(end)}`;
  }, [view, anchor]);

  function goToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setAnchor(d);
  }

  function shift(delta: number) {
    setAnchor((prev) => addDays(prev, view === "day" ? delta : delta * 7));
  }

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex shrink-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="page-title">Kalender</h1>
          <p className="page-desc">{title}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full bg-white p-1 shadow-card">
            <button
              type="button"
              onClick={() => setView("day")}
              className={`rounded-full px-4 py-2 text-[13px] font-bold ${
                view === "day" ? "bg-dark text-white" : "text-muted hover:text-ink"
              }`}
            >
              Tag
            </button>
            <button
              type="button"
              onClick={() => setView("week")}
              className={`rounded-full px-4 py-2 text-[13px] font-bold ${
                view === "week" ? "bg-dark text-white" : "text-muted hover:text-ink"
              }`}
            >
              Woche
            </button>
          </div>
          <button type="button" onClick={() => shift(-1)} className="btn btn-secondary">
            ←
          </button>
          <button type="button" onClick={goToday} className="btn btn-accent">
            Heute
          </button>
          <button type="button" onClick={() => shift(1)} className="btn btn-secondary">
            →
          </button>
        </div>
      </div>

      <div className="surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px]">
        <div className="flex min-w-[760px] shrink-0 border-b border-line bg-bg/50">
          <div className="w-14 shrink-0" />
          {days.map((day) => {
            const isToday =
              day.getFullYear() === new Date().getFullYear() &&
              day.getMonth() === new Date().getMonth() &&
              day.getDate() === new Date().getDate();
            return (
              <div
                key={day.toISOString()}
                className="min-w-0 flex-1 px-2 py-3 text-center"
              >
                <p className="text-[11px] font-bold tracking-wide text-muted uppercase">
                  {new Intl.DateTimeFormat("de-CH", { weekday: "short" }).format(day)}
                </p>
                <p
                  className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-[14px] font-bold ${
                    isToday ? "bg-accent text-white" : "text-ink"
                  }`}
                >
                  {day.getDate()}
                </p>
              </div>
            );
          })}
        </div>

        <div ref={bodyRef} className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex min-w-[760px]" style={{ height: "100%" }}>
            <HourLabels pxPerMinute={pxPerMinute} />
            {days.map((day) => (
              <DayColumn
                key={day.toISOString()}
                day={day}
                appointments={myAppointments}
                getClientName={(id) => {
                  const c = getClient(id);
                  return c ? clientFullName(c.firstName, c.lastName) : "Unbekannt";
                }}
                compact={view === "week"}
                pxPerMinute={pxPerMinute}
                onSelectAppointment={setSelected}
                onSelectFree={setFreeToBlock}
              />
            ))}
          </div>
        </div>
      </div>

      {selected ? (
        <DetailPanel
          appointment={selected}
          client={getClient(selected.clientId)}
          onClose={() => setSelected(null)}
          onUpdate={(id, patch) => {
            updateAppointment(id, patch);
            setSelected((prev) =>
              prev && prev.id === id ? { ...prev, ...patch } : prev,
            );
          }}
        />
      ) : null}

      {freeToBlock ? (
        <BlockFreeDialog
          segment={freeToBlock}
          onClose={() => setFreeToBlock(null)}
          onBlock={blockSlot}
          onCreateBlocked={addBlockedSlot}
        />
      ) : null}
    </div>
  );
}
