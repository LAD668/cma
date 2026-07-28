"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import { clientFullName, formatCountdown, formatTimeRange } from "@/lib/data";
import { useCma } from "@/lib/store";
import type { Appointment, AvailabilitySlot } from "@/lib/types";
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

function StatusBadge({ status }: { status: Appointment["status"] }) {
  return <span className={STATUS_BADGE_CLASS[status]}>{STATUS_LABELS[status]}</span>;
}

function AppointmentRow({
  appointment,
  clientName,
  emphasize,
}: {
  appointment: Appointment;
  clientName: string;
  emphasize?: boolean;
}) {
  const online = appointment.locationType === "online";
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className={`font-bold tabular-nums ${emphasize ? "text-base" : "text-[13px]"}`}>
          {formatTimeRange(appointment.startsAt, appointment.endsAt)}
        </p>
        <StatusBadge status={appointment.status} />
      </div>
      <p className={`font-bold ${emphasize ? "text-xl" : "text-[15px]"}`}>{clientName}</p>
      <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
        <span>{appointment.terminart}</span>
        <span className={`inline-flex items-center gap-1 font-semibold ${online ? "text-info" : "text-ok"}`}>
          {online ? <IconOnline className="h-3.5 w-3.5" /> : <IconVorOrt className="h-3.5 w-3.5" />}
          {online ? "Online" : "Vor Ort"}
        </span>
      </div>
      {online && appointment.videoLink ? (
        <a
          href={appointment.videoLink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[12px] font-semibold text-accent"
        >
          Video starten →
        </a>
      ) : !online ? (
        <p className="text-[12px] text-muted">
          {[appointment.address, appointment.room].filter(Boolean).join(" · ") || "Adresse folgt"}
        </p>
      ) : null}
    </div>
  );
}

function toLocalInputValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function BlockPanel({
  open,
  onClose,
  slots,
  onBlock,
  onCreateBlocked,
}: {
  open: boolean;
  onClose: () => void;
  slots: AvailabilitySlot[];
  onBlock: (slotId: string, reason: string | null) => void;
  onCreateBlocked: (input: {
    startsAt: string;
    endsAt: string;
    blockReason: string | null;
  }) => void;
}) {
  const openSlots = useMemo(
    () =>
      slots
        .filter((s) => !s.isBlocked)
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [slots],
  );

  if (!open) return null;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const reason = String(data.get("reason") ?? "").trim() || null;
    const mode = String(data.get("mode") ?? "existing");
    if (mode === "existing") {
      const slotId = String(data.get("slotId") ?? "");
      if (!slotId) return;
      onBlock(slotId, reason);
    } else {
      onCreateBlocked({
        startsAt: new Date(String(data.get("startsAt"))).toISOString(),
        endsAt: new Date(String(data.get("endsAt"))).toISOString(),
        blockReason: reason,
      });
    }
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="surface mb-5 grid gap-3 p-5 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <span className="field-label">Modus</span>
        <select name="mode" className="field-input" defaultValue="existing">
          <option value="existing">Bestehenden Slot</option>
          <option value="new">Neuer Zeitraum</option>
        </select>
      </label>
      <label className="block sm:col-span-2">
        <span className="field-label">Slot</span>
        <select name="slotId" className="field-input" defaultValue="">
          <option value="">Wählen…</option>
          {openSlots.slice(0, 40).map((slot) => (
            <option key={slot.id} value={slot.id}>
              {formatTimeRange(slot.startsAt, slot.endsAt)} ·{" "}
              {new Intl.DateTimeFormat("de-CH", {
                weekday: "short",
                day: "numeric",
                month: "short",
              }).format(new Date(slot.startsAt))}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="field-label">Von</span>
        <input name="startsAt" type="datetime-local" defaultValue={toLocalInputValue()} className="field-input" />
      </label>
      <label className="block">
        <span className="field-label">Bis</span>
        <input
          name="endsAt"
          type="datetime-local"
          defaultValue={toLocalInputValue(new Date(Date.now() + 3600000).toISOString())}
          className="field-input"
        />
      </label>
      <label className="block sm:col-span-2">
        <span className="field-label">Grund</span>
        <input name="reason" className="field-input" placeholder="Optional" />
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn btn-accent">
          Blockieren
        </button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Abbrechen
        </button>
      </div>
    </form>
  );
}

export function DashboardView() {
  const {
    ready,
    todayAppointments,
    nextAppointment,
    getClient,
    weekAppointmentCount,
    utilizationPercent,
    noShowLast30Days,
    mySlots,
    blockSlot,
    addBlockedSlot,
    berater,
  } = useCma();

  const [now, setNow] = useState(() => Date.now());
  const [blockOpen, setBlockOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdownMs = nextAppointment
    ? new Date(nextAppointment.startsAt).getTime() - now
    : 0;

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  const firstName = berater.displayName.split(" ")[0] || "Berater";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Welcome back, {firstName}</h1>
          <p className="page-desc">Dein Überblick für heute</p>
        </div>
        <button type="button" onClick={() => setBlockOpen((v) => !v)} className="btn btn-primary">
          Blockieren
        </button>
      </div>

      <BlockPanel
        open={blockOpen}
        onClose={() => setBlockOpen(false)}
        slots={mySlots}
        onBlock={blockSlot}
        onCreateBlocked={addBlockedSlot}
      />

      <section className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="surface rounded-[20px] p-5">
          <p className="text-[13px] font-medium text-muted">Diese Woche</p>
          <p className="mt-3 text-3xl font-bold tabular-nums text-ink">{weekAppointmentCount}</p>
          <p className="mt-1 text-[12px] text-accent-ink">Termine</p>
        </div>
        <div className="surface rounded-[20px] p-5">
          <p className="text-[13px] font-medium text-muted">Auslastung</p>
          <p className="mt-3 text-3xl font-bold tabular-nums text-ink">{utilizationPercent}%</p>
          <p className="mt-1 text-[12px] text-ok">Slots gebucht</p>
        </div>
        <div className="surface rounded-[20px] p-5">
          <p className="text-[13px] font-medium text-muted">No-Shows</p>
          <p className="mt-3 text-3xl font-bold tabular-nums text-ink">{noShowLast30Days}</p>
          <p className="mt-1 text-[12px] text-muted">letzte 30 Tage</p>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        {nextAppointment ? (
          <section className="surface rounded-[20px] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="badge badge-info">Nächster Termin</span>
              <span className="rounded-full bg-dark px-3 py-1 text-[12px] font-bold tabular-nums text-white">
                in {formatCountdown(countdownMs)}
              </span>
            </div>
            <AppointmentRow
              appointment={nextAppointment}
              clientName={
                getClient(nextAppointment.clientId)
                  ? clientFullName(
                      getClient(nextAppointment.clientId)!.firstName,
                      getClient(nextAppointment.clientId)!.lastName,
                    )
                  : "Unbekannt"
              }
              emphasize
            />
          </section>
        ) : (
          <section className="surface rounded-[20px] px-5 py-10 text-[13px] text-muted">
            Kein anstehender Termin
          </section>
        )}

        <section className="surface overflow-hidden rounded-[20px]">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-[14px] font-bold">Heute</h2>
            <span className="badge badge-muted">{todayAppointments.length}</span>
          </div>
          {todayAppointments.length === 0 ? (
            <p className="px-5 py-8 text-[13px] text-muted">Keine Termine</p>
          ) : (
            <ul className="divide-y divide-line">
              {todayAppointments.map((appointment) => {
                const client = getClient(appointment.clientId);
                return (
                  <li key={appointment.id} className="px-5 py-4">
                    <AppointmentRow
                      appointment={appointment}
                      clientName={
                        client
                          ? clientFullName(client.firstName, client.lastName)
                          : "Unbekannt"
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
