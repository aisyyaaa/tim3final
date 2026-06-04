 "use client";

import type { LucideIcon } from "lucide-react";
import { LogOut, NotebookText, User, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useUiPreferences } from "@/components/common/useUiPreferences";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type ProfileData = {
  name?: string;
  email?: string;
  mahasiswa?: { nim?: string };
  pegawai?: { nip?: string };
  userRole?: { role?: { name?: string } }[];
};

type SidebarProps = {
  active?: "surat-saya" | "draft-surat" | "ajukan";
};

type PersuratanItem = {
  key: "surat-saya" | "draft-surat";
  label: string;
  icon: LucideIcon;
  href: string;
};

const persuratanItems: PersuratanItem[] = [
  { key: "surat-saya", label: "Surat saya", icon: NotebookText, href: "/mahasiswa/surat-saya" },
  { key: "draft-surat", label: "Draft surat", icon: NotebookText, href: "/mahasiswa/draft-surat" },
];

function formatRole(role?: string) {
  if (!role) return "-";
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StudentSidebar({ active }: SidebarProps) {
  const router = useRouter();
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
    const name = profile?.name ?? "Mahasiswa";
    const parts = name.trim().split(" ");
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "MS";
  }, [profile?.name]);

  return (
    <>
      <aside className="sticky top-16 flex h-[calc(100vh-64px)] w-64 flex-col border-r border-slate-200 bg-white">
        <nav className="flex-1 space-y-1 p-4 text-sm text-gray-700">
          {persuratanItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            const label =
              item.key === "surat-saya"
                ? t("suratSaya")
                : item.key === "draft-surat"
                ? t("draftSurat")
                : item.label;

            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 transition ${
                  isActive ? "bg-blue-100 text-blue-600 font-medium" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t px-4 py-4">
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 text-left"
            onClick={() => setShowProfile(true)}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-medium shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-700 truncate">{profile?.name ?? "Mahasiswa"}</p>
              <p className="text-xs text-gray-500 truncate">{profile?.email ?? "mahasiswa@ak007.test"}</p>
            </div>
            <User className="h-4 w-4 text-slate-400 shrink-0" />
          </button>
          <button
            type="button"
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            onClick={() => {
              const confirmed = window.confirm(t("logoutConfirm"));
              if (confirmed) {
                router.push("/");
              }
            }}
          >
            <LogOut className="h-4 w-4" />
            {t("logout")}
          </button>
        </div>
      </aside>

      {showProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setShowProfile(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">{t("profileTitle")}</h2>
              <button type="button" onClick={() => setShowProfile(false)} className="text-slate-400 hover:text-slate-700">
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
                <ProfileRow label="NIM" value={profile?.mahasiswa?.nim ?? profile?.pegawai?.nip ?? "-"} />
                <div className="flex items-center gap-3">
                  <span className="w-24 text-slate-500">{t("role")}</span>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    {formatRole(profile?.userRole?.[0]?.role?.name) || "Mahasiswa"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-slate-500">{label}</span>
      <span className="text-slate-800">{value}</span>
    </div>
  );
}
