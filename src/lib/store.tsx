"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyRecurringDayBlocks,
  canDeleteSlot,
  generateSlotsFromRule,
  isSameLocalDay,
} from "./availability";
import {
  buildMyClientRows,
  getAppointmentsForClient,
  getClientNoteBody,
  type MyClientRow,
} from "./clients";
import {
  createId,
  getWeekRange,
  normalizeAppointment,
  normalizeBerater,
  normalizeClientNote,
  normalizeDayBlock,
  normalizeRule,
  normalizeSlot,
  seedData,
  SESSION_KEY,
  STORAGE_KEY,
} from "./data";
import type {
  Appointment,
  AppointmentStatus,
  AvailabilityRule,
  AvailabilitySlot,
  BeraterSettings,
  BeraterProfileFields,
  Client,
  ClientNote,
  CmaData,
  DayBlock,
  DayBlockScope,
  PracticeTerminart,
  Weekday,
} from "./types";

interface CmaContextValue {
  ready: boolean;
  currentBeraterId: string;
  clients: Client[];
  appointments: Appointment[];
  availabilitySlots: AvailabilitySlot[];
  availabilityRules: AvailabilityRule[];
  clientNotes: ClientNote[];
  practiceTerminarten: PracticeTerminart[];
  berater: BeraterSettings;
  updateBerater: (patch: Partial<BeraterSettings>) => void;
  updateProfile: (patch: BeraterProfileFields) => void;
  changeLoginEmail: (email: string) => void;
  changePassword: (current: string, next: string) => { ok: boolean; error?: string };
  connectVideoProvider: () => void;
  disconnectVideoProvider: () => void;
  getClient: (id: string) => Client | undefined;
  myClientRows: MyClientRow[];
  isMyClient: (clientId: string) => boolean;
  getClientAppointments: (clientId: string) => Appointment[];
  getClientNote: (clientId: string) => string;
  updateClientNote: (clientId: string, body: string) => void;
  myAppointments: Appointment[];
  mySlots: AvailabilitySlot[];
  myRules: AvailabilityRule[];
  myDayBlocks: DayBlock[];
  todayAppointments: Appointment[];
  nextAppointment: Appointment | null;
  weekAppointmentCount: number;
  utilizationPercent: number;
  noShowLast30Days: number;
  blockSlot: (slotId: string, reason: string | null) => void;
  unblockSlot: (slotId: string) => void;
  blockDay: (day: Date, reason: string | null) => void;
  addDayBlock: (input: {
    date: string;
    scope: DayBlockScope;
    reason: string | null;
  }) => DayBlock;
  removeDayBlock: (id: string) => void;
  addBlockedSlot: (input: {
    startsAt: string;
    endsAt: string;
    blockReason: string | null;
  }) => AvailabilitySlot;
  updateAppointment: (
    id: string,
    patch: Partial<
      Pick<Appointment, "status" | "sessionNotes" | "videoLink">
    >,
  ) => void;
  setAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  addRule: (
    input: Omit<AvailabilityRule, "id" | "createdAt" | "beraterId">,
  ) => AvailabilityRule;
  updateRule: (
    id: string,
    input: Omit<AvailabilityRule, "id" | "createdAt" | "beraterId">,
  ) => void;
  deleteRule: (id: string) => void;
  sessionActive: boolean;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  deleteAccount: () => void;
}

function loadSession(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { active?: boolean };
    return parsed.active !== false;
  } catch {
    return true;
  }
}

function saveSession(active: boolean) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify({ active }));
}

const CmaContext = createContext<CmaContextValue | null>(null);

function loadData(): CmaData {
  if (typeof window === "undefined") return seedData;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData;
    const parsed = JSON.parse(raw) as Partial<CmaData>;
    return {
      currentBeraterId: parsed.currentBeraterId ?? seedData.currentBeraterId,
      clients: parsed.clients ?? seedData.clients,
      appointments: (parsed.appointments ?? seedData.appointments).map((a) =>
        normalizeAppointment(a),
      ),
      availabilitySlots: (
        parsed.availabilitySlots ?? seedData.availabilitySlots
      ).map((s) => normalizeSlot(s)),
      availabilityRules: (
        parsed.availabilityRules ?? seedData.availabilityRules
      ).map((r) => normalizeRule(r)),
      dayBlocks: (parsed.dayBlocks ?? seedData.dayBlocks).map((b) =>
        normalizeDayBlock(b),
      ),
      clientNotes: (parsed.clientNotes ?? seedData.clientNotes).map((n) =>
        normalizeClientNote(n),
      ),
      beraters: (parsed.beraters ?? seedData.beraters).map((b) =>
        normalizeBerater(b),
      ),
      practiceTerminarten:
        parsed.practiceTerminarten ?? seedData.practiceTerminarten,
    };
  } catch {
    return seedData;
  }
}

