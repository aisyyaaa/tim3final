"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { UiControls } from "@/components/common/UiControls";
import { useUiPreferences } from "@/components/common/useUiPreferences";
import { NotificationBell } from "@/components/common/NotificationBell";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type ProfileData = {
  name?: string;
  email?: string;
  mahasiswa?: { nim?: string; programStudi?: { name?: string } };
  pegawai?: { nip?: string; programStudi?: { name?: string } };
  userRole?: { role?: { name?: string } }[];
};

const roleLabels: Record<string, { id: string; en: string }> = {
  mahasiswa: { id: "Mahasiswa", en: "Student" },
  supervisor_akademik: { id: "Supervisor Akademik", en: "Academic Supervisor" },
  manager_tu: { id: "Manajer TU", en: "TU Manager" },
  upa: { id: "UPA", en: "UPA" },
  superadmin: { id: "Superadmin", en: "Superadmin" },
};

function getInitials(name?: string): string {
  if (!name) return "UP";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "UP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

interface UPANavbarProps {
  onMenuClick?: () => void;
}

export function UPANavbar({ onMenuClick }: UPANavbarProps) {
  const router = useRouter();
  const { lang, t } = useUiPreferences();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_BASE}/profile`, { credentials: "include" });
        if (!response.ok) return;
        const data = (await response.json()) as ProfileData;
        setProfile(data);
      } catch (error) {
        console.warn("Failed to load profile", error);
      }
    };
    loadProfile();
  }, []);

  const initials = useMemo(() => getInitials(profile?.name), [profile?.name]);
  const displayName = profile?.name ?? "UPA";
  const displayEmail = profile?.email ?? "-";
  const displayIdValue = profile?.pegawai?.nip ?? profile?.mahasiswa?.nim ?? "-";
  const displayIdLabel = profile?.pegawai?.nip ? t("employeeId") : t("studentId");
  const displayProdi = profile?.pegawai?.programStudi?.name ?? profile?.mahasiswa?.programStudi?.name ?? "-";
  const roleName = profile?.userRole?.[0]?.role?.name ?? "";
  const roleLabel = roleLabels[roleName]?.[lang as "id" | "en"] ?? t("upaRole");

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 flex h-16 w-full items-center justify-between bg-gradient-to-r from-[#0A77C8] to-[#1E90FF] px-4 md:px-6 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="p-2 hover:bg-white/10 rounded-lg transition"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-6 w-6" />
          </button>
          <Link href="/UPA/dashboard" className="flex items-center gap-3">
            <Image src="/logo-fsm.png" alt="FSM UNDIP" width={180} height={50} className="h-10 w-auto" priority />
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <UiControls />
          <NotificationBell />
          <button
            type="button"
            className="flex items-center gap-2 rounded-full p-1 hover:bg-white/10"
            onClick={() => setShowProfile(true)}
          >
            <span className="hidden sm:block text-sm font-semibold">{roleLabel}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 font-bold hover:bg-white/30 transition shadow">
              {initials}
            </div>
          </button>
        </div>
      </header>

      {showProfile ? (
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
      ) : null}
    </>
  );
}
