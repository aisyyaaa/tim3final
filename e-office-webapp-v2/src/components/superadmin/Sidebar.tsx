"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Activity,
  Users,
  Layout,
  User,
  X,
} from "lucide-react";

import { usePathname, useRouter } from "next/navigation";
import { useUiPreferences } from "@/components/common/useUiPreferences";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type ProfileData = {
  name?: string;
  email?: string;
  pegawai?: { nip?: string; programStudi?: { name?: string } };
  mahasiswa?: { nim?: string; programStudi?: { name?: string } };
  userRole?: { role?: { name?: string } }[];
};

const roleLabels: Record<string, { id: string; en: string }> = {
  mahasiswa: { id: "Mahasiswa", en: "Student" },
  supervisor_akademik: { id: "Supervisor Akademik", en: "Academic Supervisor" },
  manager_tu: { id: "Manajer TU", en: "TU Manager" },
  upa: { id: "UPA", en: "UPA" },
  superadmin: { id: "Superadmin", en: "Superadmin" },
};

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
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

  const initials = useMemo(() => {
    const name = profile?.name ?? "Superadmin";
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "SA";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }, [profile?.name]);

  const isActive = (path: string) => pathname === path;

  const displayName = profile?.name ?? "Superadmin";
  const displayEmail = profile?.email ?? "-";
  const displayIdValue = profile?.pegawai?.nip ?? profile?.mahasiswa?.nim ?? "-";
  const displayIdLabel = profile?.pegawai?.nip ? t("employeeId") : t("studentId");
  const displayProdi = profile?.pegawai?.programStudi?.name ?? profile?.mahasiswa?.programStudi?.name ?? "-";
  const roleName = profile?.userRole?.[0]?.role?.name ?? "";
  const roleLabel = roleLabels[roleName]?.[lang as "id" | "en"] ?? "Superadmin";

  return (
    <>
      <aside className="w-64 bg-white border-r shadow-sm flex flex-col h-[calc(100vh-4rem)] sticky top-16">
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <ul className="space-y-1 text-sm text-gray-700">
            <li>
              <button
                onClick={() => router.push("/superadmin/dashboard")}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition ${
                  isActive("/superadmin/dashboard")
                    ? "bg-blue-100 text-blue-600 font-semibold"
                    : "hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{t("dashboard")} Superadmin</span>
              </button>
            </li>

            <li className="pt-3 mt-2 border-t border-gray-100"></li>

            <li>
              <button
                onClick={() => router.push("/superadmin/manajemen-user")}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition ${
                  isActive("/superadmin/manajemen-user")
                    ? "bg-blue-100 text-blue-600 font-semibold"
                    : "hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{t("manajemenUser")}</span>
              </button>
            </li>

            <li>
              <button
                onClick={() => router.push("/superadmin/monitoring-surat")}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition ${
                  isActive("/superadmin/monitoring-surat")
                    ? "bg-blue-100 text-blue-600 font-semibold"
                    : "hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>{t("monitoringSurat")}</span>
              </button>
            </li>

            <li>
              <button
                onClick={() => router.push("/superadmin/template-surat")}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition ${
                  isActive("/superadmin/template-surat")
                    ? "bg-blue-100 text-blue-600 font-semibold"
                    : "hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <Layout className="w-4 h-4" />
                <span>{t("templateSurat")}</span>
              </button>
            </li>

            <li>
              <button
                onClick={() => router.push("/superadmin/audit-log")}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition ${
                  isActive("/superadmin/audit-log")
                    ? "bg-blue-100 text-blue-600 font-semibold"
                    : "hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Audit Log</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="border-t border-gray-200 px-4 py-4">
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 text-left"
            onClick={() => setShowProfile(true)}
          >
            <div className="w-8 h-8 rounded-full bg-[#0A77C8] flex items-center justify-center text-white text-xs font-medium shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-700 truncate">{displayName}</p>
              <p className="text-xs text-gray-500 truncate">{displayEmail}</p>
            </div>
            <User className="h-4 w-4 text-slate-400 shrink-0" />
          </button>
          <button
            onClick={() => {
              const confirmed = window.confirm(t("logoutConfirm"));
              if (confirmed) router.push("/");
            }}
            className="w-full mt-1 px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-lg transition flex items-center justify-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            {t("logout")}
          </button>
        </div>
      </aside>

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
    </>
  );
}
