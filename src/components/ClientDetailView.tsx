"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clientFullName, formatClientDate } from "@/lib/clients";
import { formatTimeRange } from "@/lib/data";
import { useCma } from "@/lib/store";
import { STATUS_BADGE_CLASS, STATUS_LABELS } from "@/lib/types";

export function ClientDetailView({ clientId }: { clientId: string }) {
  const {
    ready,
    isMyClient,
    getClient,
    getClientAppointments,
    getClientNote,
    updateClientNote,
  } = useCma();

  const client = getClient(clientId);
  const appointments = getClientAppointments(clientId);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (ready && isMyClient(clientId)) {
      setNotes(getClientNote(clientId));
    }
  }, [ready, clientId, isMyClient, getClientNote]);

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  if (!client || !isMyClient(clientId)) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">Nicht gefunden</p>
        <Link href="/clients" className="mt-3 inline-block text-[13px] text-accent">
          ← Zurück
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/clients" className="mb-4 inline-block text-[13px] text-muted hover:text-accent">
        ← Klienten
      </Link>

      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent-ink">
          {client.firstName[0]}
          {client.lastName[0]}
        </div>
        <div>
          <h1 className="page-title">{clientFullName(client)}</h1>
          <p className="text-[13px] text-muted">
            {client.email} · {client.phone}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="surface overflow-hidden">
          <div className="border-b border-line px-4 py-2.5">
            <h2 className="text-[13px] font-semibold">Termine</h2>
          </div>
          {appointments.length === 0 ? (
            <p className="px-4 py-6 text-[13px] text-muted">Keine Termine</p>
          ) : (
            <ul className="divide-y divide-line">
              {appointments.map((apt) => {
                const past = new Date(apt.startsAt).getTime() < Date.now();
                return (
                  <li key={apt.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-[13px] font-semibold">
                        {formatClientDate(apt.startsAt)}
                      </p>
                      <p className="text-[12px] text-muted">
                        {formatTimeRange(apt.startsAt, apt.endsAt)} · {apt.terminart}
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
        </section>

        <section className="surface p-4">
          <h2 className="mb-1 text-[13px] font-semibold">Private Notizen</h2>
          <p className="mb-3 text-[11px] text-muted">Nur für dich sichtbar</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => updateClientNote(clientId, notes)}
            rows={10}
            className="field-input"
            placeholder="Notizen…"
          />
        </section>
      </div>
    </div>
  );
}
