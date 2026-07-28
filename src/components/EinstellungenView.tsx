"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useCma } from "@/lib/store";
import type { SlotLocationType, VideoProvider } from "@/lib/types";
import { SLOT_LOCATION_LABELS, VIDEO_PROVIDER_LABELS } from "@/lib/types";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface p-4">
      <h2 className="mb-4 text-[13px] font-semibold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
      <span className="text-[13px] font-medium">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--accent)]"
      />
    </label>
  );
}

export function EinstellungenView() {
  const {
    ready,
    berater,
    updateBerater,
    changeLoginEmail,
    changePassword,
    connectVideoProvider,
    disconnectVideoProvider,
    logout,
    deleteAccount,
  } = useCma();

  const [emailDraft, setEmailDraft] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (ready) setEmailDraft(berater.loginEmail);
  }, [ready, berater.loginEmail]);

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    changeLoginEmail(emailDraft);
    setEmailSaved(true);
    window.setTimeout(() => setEmailSaved(false), 2000);
  }

  function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwörter stimmen nicht überein.");
      return;
    }
    const result = changePassword(currentPassword, newPassword);
    if (!result.ok) {
      setPasswordError(result.error ?? "Fehler");
      return;
    }
    setPasswordMessage("Geändert");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div>
      <h1 className="page-title mb-5">Einstellungen</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Konto">
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            <Field label="E-Mail">
              <input
                type="email"
                value={emailDraft}
                onChange={(e) => setEmailDraft(e.target.value)}
                className="field-input"
                required
              />
            </Field>
            <button type="submit" className="btn btn-primary">
              E-Mail speichern
            </button>
            {emailSaved ? <span className="badge badge-ok">Gespeichert</span> : null}
          </form>

          <form onSubmit={handlePasswordSubmit} className="space-y-3 border-t border-line pt-3">
            <Field label="Aktuelles Passwort">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="field-input"
              />
            </Field>
            <Field label="Neues Passwort">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="field-input"
              />
            </Field>
            <Field label="Bestätigen">
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="field-input"
              />
            </Field>
            {passwordError ? <p className="text-[12px] text-danger">{passwordError}</p> : null}
            {passwordMessage ? <span className="badge badge-ok">{passwordMessage}</span> : null}
            <button type="submit" className="btn btn-secondary">
              Passwort ändern
            </button>
          </form>
        </Section>

        <Section title="Kontakt (intern)">
          <Field label="Telefon">
            <input
              type="tel"
              value={berater.internalPhone}
              onChange={(e) => updateBerater({ internalPhone: e.target.value })}
              className="field-input"
            />
          </Field>
          <Field label="Notiz-E-Mail">
            <input
              type="email"
              value={berater.internalNoteEmail ?? ""}
              onChange={(e) =>
                updateBerater({
                  internalNoteEmail: e.target.value.trim() || null,
                })
              }
              className="field-input"
              placeholder="Optional"
            />
          </Field>
        </Section>

        <Section title="Benachrichtigungen">
          <Toggle
            label="Neue Buchung"
            checked={berater.notifyNewBooking}
            onChange={(checked) => updateBerater({ notifyNewBooking: checked })}
          />
          <Toggle
            label="Termin-Erinnerung"
            checked={berater.notifyBeforeAppointment}
            onChange={(checked) =>
              updateBerater({ notifyBeforeAppointment: checked })
            }
          />
          {berater.notifyBeforeAppointment ? (
            <Field label="Stunden vorher">
              <input
                type="number"
                min={1}
                max={168}
                value={berater.notifyBeforeHours}
                onChange={(e) =>
                  updateBerater({ notifyBeforeHours: Number(e.target.value) })
                }
                className="field-input max-w-[7rem]"
              />
            </Field>
          ) : null}
          <Toggle
            label="Stornierung"
            checked={berater.notifyClientCancellation}
            onChange={(checked) =>
              updateBerater({ notifyClientCancellation: checked })
            }
          />
        </Section>

        <Section title="Video & Defaults">
          <Field label="Provider">
            <select
              value={berater.videoProvider}
              onChange={(e) => {
                const provider = e.target.value as VideoProvider;
                updateBerater({
                  videoProvider: provider,
                  videoConnected: false,
                  videoAccountLabel: null,
                });
              }}
              className="field-input"
              disabled={berater.videoConnected}
            >
              {(Object.keys(VIDEO_PROVIDER_LABELS) as VideoProvider[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {VIDEO_PROVIDER_LABELS[key]}
                  </option>
                ),
              )}
            </select>
          </Field>
          {berater.videoConnected ? (
            <div className="flex items-center justify-between rounded-lg bg-ok-soft px-3 py-2.5">
              <span className="text-[13px] font-medium text-ok">
                {berater.videoAccountLabel}
              </span>
              <button type="button" className="btn btn-secondary" onClick={disconnectVideoProvider}>
                Trennen
              </button>
            </div>
          ) : berater.videoProvider !== "none" ? (
            <button type="button" className="btn btn-primary" onClick={connectVideoProvider}>
              Verbinden
            </button>
          ) : null}

          <Field label="Standard-Puffer (Min)">
            <input
              type="number"
              min={0}
              step={5}
              value={berater.defaultBufferMinutes}
              onChange={(e) =>
                updateBerater({ defaultBufferMinutes: Number(e.target.value) })
              }
              className="field-input max-w-[7rem]"
            />
          </Field>
          <Field label="Standard-Location">
            <select
              value={berater.defaultLocationType}
              onChange={(e) =>
                updateBerater({
                  defaultLocationType: e.target.value as SlotLocationType,
                })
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
          </Field>
        </Section>
      </div>

      <section className="surface mt-4 p-4">
        <h2 className="mb-4 text-[13px] font-semibold">Konto-Aktionen</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => logout()}
          >
            Abmelden
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              className="btn btn-secondary text-danger hover:bg-danger-soft"
              onClick={() => setConfirmDelete(true)}
            >
              Account löschen
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13px] text-danger">Wirklich löschen?</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmDelete(false)}
              >
                Abbrechen
              </button>
              <button
                type="button"
                className="btn bg-danger text-white hover:opacity-90"
                onClick={() => {
                  deleteAccount();
                  setConfirmDelete(false);
                }}
              >
                Endgültig löschen
              </button>
            </div>
          )}
        </div>
        <p className="mt-3 text-[12px] text-muted">
          Abmelden beendet die Sitzung. Account löschen setzt die lokalen Demo-Daten zurück.
        </p>
      </section>
    </div>
  );
}