export function CmaProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CmaData>(seedData);
  const [ready, setReady] = useState(false);
  const [sessionActive, setSessionActive] = useState(true);

  useEffect(() => {
    setData(loadData());
    setSessionActive(loadSession());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, ready]);

  useEffect(() => {
    if (!ready) return;
    saveSession(sessionActive);
  }, [sessionActive, ready]);

  const beraterId = data.currentBeraterId;

  const myAppointments = useMemo(
    () => data.appointments.filter((a) => a.beraterId === beraterId),
    [data.appointments, beraterId],
  );

  const mySlots = useMemo(
    () => data.availabilitySlots.filter((s) => s.beraterId === beraterId),
    [data.availabilitySlots, beraterId],
  );

  const myRules = useMemo(
    () => data.availabilityRules.filter((r) => r.beraterId === beraterId),
    [data.availabilityRules, beraterId],
  );

  const myDayBlocks = useMemo(
    () => data.dayBlocks.filter((b) => b.beraterId === beraterId),
    [data.dayBlocks, beraterId],
  );

  const berater = useMemo(() => {
    const found = data.beraters.find((b) => b.id === beraterId);
    if (!found) {
      return normalizeBerater({ id: beraterId });
    }
    return found;
  }, [data.beraters, beraterId]);

  const myClientRows = useMemo(
    () =>
      buildMyClientRows(beraterId, data.clients, data.appointments),
    [beraterId, data.clients, data.appointments],
  );

  const myClientIds = useMemo(
    () => new Set(myClientRows.map((r) => r.client.id)),
    [myClientRows],
  );

  const todayAppointments = useMemo(() => {
    const now = new Date();
    return myAppointments
      .filter((a) => isSameLocalDay(a.startsAt, now))
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      );
  }, [myAppointments]);

  const nextAppointment = useMemo(() => {
    const now = Date.now();
    const upcoming = myAppointments
      .filter(
        (a) =>
          new Date(a.startsAt).getTime() >= now &&
          a.status !== "abgesagt" &&
          a.status !== "durchgefuehrt" &&
          a.status !== "no_show",
      )
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      );
    return upcoming[0] ?? null;
  }, [myAppointments]);

  const { weekAppointmentCount, utilizationPercent } = useMemo(() => {
    const { start, end } = getWeekRange();
    const startMs = start.getTime();
    const endMs = end.getTime();

    const weekApts = myAppointments.filter((a) => {
      const t = new Date(a.startsAt).getTime();
      return t >= startMs && t < endMs && a.status !== "abgesagt";
    });

    const weekSlots = mySlots.filter((s) => {
      const t = new Date(s.startsAt).getTime();
      return t >= startMs && t < endMs && !s.isBlocked;
    });

    const available = weekSlots.length;
    const booked = weekApts.length;
    const percent =
      available === 0 ? 0 : Math.round((booked / available) * 100);

    return {
      weekAppointmentCount: weekApts.length,
      utilizationPercent: Math.min(percent, 100),
    };
  }, [myAppointments, mySlots]);

  const noShowLast30Days = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return myAppointments.filter(
      (a) =>
        a.status === "no_show" && new Date(a.startsAt).getTime() >= cutoff,
    ).length;
  }, [myAppointments]);

  const getClient = useCallback(
    (id: string) => data.clients.find((c) => c.id === id),
    [data.clients],
  );

  const blockSlot = useCallback((slotId: string, reason: string | null) => {
    setData((prev) => ({
      ...prev,
      availabilitySlots: prev.availabilitySlots.map((s) =>
        s.id === slotId
          ? { ...s, isBlocked: true, blockReason: reason }
          : s,
      ),
    }));
  }, []);

  const unblockSlot = useCallback((slotId: string) => {
    setData((prev) => ({
      ...prev,
      availabilitySlots: prev.availabilitySlots.map((s) =>
        s.id === slotId
          ? { ...s, isBlocked: false, blockReason: null }
          : s,
      ),
    }));
  }, []);

  const blockDay = useCallback(
    (day: Date, reason: string | null) => {
      setData((prev) => ({
        ...prev,
        availabilitySlots: prev.availabilitySlots.map((s) =>
          s.beraterId === beraterId && isSameLocalDay(s.startsAt, day)
            ? { ...s, isBlocked: true, blockReason: reason }
            : s,
        ),
      }));
    },
    [beraterId],
  );

  const addDayBlock = useCallback(
    (input: { date: string; scope: DayBlockScope; reason: string | null }) => {
      const dayDate = new Date(`${input.date}T12:00:00`);
      const weekday = dayDate.getDay() as Weekday;
      const block: DayBlock = {
        id: createId("dblock"),
        beraterId: data.currentBeraterId,
        scope: input.scope,
        blockedDate: input.scope === "once" ? input.date : null,
        weekday,
        reason: input.reason,
        createdAt: new Date().toISOString(),
      };

      setData((prev) => {
        let availabilitySlots = prev.availabilitySlots;
        const label = input.reason ?? "Geblockt";

        if (input.scope === "once") {
          availabilitySlots = availabilitySlots.map((s) =>
            s.beraterId === beraterId && isSameLocalDay(s.startsAt, dayDate)
              ? { ...s, isBlocked: true, blockReason: label }
              : s,
          );
        } else {
          availabilitySlots = availabilitySlots.map((s) => {
            if (s.beraterId !== beraterId) return s;
            if ((new Date(s.startsAt).getDay() as Weekday) !== weekday) {
              return s;
            }
            return { ...s, isBlocked: true, blockReason: label };
          });
        }

        return {
          ...prev,
          dayBlocks: [...prev.dayBlocks, block],
          availabilitySlots,
        };
      });

      return block;
    },
    [beraterId, data.currentBeraterId],
  );

  const removeDayBlock = useCallback(
    (id: string) => {
      setData((prev) => {
        const block = prev.dayBlocks.find((b) => b.id === id);
        if (!block) return prev;

        let availabilitySlots = prev.availabilitySlots;
        if (block.scope === "once" && block.blockedDate) {
          const dayDate = new Date(`${block.blockedDate}T12:00:00`);
          availabilitySlots = availabilitySlots.map((s) =>
            s.beraterId === block.beraterId &&
            isSameLocalDay(s.startsAt, dayDate) &&
            s.isBlocked
              ? { ...s, isBlocked: false, blockReason: null }
              : s,
          );
        } else {
          availabilitySlots = availabilitySlots.map((s) => {
            if (s.beraterId !== block.beraterId || !s.isBlocked) return s;
            if ((new Date(s.startsAt).getDay() as Weekday) !== block.weekday) {
              return s;
            }
            return { ...s, isBlocked: false, blockReason: null };
          });
        }

        return {
          ...prev,
          dayBlocks: prev.dayBlocks.filter((b) => b.id !== id),
          availabilitySlots,
        };
      });
    },
    [],
  );

  const addBlockedSlot = useCallback(
    (input: {
      startsAt: string;
      endsAt: string;
      blockReason: string | null;
    }) => {
      const slot: AvailabilitySlot = {
        id: createId("slot"),
        beraterId: data.currentBeraterId,
        ruleId: null,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        isBlocked: true,
        blockReason: input.blockReason,
        bufferMinutes: 0,
        locationType: "beides",
      };
      setData((prev) => ({
        ...prev,
        availabilitySlots: [...prev.availabilitySlots, slot],
      }));
      return slot;
    },
    [data.currentBeraterId],
  );

  const updateAppointment = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<Appointment, "status" | "sessionNotes" | "videoLink">
      >,
    ) => {
      setData((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === id ? { ...a, ...patch, id: a.id } : a,
        ),
      }));
    },
    [],
  );

  const setAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus) => {
      updateAppointment(id, { status });
    },
    [updateAppointment],
  );

  const addRule = useCallback(
    (input: Omit<AvailabilityRule, "id" | "createdAt" | "beraterId">) => {
      const rule: AvailabilityRule = {
        ...input,
        id: createId("rule"),
        beraterId: data.currentBeraterId,
        createdAt: new Date().toISOString(),
        weekdays: [...input.weekdays] as Weekday[],
      };
      setData((prev) => {
        const slots = applyRecurringDayBlocks(
          generateSlotsFromRule(rule),
          prev.dayBlocks,
          data.currentBeraterId,
        );
        return {
          ...prev,
          availabilityRules: [...prev.availabilityRules, rule],
          availabilitySlots: [...prev.availabilitySlots, ...slots],
        };
      });
      return rule;
    },
    [data.currentBeraterId],
  );

  const updateRule = useCallback(
    (
      id: string,
      input: Omit<AvailabilityRule, "id" | "createdAt" | "beraterId">,
    ) => {
      setData((prev) => {
        const existing = prev.availabilityRules.find((r) => r.id === id);
        if (!existing) return prev;

        const updated: AvailabilityRule = {
          ...existing,
          ...input,
          id: existing.id,
          beraterId: existing.beraterId,
          createdAt: existing.createdAt,
          weekdays: [...input.weekdays] as Weekday[],
        };

        const keepSlots = prev.availabilitySlots.filter((s) => {
          if (s.ruleId !== id) return true;
          return !canDeleteSlot(s, prev.appointments);
        });

        const newSlots = generateSlotsFromRule(updated);
        const keepKeys = new Set(
          keepSlots
            .filter((s) => s.ruleId === id)
            .map((s) => `${s.startsAt}|${s.endsAt}`),
        );
        const filteredNew = applyRecurringDayBlocks(
          newSlots.filter(
            (s) => !keepKeys.has(`${s.startsAt}|${s.endsAt}`),
          ),
          prev.dayBlocks,
          existing.beraterId,
        );

        return {
          ...prev,
          availabilityRules: prev.availabilityRules.map((r) =>
            r.id === id ? updated : r,
          ),
          availabilitySlots: [...keepSlots, ...filteredNew],
        };
      });
    },
    [],
  );

  const deleteRule = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      availabilityRules: prev.availabilityRules.filter((r) => r.id !== id),
      availabilitySlots: prev.availabilitySlots.filter((s) => {
        if (s.ruleId !== id) return true;
        return !canDeleteSlot(s, prev.appointments);
      }),
    }));
  }, []);

  const isMyClient = useCallback(
    (clientId: string) => myClientIds.has(clientId),
    [myClientIds],
  );

  const getClientAppointments = useCallback(
    (clientId: string) =>
      getAppointmentsForClient(beraterId, clientId, data.appointments),
    [beraterId, data.appointments],
  );

  const getClientNote = useCallback(
    (clientId: string) =>
      getClientNoteBody(beraterId, clientId, data.clientNotes),
    [beraterId, data.clientNotes],
  );

  const updateClientNote = useCallback(
    (clientId: string, body: string) => {
      setData((prev) => {
        const existing = prev.clientNotes.find(
          (n) => n.beraterId === beraterId && n.clientId === clientId,
        );
        if (existing) {
          return {
            ...prev,
            clientNotes: prev.clientNotes.map((n) =>
              n.id === existing.id
                ? { ...n, body, updatedAt: new Date().toISOString() }
                : n,
            ),
          };
        }
        const note: ClientNote = {
          id: createId("cnote"),
          beraterId,
          clientId,
          body,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          clientNotes: [...prev.clientNotes, note],
        };
      });
    },
    [beraterId],
  );

  const updateBerater = useCallback(
    (patch: Partial<BeraterSettings>) => {
      setData((prev) => ({
        ...prev,
        beraters: prev.beraters.some((b) => b.id === beraterId)
          ? prev.beraters.map((b) =>
              b.id === beraterId ? { ...b, ...patch, id: b.id } : b,
            )
          : [...prev.beraters, { ...normalizeBerater({ id: beraterId }), ...patch }],
      }));
    },
    [beraterId],
  );

  const updateProfile = useCallback(
    (patch: BeraterProfileFields) => {
      updateBerater({
        displayName: patch.displayName.trim(),
        photoUrl: patch.photoUrl,
        bio: patch.bio.trim(),
        specializations: patch.specializations
          .map((s) => s.trim())
          .filter(Boolean),
        offeredTerminartIds: patch.offeredTerminartIds,
      });
    },
    [updateBerater],
  );

  const changeLoginEmail = useCallback(
    (email: string) => {
      updateBerater({ loginEmail: email.trim() });
    },
    [updateBerater],
  );

  const changePassword = useCallback(
    (current: string, next: string) => {
      if (berater.password !== current) {
        return { ok: false, error: "Aktuelles Passwort ist falsch." };
      }
      if (next.length < 8) {
        return { ok: false, error: "Neues Passwort muss mindestens 8 Zeichen haben." };
      }
      updateBerater({ password: next });
      return { ok: true };
    },
    [berater.password, updateBerater],
  );

  const connectVideoProvider = useCallback(() => {
    const label =
      berater.videoProvider === "zoom"
        ? "Zoom (persönlich)"
        : berater.videoProvider === "google_meet"
          ? "Google Meet (persönlich)"
          : null;
    if (!label) return;
    updateBerater({ videoConnected: true, videoAccountLabel: label });
  }, [berater.videoProvider, updateBerater]);

  const disconnectVideoProvider = useCallback(() => {
    updateBerater({ videoConnected: false, videoAccountLabel: null });
  }, [updateBerater]);

  const login = useCallback(
    (email: string, password: string) => {
      const found = data.beraters.find(
        (b) =>
          b.loginEmail.toLowerCase() === email.trim().toLowerCase() &&
          b.password === password,
      );
      if (!found) {
        return { ok: false, error: "E-Mail oder Passwort falsch." };
      }
      setData((prev) => ({ ...prev, currentBeraterId: found.id }));
      setSessionActive(true);
      return { ok: true };
    },
    [data.beraters],
  );

  const logout = useCallback(() => {
    setSessionActive(false);
  }, []);

  const deleteAccount = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setData(seedData);
    setSessionActive(false);
  }, []);

  const value = useMemo<CmaContextValue>(
    () => ({
      ready,
      currentBeraterId: beraterId,
      clients: data.clients,
      appointments: data.appointments,
      availabilitySlots: data.availabilitySlots,
      availabilityRules: data.availabilityRules,
      clientNotes: data.clientNotes,
      practiceTerminarten: data.practiceTerminarten,
      berater,
      updateBerater,
      updateProfile,
      changeLoginEmail,
      changePassword,
      connectVideoProvider,
      disconnectVideoProvider,
      getClient,
      myClientRows,
      isMyClient,
      getClientAppointments,
      getClientNote,
      updateClientNote,
      myAppointments,
      mySlots,
      myRules,
      myDayBlocks,
      todayAppointments,
      nextAppointment,
      weekAppointmentCount,
      utilizationPercent,
      noShowLast30Days,
      blockSlot,
      unblockSlot,
      blockDay,
      addDayBlock,
      removeDayBlock,
      addBlockedSlot,
      updateAppointment,
      setAppointmentStatus,
      addRule,
      updateRule,
      deleteRule,
      sessionActive,
      login,
      logout,
      deleteAccount,
    }),
    [
      ready,
      beraterId,
      data,
      getClient,
      myClientRows,
      isMyClient,
      myAppointments,
      mySlots,
      myRules,
      myDayBlocks,
      todayAppointments,
      nextAppointment,
      weekAppointmentCount,
      utilizationPercent,
      noShowLast30Days,
      blockSlot,
      unblockSlot,
      blockDay,
      addDayBlock,
      removeDayBlock,
      addBlockedSlot,
      updateAppointment,
      setAppointmentStatus,
      addRule,
      updateRule,
      deleteRule,
      getClientAppointments,
      getClientNote,
      berater,
      updateBerater,
      updateProfile,
      changeLoginEmail,
      changePassword,
      connectVideoProvider,
      disconnectVideoProvider,
      sessionActive,
      login,
      logout,
      deleteAccount,
    ],
  );

  return <CmaContext.Provider value={value}>{children}</CmaContext.Provider>;
}

export function useCma(): CmaContextValue {
  const ctx = useContext(CmaContext);
  if (!ctx) {
    throw new Error("useCma must be used within CmaProvider");
  }
  return ctx;
}
