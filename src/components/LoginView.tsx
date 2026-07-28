"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useCma } from "@/lib/store";

export function LoginView() {
  const { ready, berater, login } = useCma();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && berater.loginEmail) {
      setEmail(berater.loginEmail);
    }
  }, [ready, berater.loginEmail]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLoginError(null);
    const result = login(email, password);
    if (!result.ok) {
      setLoginError(result.error ?? "Anmeldung fehlgeschlagen");
      setSubmitting(false);
      return;
    }
    setPassword("");
    setSubmitting(false);
  }

  return (
    <div className="login-screen relative flex min-h-screen overflow-hidden bg-bg text-ink">
      <div className="pointer-events-none absolute inset-0">
        <div className="login-orb login-orb-a" />
        <div className="login-orb login-orb-b" />
        <div className="login-grid" />
      </div>

      <div className="relative z-10 flex w-full flex-col lg:flex-row">
        <aside className="login-brand flex flex-1 flex-col justify-between px-8 py-10 sm:px-12 lg:max-w-[48%] lg:px-16 lg:py-14">
          <div className="login-fade-up flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-[13px] font-bold text-white shadow-card">
              CMA
            </span>
            <div>
              <p className="text-[15px] font-bold tracking-tight">CMA</p>
              <p className="text-[12px] text-muted">Counseling Management</p>
            </div>
          </div>

          <div className="my-12 max-w-md lg:my-0">
            <p className="login-fade-up login-delay-1 text-[12px] font-bold tracking-[0.16em] text-accent-ink uppercase">
              Berater-Portal
            </p>
            <h1 className="login-fade-up login-delay-2 mt-3 text-[2.6rem] leading-[1.05] font-bold tracking-[-0.04em] sm:text-[3.2rem]">
              Dein ruhiger
              <span className="block text-accent">Arbeitsraum</span>
            </h1>
            <p className="login-fade-up login-delay-3 mt-4 max-w-sm text-[15px] leading-relaxed text-muted">
              Termine, Verfügbarkeiten und Klienten — klar organisiert für den
              Praxisalltag.
            </p>

            <ul className="login-fade-up login-delay-4 mt-8 space-y-3">
              {[
                "Kalender & Slot-Planung",
                "Klienten auf einen Blick",
                "Absenzen & Verfügbarkeiten",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-[13px] font-medium">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft text-[10px] font-bold text-accent-ink">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="login-fade-up login-delay-5 hidden text-[12px] text-muted lg:block">
            Praxis CMA · Sicherer Zugang für Berater
          </p>
        </aside>

        <main className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <form
            onSubmit={handleSubmit}
            className="login-fade-up login-delay-2 surface w-full max-w-[420px] rounded-[28px] p-7 sm:p-8"
          >
            <div className="mb-7">
              <h2 className="text-[1.65rem] font-bold tracking-tight">Anmelden</h2>
              <p className="mt-1.5 text-[13px] text-muted">
                Melde dich mit deinem Berater-Konto an.
              </p>
            </div>

            <label className="mb-3.5 block">
              <span className="field-label">E-Mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
                autoComplete="username"
                placeholder="berater@cma-praxis.ch"
                required
              />
            </label>

            <label className="mb-2 block">
              <span className="field-label">Passwort</span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field-input pr-16"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[12px] font-semibold text-muted hover:text-ink"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            <div className="mb-5 flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-[12px] text-muted">
                <input type="checkbox" className="h-3.5 w-3.5 accent-[var(--accent)]" />
                Angemeldet bleiben
              </label>
              <span className="text-[12px] font-semibold text-accent-ink">
                Passwort vergessen?
              </span>
            </div>

            {loginError ? (
              <p className="mb-4 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger">
                {loginError}
              </p>
            ) : (
              <p className="mb-4 text-[12px] text-muted">
                Demo: <span className="font-semibold text-ink">demo1234</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-accent w-full justify-center py-3 text-[14px]"
            >
              {submitting ? "Wird angemeldet…" : "Anmelden"}
            </button>

            <p className="mt-6 text-center text-[12px] text-muted">
              Noch kein Zugang?{" "}
              <span className="font-semibold text-ink">Admin kontaktieren</span>
            </p>
          </form>
        </main>
      </div>
    </div>
  );
}
