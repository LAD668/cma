"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LoginView } from "@/components/LoginView";
import { useCma } from "@/lib/store";

function IconDashboard({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}

function IconKalender({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </svg>
  );
}

function IconVerfuegbarkeit({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function IconKlienten({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M15.5 19a4.5 4.5 0 0 1 5-4.2" />
    </svg>
  );
}

function IconNotification({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 9a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

function IconEinstellungen({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
      <circle cx="8" cy="7" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="14" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="10" cy="17" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconProfil({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19a7 7 0 0 1 14 0" />
    </svg>
  );
}

type NavItem = {
  href: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
};

const nav: NavItem[] = [
  { href: "/", label: "Dashboard", icon: IconDashboard },
  { href: "/kalender", label: "Kalender", icon: IconKalender },
  { href: "/verfuegbarkeiten", label: "Verfügbarkeiten", icon: IconVerfuegbarkeit },
  { href: "/clients", label: "Klienten", icon: IconKlienten },
];

const bottomNav: NavItem[] = [
  { href: "/einstellungen", label: "Einstellungen", icon: IconEinstellungen },
  { href: "/profil", label: "Profil", icon: IconProfil },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`flex min-w-fit items-center gap-3 rounded-full px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
        active
          ? "bg-accent-soft text-accent-ink shadow-sm"
          : "text-muted hover:bg-white hover:text-ink"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      <span>{item.label}</span>
    </Link>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Guten Morgen";
  if (h < 18) return "Guten Tag";
  return "Guten Abend";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { berater, ready, sessionActive } = useCma();
  const firstName = ready
    ? berater.displayName.split(" ")[0] || "Berater"
    : "…";

  if (ready && !sessionActive) {
    return <LoginView />;
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-bg text-ink lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-sidebar px-4 py-5 lg:h-full lg:w-[260px] lg:border-r lg:border-line lg:py-6">
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">
            CMA
          </span>
          <span className="text-[15px] font-bold tracking-tight">CMA</span>
        </Link>

        <div className="mb-6 hidden px-2 lg:block">
          <p className="text-[22px] leading-tight font-bold tracking-tight">
            {greeting()},
          </p>
          <p className="text-[22px] leading-tight font-bold tracking-tight text-accent">
            {firstName}!
          </p>
        </div>

        <p className="mb-2 hidden px-3 text-[11px] font-bold tracking-[0.14em] text-muted-2 uppercase lg:block">
          Menü
        </p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-1">
          {nav.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)
              }
            />
          ))}
        </nav>

        <div className="mt-5 hidden lg:mt-auto lg:block">
          <p className="mb-2 px-3 text-[11px] font-bold tracking-[0.14em] text-muted-2 uppercase">
            Konto
          </p>
          <nav className="flex flex-col gap-1">
            {bottomNav.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={pathname.startsWith(item.href)}
              />
            ))}
          </nav>
        </div>

        <nav className="mt-4 flex gap-1 border-t border-line pt-3 lg:hidden">
          {bottomNav.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={pathname.startsWith(item.href)}
            />
          ))}
        </nav>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-7">
          <p className="text-[13px] font-semibold text-muted">Praxis CMA</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-muted shadow-card transition hover:text-ink"
              aria-label="Benachrichtigungen"
            >
              <IconNotification className="h-[18px] w-[18px]" />
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-accent" />
            </button>
            <div className="hidden items-center gap-2.5 rounded-full bg-white py-1.5 pr-3 pl-1.5 shadow-card sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-dark text-[11px] font-bold text-white">
                {firstName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold">
                  {ready ? berater.displayName : "…"}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-5 sm:px-7">
          {children}
        </main>
      </div>
    </div>
  );
}
