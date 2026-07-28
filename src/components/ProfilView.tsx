"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useCma } from "@/lib/store";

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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfilView() {
  const { ready, berater, updateProfile } = useCma();
  const [displayName, setDisplayName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [bio, setBio] = useState("");
  const [specializationsText, setSpecializationsText] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!ready) return;
    setDisplayName(berater.displayName);
    setPhotoUrl(berater.photoUrl ?? "");
    setBio(berater.bio);
    setSpecializationsText(berater.specializations.join(", "));
  }, [ready, berater]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    updateProfile({
      displayName,
      photoUrl: photoUrl.trim() || null,
      bio,
      specializations: specializationsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      offeredTerminartIds: berater.offeredTerminartIds,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  }

  if (!ready) {
    return <div className="py-16 text-center text-muted">Laden…</div>;
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="page-title">Profil</h1>
        {saved ? <span className="badge badge-ok">Gespeichert</span> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[200px_1fr]">
        <aside className="surface p-4">
          {photoUrl.trim() ? (
            <img
              src={photoUrl.trim()}
              alt={displayName || "Foto"}
              className="mb-3 h-28 w-28 rounded-xl object-cover"
            />
          ) : (
            <div className="mb-3 flex h-28 w-28 items-center justify-center rounded-xl bg-accent-soft text-xl font-bold text-accent-ink">
              {initials(displayName || "B")}
            </div>
          )}
          <p className="font-semibold">{displayName || "Ohne Namen"}</p>
          <p className="mt-1 text-[12px] text-muted">
            {specializationsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .join(" · ") || "—"}
          </p>
        </aside>

        <form onSubmit={handleSubmit} className="surface space-y-4 p-4">
          <Field label="Name">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="field-input"
              required
            />
          </Field>
          <Field label="Bio">
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              className="field-input"
            />
          </Field>
          <Field label="Spezialisierungen">
            <input
              type="text"
              value={specializationsText}
              onChange={(e) => setSpecializationsText(e.target.value)}
              className="field-input"
              placeholder="Angst, Trauer…"
            />
          </Field>

          <button type="submit" className="btn btn-primary">
            Speichern
          </button>
        </form>
      </div>
    </div>
  );
}
