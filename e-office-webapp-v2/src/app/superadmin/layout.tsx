"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import Sidebar from "@/components/superadmin/Sidebar";
import { UiControls } from "@/components/common/UiControls";
import { useUiPreferences } from "@/components/common/useUiPreferences";

export default function SuperadminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showProfile, setShowProfile] = useState(false);
  const [profile, setProfile] = useState<{ name?: string; email?: string; pegawai?: { nip?: string; programStudi?: { name?: string } }; mahasiswa?: { nim?: string; programStudi?: { name?: string } }; userRole?: { role?: { name?: string } }[] } | null>(null);
  const { lang, t } = useUiPreferences();
  const roleLabels: Record<string, { id: string; en: string }> = {
    mahasiswa: { id: "Mahasiswa", en: "Student" },
    supervisor_akademik: { id: "Supervisor Akademik", en: "Academic Supervisor" },
    manager_tu: { id: "Manajer TU", en: "TU Manager" },
    upa: { id: "UPA", en: "UPA" },
    superadmin: { id: "Superadmin", en: "Superadmin" },
  };
  const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
  const noSidebarPages = ["/login", "/register", "/forgot-password"];
  const showSidebar = !noSidebarPages.includes(pathname || "");
  const displayName = profile?.name ?? "Superadmin";
  const displayEmail = profile?.email ?? "admin@fsm.undip.ac.id";
  const displayIdValue = profile?.pegawai?.nip ?? profile?.mahasiswa?.nim ?? "-";
  const displayIdLabel = profile?.pegawai?.nip ? t("employeeId") : t("studentId");
  const displayProdi = profile?.pegawai?.programStudi?.name ?? profile?.mahasiswa?.programStudi?.name ?? "-";
  const roleName = profile?.userRole?.[0]?.role?.name ?? "";
  const roleLabel = roleLabels[roleName]?.[lang as "id" | "en"] ?? "Superadmin";
  const initials = useMemo(() => {
    const parts = displayName.split(" ").filter(Boolean);
    const first = parts[0]?.[0] ?? "S";
    const second = parts[1]?.[0] ?? "A";
    return `${first}${second}`.toUpperCase();
  }, [displayName]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_BASE}/profile`, { credentials: "include" });
        if (!response.ok) return;
        const data = (await response.json()) as { name?: string; email?: string; pegawai?: { nip?: string }; mahasiswa?: { nim?: string }; userRole?: { role?: { name?: string } }[] };
        setProfile(data);
      } catch (error) {
        console.warn("Failed to load profile", error);
      }
    };
    loadProfile();
  }, [API_BASE]);

  return (
    <div className="min-h-screen bg-gray-50">
      {showSidebar ? (
        <>
          <header className="fixed top-0 left-0 right-0 z-50 flex h-16 w-full items-center justify-between bg-gradient-to-r from-[#0A77C8] to-[#1E90FF] px-4 md:px-6 text-white shadow-lg">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                className="rounded-lg p-2 hover:bg-white/10 transition"
                aria-label="Toggle sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/superadmin/dashboard" className="flex items-center gap-3">
                <Image
                  src="/logo-fsm.png"
                  alt="FSM UNDIP"
                  width={200}
                  height={60}
                  className="h-8 w-auto"
                  priority
                />
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-white/10 transition"
              >
                <div className="hidden text-right text-xs text-white/90 md:block">
                  <div className="font-semibold">{displayName}</div>
                  <div className="text-[11px] text-white/70">{displayEmail}</div>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-semibold">
                  {initials}
                </div>
              </button>
              <UiControls />
            </div>
          </header>

          <div className="flex pt-16">
            {sidebarOpen ? (
              <div className="fixed left-0 top-16 h-[calc(100vh-4rem)] z-40 bg-white border-r shadow-sm">
                <Sidebar />
              </div>
            ) : null}

            <main
              className={`flex-1 min-h-[calc(100vh-4rem)] transition-all duration-300 ${
                sidebarOpen ? "ml-0 md:ml-64" : "ml-0"
              }`}
            >
              <div className="p-4 md:p-6 max-w-7xl mx-auto">{children}</div>
            </main>
          </div>
        </>
      ) : (
        <main className="min-h-screen">{children}</main>
      )}

      {showProfile && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/40 px-4"
          style={{ zIndex: 9999 }}
          onClick={() => setShowProfile(false)}
        >
          <div className="w-full max-w-4xl rounded-2xl bg-[#F1F1F1] p-8 shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">{t("profileTitle")}</h2>
              <button type="button" className="rounded-full p-1 text-slate-500 hover:bg-slate-100" onClick={() => setShowProfile(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_1px_1fr]">
                <div className="flex items-center justify-center">
                  <div className="flex h-36 w-36 items-center justify-center rounded-full bg-[#0A77C8] text-white">
                    <span className="text-3xl font-bold">{initials}</span>
                  </div>
                </div>
                <div className="hidden h-full w-px bg-slate-300 md:block" />
                <div className="space-y-4">
                  <div className="text-lg font-semibold text-slate-900">{displayName}</div>
                  <div className="grid grid-cols-[120px_1fr] gap-y-3 text-sm text-slate-700">
                    <span className="text-slate-500">{t("name")}</span>
                    <span className="font-medium">{displayName}</span>
                    <span className="text-slate-500">{displayIdLabel}</span>
                    <span className="font-medium">{displayIdValue}</span>
                    <span className="text-slate-500">{t("program")}</span>
                    <span className="font-medium">{displayProdi}</span>
                    <span className="text-slate-500">{t("email")}</span>
                    <span className="font-medium">{displayEmail}</span>
                    <span className="text-slate-500">{t("role")}</span>
                    <span>
                      <span className="inline-flex rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold text-white">
                        {roleLabel}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="mt-4 self-end rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                    onClick={() => { setShowProfile(false); router.push("/"); }}
                  >
                    {t("logout")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
