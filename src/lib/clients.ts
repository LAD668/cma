import type { Appointment, Client, ClientNote } from "./types";

export interface MyClientRow {
  client: Client;
  appointmentCount: number;
  lastAppointmentAt: string | null;
}

export function clientFullName(client: Client): string {
  return `${client.firstName} ${client.lastName}`.trim();
}

export function getMyClientIds(
  beraterId: string,
  appointments: Appointment[],
): string[] {
  const ids = new Set<string>();
  for (const apt of appointments) {
    if (apt.beraterId === beraterId) {
      ids.add(apt.clientId);
    }
  }
  return [...ids];
}

export function buildMyClientRows(
  beraterId: string,
  clients: Client[],
  appointments: Appointment[],
): MyClientRow[] {
  const myApts = appointments.filter((a) => a.beraterId === beraterId);
  const byClient = new Map<string, Appointment[]>();

  for (const apt of myApts) {
    const list = byClient.get(apt.clientId) ?? [];
    list.push(apt);
    byClient.set(apt.clientId, list);
  }

  const rows: MyClientRow[] = [];
  for (const [clientId, apts] of byClient) {
    const client = clients.find((c) => c.id === clientId);
    if (!client) continue;
    const sorted = [...apts].sort(
      (a, b) =>
        new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
    );
    rows.push({
      client,
      appointmentCount: apts.length,
      lastAppointmentAt: sorted[0]?.startsAt ?? null,
    });
  }

  return rows.sort((a, b) =>
    clientFullName(a.client).localeCompare(clientFullName(b.client), "de"),
  );
}

export function filterClientRows(
  rows: MyClientRow[],
  query: string,
): MyClientRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(({ client }) => {
    const hay = `${client.firstName} ${client.lastName} ${client.email} ${client.phone}`.toLowerCase();
    return hay.includes(q);
  });
}

export function getAppointmentsForClient(
  beraterId: string,
  clientId: string,
  appointments: Appointment[],
): Appointment[] {
  return appointments
    .filter((a) => a.beraterId === beraterId && a.clientId === clientId)
    .sort(
      (a, b) =>
        new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
    );
}

export function getClientNoteBody(
  beraterId: string,
  clientId: string,
  notes: ClientNote[],
): string {
  return (
    notes.find((n) => n.beraterId === beraterId && n.clientId === clientId)
      ?.body ?? ""
  );
}

export function formatClientDate(iso: string): string {
  return new Intl.DateTimeFormat("de-CH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}
