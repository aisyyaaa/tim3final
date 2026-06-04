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
  pegawai?: { nip?: string };
  mahasiswa?: { nim?: string };
  userRole?: { role?: { name?: string } }[];
};

function formatRole(role?: string) {
  if (!role) return "-";
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-slate-500">{label}</span>
      <span className="text-slate-800">{value}</span>
    </div>
  );
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useUiPreferences();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_BASE}/profile`, {
          credentials: "include",
        });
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
    const parts = name.trim().split(" ");
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "SA";
  }, [profile?.name]);

  const isActive = (path: string) => pathname === path;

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
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-medium shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-700 truncate">{profile?.name ?? "Superadmin"}</p>
              <p className="text-xs text-gray-500 truncate">{profile?.email ?? "admin@fsm.undip.ac.id"}</p>
            </div>
            <User className="h-4 w-4 text-slate-400 shrink-0" />
          </button>
          <button
            onClick={() => {
              const confirmed = window.confirm(t("logoutConfirm"));
              if (confirmed) {
                router.push("/");
              }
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setShowProfile(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">{t("profileTitle")}</h2>
              <button
                type="button"
                onClick={() => setShowProfile(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-semibold">
                {initials}
              </div>
              <div className="w-full space-y-3 text-sm">
                <ProfileRow label={t("name")} value={profile?.name ?? "-"} />
                <ProfileRow label={t("email")} value={profile?.email ?? "-"} />
                <ProfileRow label={t("employeeId")} value={profile?.pegawai?.nip ?? profile?.mahasiswa?.nim ?? "-"} />
                <div className="flex items-center gap-3">
                  <span className="w-24 text-slate-500">{t("role")}</span>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    {formatRole(profile?.userRole?.[0]?.role?.name) || "Superadmin"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                onClick={() => {
                  setShowProfile(false);
                  const confirmed = window.confirm(t("logoutConfirm"));
                  if (confirmed) router.push("/");
                }}
              >
                <LogOut className="h-4 w-4" />
                {t("logout")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
