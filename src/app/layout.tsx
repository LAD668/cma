import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { CmaProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "CMA — Counseling Management Application",
  description:
    "Calm workspace for counselors to manage clients, sessions, and clinical notes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="min-h-full font-sans text-ink">
        <CmaProvider>
          <AppShell>{children}</AppShell>
        </CmaProvider>
      </body>
    </html>
  );
}
