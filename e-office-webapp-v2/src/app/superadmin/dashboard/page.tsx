"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, Clock, XCircle, Activity } from "lucide-react";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type DashboardResponse = {
  stats: {
    totalSurat: number;
    totalUser: number;
    suratPending: number;
    suratDitolak: number;
    roleCounts: Record<string, number>;
  };
  statusSummary: { status: string; label: string; count: number }[];
  activityLogs: {
    id: string;
    status: string;
    note: string;
    actorName: string;
    actorRole: string;
    createdAt: string;
  }[];
};

const StatCard = ({ title, value, icon: Icon, children, trend, onClick }: any) => (
  <Card
    className="border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer"
    onClick={onClick}
  >
    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
      <CardTitle className="text-sm font-medium text-gray-600">{title}</CardTitle>
      <Icon className="w-5 h-5 text-gray-400" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      {trend ? <p className="text-xs text-green-600 mt-1">{trend} hari ini</p> : null}
      {children}
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await fetch(`${API_BASE}/superadmin/dashboard`, {
          credentials: "include",
        });
        if (!response.ok) {
          setData(null);
          return;
        }
        const result = (await response.json()) as DashboardResponse;
        setData(result);
      } finally {
        setIsLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const roleBreakdown = useMemo(() => {
    const raw = data?.stats.roleCounts ?? {};
    const normalizedCounts = Object.entries(raw).reduce<Record<string, number>>((acc, [key, value]) => {
      const normalized = key
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "_");
      const resolved =
        normalized === "manajer_tu" ? "manager_tu" :
        normalized === "supervisor" ? "supervisor_akademik" :
        normalized;
      acc[resolved] = (acc[resolved] ?? 0) + value;
      return acc;
    }, {});

    const roles = [
      { key: "mahasiswa", label: "Mahasiswa" },
      { key: "supervisor_akademik", label: "Supervisor Akademik" },
      { key: "manager_tu", label: "Manajer TU" },
      { key: "upa", label: "UPA" },
      { key: "superadmin", label: "Superadmin" },
    ];

    return roles.map((role) => ({
      label: role.label,
      value: normalizedCounts[role.key] ?? 0,
    }));
  }, [data]);

  const chartData = useMemo(() => {
    const summary = data?.statusSummary ?? [];
    if (!summary.length) return [];
    const countByStatus = Object.fromEntries(summary.map((s) => [s.status, s.count]));
    return [
      {
        status: "PENDING",
        label: "Di Supervisor",
        sublabel: "Menunggu review",
        count: countByStatus["PENDING"] ?? 0,
        color: "bg-blue-500",
      },
      {
        status: "IN_PROGRESS",
        label: "Di Mahasiswa",
        sublabel: "Sedang revisi",
        count: countByStatus["IN_PROGRESS"] ?? 0,
        color: "bg-orange-400",
      },
      {
        status: "COMPLETED",
        label: "Di Manajer TU",
        sublabel: "Menunggu TTD",
        count: countByStatus["COMPLETED"] ?? 0,
        color: "bg-teal-500",
      },
      {
        status: "UPA_REVIEW",
        label: "Di UPA",
        sublabel: "Menunggu nomor",
        count: countByStatus["UPA_REVIEW"] ?? 0,
        color: "bg-amber-400",
      },
      {
        status: "DONE",
        label: "Selesai",
        sublabel: "Sudah diterima",
        count: countByStatus["DONE"] ?? 0,
        color: "bg-green-500",
      },
      {
        status: "REJECTED",
        label: "Ditolak",
        sublabel: "Spv / Manajer TU",
        count: (countByStatus["REJECTED"] ?? 0) + (countByStatus["MANAGER_REJECTED"] ?? 0),
        color: "bg-red-500",
      },
    ];
  }, [data]);

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard / Dashboard Superadmin</h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitoring seluruh aktivitas sistem persuratan Fakultas Sains dan Matematika.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Surat"
          value={data?.stats.totalSurat?.toLocaleString() ?? (isLoading ? "..." : "0")}
          icon={FileText}
          onClick={() => router.push("/superadmin/monitoring-surat")}
        />

        <Card
          className="border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer"
          onClick={() => router.push("/superadmin/manajemen-user")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-gray-600">Total User</CardTitle>
            <Users className="w-5 h-5 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{data?.stats.totalUser ?? (isLoading ? "..." : "0")}</div>
            <ul className="text-xs text-gray-600 mt-2 space-y-1">
              {roleBreakdown.map((role) => (
                <li key={role.label} className="flex justify-between">
                  <span>{role.label}</span>
                  <span className="font-medium">{role.value}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <StatCard
          title="Surat Pending"
          value={data?.stats.suratPending ?? (isLoading ? "..." : "0")}
          icon={Clock}
          onClick={() => router.push("/superadmin/monitoring-surat?status=Pending")}
        />
        <StatCard
          title="Surat Ditolak"
          value={data?.stats.suratDitolak ?? (isLoading ? "..." : "0")}
          icon={XCircle}
          onClick={() => router.push("/superadmin/monitoring-surat?status=Ditolak")}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Grafik Penggunaan Sistem</CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-sm text-gray-400">
                {isLoading ? "Memuat data..." : "Belum ada data"}
              </div>
            ) : (
              <div className="flex items-end justify-around gap-1 border-b border-l border-gray-200 px-2" style={{ height: "192px" }}>
                {chartData.map((item) => {
                  const maxValue = Math.max(1, ...chartData.map((e) => e.count));
                  const heightPx = Math.max(6, (item.count / maxValue) * 150);
                  return (
                    <div key={item.status} className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold text-gray-700">{item.count}</span>
                      <div className={`w-10 rounded-t-md ${item.color}`} style={{ height: `${heightPx}px` }} />
                      <span className="text-[10px] font-semibold text-gray-700 text-center leading-tight w-16">{item.label}</span>
                      <span className="text-[9px] text-gray-400 text-center leading-tight w-16">{item.sublabel}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Ringkasan Status Surat</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {chartData.length === 0 ? (
                <p className="text-sm text-gray-400">{isLoading ? "Memuat..." : "Belum ada data"}</p>
              ) : chartData.map((item) => {
                const maxValue = Math.max(1, ...chartData.map((e) => e.count));
                return (
                  <div key={item.status} className="flex items-center gap-3 text-xs">
                    <div className="w-28 shrink-0">
                      <div className="font-semibold text-gray-700">{item.label}</div>
                      <div className="text-[10px] text-gray-400">{item.sublabel}</div>
                    </div>
                    <div className="flex-1 rounded-full bg-gray-200">
                      <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${Math.max(4, (item.count / maxValue) * 100)}%` }} />
                    </div>
                    <span className="w-8 text-right font-bold text-gray-700">{item.count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-gray-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-5 h-5 text-gray-400" />
            Aktivitas Terbaru
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-4">
            {data?.activityLogs?.length ? (
              data.activityLogs.map((log) => (
                <li key={log.id} className="flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-gray-900">{log.actorName}</p>
                    <p className="text-gray-500">{log.actorRole}</p>
                  </div>
                  <span className="text-gray-500">
                    {new Date(log.createdAt).toLocaleString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-sm text-gray-500">Belum ada aktivitas.</li>
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
