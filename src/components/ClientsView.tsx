"use client";

import { useMemo, useState } from "react";
import {
  clientFullName,
  filterClientRows,
  formatClientDate,
} from "@/lib/clients";
import { formatTimeRange } from "@/lib/data";
import { useCma } from "@/lib/store";
import type { Appointment, Client } from "@/lib/types";
import { STATUS_BADGE_CLASS, STATUS_LABELS } from "@/lib/types";

function ClientInfoPanel({
  client,
  appointments,
  onClose,
}: {
  client: Client;
  appointments: Appointment[];
  onClose: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-dark/20 backdrop-blur-[2px]"
        aria-label="Panel schließen"
        onClick={onClose}
      />
      <aside className="fixed top-3 right-3 bottom-3 z-50 flex w-[min(100%-1.5rem,28rem)] flex-col rounded-[24px] bg-white shadow-card">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-bold text-accent-ink">
              {client.firstName[0]}
              {client.lastName[0]}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-wide text-muted uppercase">
                Klient
              </p>
              <h2 className="truncate text-[18px] font-bold tracking-tight">
                {clientFullName(client)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-5">
          <div>
            <p className="field-label">Kontakt</p>
            <p className="text-[13px] font-medium">{client.email}</p>
            <p className="mt-1 text-[13px] text-muted">{client.phone}</p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="field-label mb-0">Termine</p>
              <span className="text-[13px] font-bold text-accent-ink">
                {appointments.length}
              </span>
            </div>
            {appointments.length === 0 ? (
              <p className="text-[13px] text-muted">Keine Termine</p>
            ) : (
              <ul className="divide-y divide-line">
                {appointments.map((apt) => {
                  const past = new Date(apt.startsAt).getTime() < Date.now();
                  return (
                    <li
                      key={apt.id}
                      className="flex items-start justify-between gap-2 py-3 first:pt-0"
                    >
                      <div>
                        <p className="text-[13px] font-bold">
                          {formatClientDate(apt.startsAt)}
                        </p>
                        <p className="text-[12px] text-muted">
                          {formatTimeRange(apt.startsAt, apt.endsAt)} ·{" "}
                          {apt.terminart}
                        </p>
                      </div>
                      {past ? (
                        <span className={STATUS_BADGE_CLASS[apt.status]}>
                          {STATUS_LABELS[apt.status]}
                        </span>
                      ) : (
                        <span className="badge badge-info">Anstehend</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export function ClientsView() {
  const { ready, myClientRows, getClientAppointments } = useCma();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterClientRows(myClientRows, query),
    [myClientRows, query],
  );

  const selected = filtered.find((row) => row.client.id === selectedId)?.client
    ?? myClientRows.find((row) => row.client.id === selectedId)?.client;

  const appointments = selectedId ? getClientAppointments(selectedId) : [];

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Klienten</h1>
          <p className="page-desc">Klicke auf einen Klienten für Details</p>
        </div>
        <span className="badge badge-info">{filtered.length}</span>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Suchen…"
        className="field-input mb-4 max-w-sm"
      />

      {filtered.length === 0 ? (
        <p className="surface rounded-[20px] px-5 py-10 text-[13px] text-muted">
          Keine Treffer
        </p>
      ) : (
        <ul className="surface divide-y divide-line overflow-hidden rounded-[20px]">
          {filtered.map(({ client, appointmentCount, lastAppointmentAt }) => (
            <li key={client.id}>
              <button
                type="button"
                onClick={() => setSelectedId(client.id)}
                className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-hover ${
                  selectedId === client.id ? "bg-accent-soft/40" : ""
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-bold text-accent-ink">
                  {client.firstName[0]}
                  {client.lastName[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">
                    {clientFullName(client)}
                  </p>
                  <p className="truncate text-[12px] text-muted">{client.email}</p>
                </div>
                <div className="shrink-0 text-right text-[12px]">
                  <p className="font-bold text-accent-ink">
                    {appointmentCount} Termine
                  </p>
                  <p className="text-muted">
                    {lastAppointmentAt
                      ? formatClientDate(lastAppointmentAt)
                      : "—"}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected ? (
        <ClientInfoPanel
          client={selected}
          appointments={appointments}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </div>
  );
}
