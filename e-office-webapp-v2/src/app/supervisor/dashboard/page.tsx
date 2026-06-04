"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, BarChart2, CheckCircle, Eye, LineChart, Search, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { StudentNavbar } from "@/components/student/StudentNavbar";
import { SupervisorSidebar } from "@/components/supervisor/SupervisorSidebar";
import StatCard from "@/components/dashboard/statcard";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type LetterStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "REJECTED" | "MANAGER_REJECTED" | "UPA_REVIEW" | "DONE";

type LetterApi = {
  id: string;
  status: LetterStatus;
  createdAt: string;
  letterType?: { name: string } | null;
  values?: { keperluan?: string; programStudi?: string } | null;
  createdBy?: { name?: string | null } | null;
};

type LetterRow = {
  id: string;
  prodi: string;
  pemohon: string;
  perihal: string;
  keperluan: string;
  tanggal: string;
  status: LetterStatus;
  createdAt: string;
};

const statusLabel: Record<LetterStatus, string> = {
  PENDING: "Menunggu Supervisor",
  IN_PROGRESS: "Dalam Revisi",
  COMPLETED: "Disetujui Supervisor",
  REJECTED: "Ditolak Supervisor",
  MANAGER_REJECTED: "Ditolak Manajer TU",
  UPA_REVIEW: "Menunggu Penomoran",
  DONE: "Selesai",
};

const statusBadge: Record<LetterStatus, string> = {
  PENDING: "text-blue-700 dark:text-blue-300",
  IN_PROGRESS: "text-orange-700 dark:text-orange-300",
  COMPLETED: "text-teal-700 dark:text-teal-300",
  REJECTED: "text-red-700 dark:text-red-300",
  MANAGER_REJECTED: "text-rose-700 dark:text-rose-300",
  UPA_REVIEW: "text-indigo-700 dark:text-indigo-300",
  DONE: "text-green-700 dark:text-green-300",
};

const tujuanLabel: Record<LetterStatus, string> = {
  PENDING: "Supervisor Akademik",
  IN_PROGRESS: "Mahasiswa",
  COMPLETED: "Manajer TU",
  REJECTED: "Mahasiswa",
  MANAGER_REJECTED: "Mahasiswa",
  UPA_REVIEW: "UPA",
  DONE: "Mahasiswa",
};

const ALL_STATUSES: LetterStatus[] = ["PENDING", "IN_PROGRESS", "COMPLETED", "REJECTED", "MANAGER_REJECTED", "UPA_REVIEW", "DONE"];

const STATUS_PRIORITY: Record<LetterStatus, number> = {
  PENDING: 0,
  IN_PROGRESS: 1,
  COMPLETED: 2,
  UPA_REVIEW: 3,
  MANAGER_REJECTED: 4,
  REJECTED: 5,
  DONE: 6,
};

export default function SupervisorDashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [letters, setLetters] = useState<LetterRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<LetterStatus | "ALL">("ALL");
  const [searchText, setSearchText] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const tableRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const loadLetters = async () => {
      try {
        const response = await fetch(`${API_BASE}/letters?scope=all`, { credentials: "include" });
        if (!response.ok) { setLetters([]); return; }
        const data = (await response.json()) as LetterApi[];
        setLetters(data.map((item) => ({
          id: item.id,
          prodi: item.values?.programStudi?.trim() || "-",
          pemohon: item.createdBy?.name ?? "-",
          perihal: item.letterType?.name ?? "",
          keperluan: item.values?.keperluan ?? "-",
          createdAt: item.createdAt,
          tanggal: new Date(item.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
          status: item.status,
        })));
      } finally {
        setIsLoading(false);
      }
    };
    loadLetters();
  }, []);

  const summary = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const pendingCount = letters.filter((l) => l.status === "PENDING").length;
    const revisionCount = letters.filter((l) => l.status === "IN_PROGRESS").length;
    const actedThisMonth = letters.filter((l) => {
      if (l.status === "PENDING" || l.status === "IN_PROGRESS") return false;
      const d = new Date(l.createdAt);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;
    const totalThisMonth = letters.filter((l) => {
      const d = new Date(l.createdAt);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;
    return { pendingCount, revisionCount, actedThisMonth, totalThisMonth };
  }, [letters]);

  const trendData = useMemo(() => {
    const days = 7;
    const latestDate = letters.reduce<Date | null>((max, l) => {
      const d = new Date(l.createdAt);
      return !max || d > max ? d : max;
    }, null);
    const today = latestDate ?? new Date();
    const buckets = Array.from({ length: days }, (_, i) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (days - 1 - i));
      return { label: date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }), date, count: 0 };
    });
    letters.forEach((l) => {
      const created = new Date(l.createdAt);
      buckets.forEach((b) => {
        if (created.getFullYear() === b.date.getFullYear() && created.getMonth() === b.date.getMonth() && created.getDate() === b.date.getDate()) b.count += 1;
      });
    });
    return buckets;
  }, [letters]);

  const statusDistribution = useMemo(() => {
    const counts = { PENDING: 0, IN_PROGRESS: 0, COMPLETED: 0, REJECTED: 0 };
    letters.forEach((l) => {
      if (l.status === "PENDING") counts.PENDING += 1;
      else if (l.status === "IN_PROGRESS") counts.IN_PROGRESS += 1;
      else if (l.status === "COMPLETED") counts.COMPLETED += 1;
      else if (l.status === "REJECTED" || l.status === "MANAGER_REJECTED") counts.REJECTED += 1;
    });
    return [
      { label: "Pending", value: counts.PENDING, color: "bg-blue-500" },
      { label: "Revisi", value: counts.IN_PROGRESS, color: "bg-orange-500" },
      { label: "Selesai", value: counts.COMPLETED, color: "bg-green-500" },
      { label: "Ditolak", value: counts.REJECTED, color: "bg-red-500" },
    ];
  }, [letters]);

  const filteredLetters = useMemo(() => {
    return letters
      .filter((l) => {
        if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
        if (searchText.trim()) {
          const q = searchText.trim().toLowerCase();
          if (!`${l.keperluan} ${l.perihal} ${l.pemohon} ${l.prodi}`.toLowerCase().includes(q)) return false;
        }
        if (dateFrom && l.createdAt.slice(0, 10) < dateFrom) return false;
        if (dateTo && l.createdAt.slice(0, 10) > dateTo) return false;
        return true;
      })
      .sort((a, b) => {
        const pa = STATUS_PRIORITY[a.status] ?? 99;
        const pb = STATUS_PRIORITY[b.status] ?? 99;
        if (pa !== pb) return pa - pb;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
  }, [letters, statusFilter, searchText, dateFrom, dateTo]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredLetters.length / pageSize));
  const pagedLetters = filteredLetters.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setCurrentPage(1); }, [statusFilter, searchText, dateFrom, dateTo]);

  const scrollToTable = () => requestAnimationFrame(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  const hasFilter = statusFilter !== "ALL" || !!searchText || !!dateFrom || !!dateTo;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA]">
      <StudentNavbar dashboardHref="/supervisor/dashboard" onMenuClick={() => setSidebarOpen((prev) => !prev)} />
      <div className="flex flex-1">
        {sidebarOpen ? <SupervisorSidebar active="dashboard" /> : null}

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-sm text-slate-500 mb-1">Dashboard / Dashboard Persuratan</div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard Persuratan</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Pusat kendali untuk mengelola semua surat Fakultas Sains dan Matematika.</p>
            </div>
            <Link
              href="/supervisor/penerima"
              className="flex items-center gap-2 px-4 py-2 bg-[#0A77C8] text-white rounded-lg hover:bg-[#085ea0] text-sm font-semibold"
            >
              Lihat Surat Masuk
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button type="button" className="text-left" onClick={() => { setStatusFilter("PENDING"); scrollToTable(); }}>
              <StatCard
                title="Perlu Tindakan"
                value={summary.pendingCount}
                description={`${summary.pendingCount} surat menunggu`}
                icon={<AlertCircle className="w-6 h-6 text-orange-500" />}
                color="orange"
              />
            </button>
            <button type="button" className="text-left" onClick={() => { setStatusFilter("IN_PROGRESS"); scrollToTable(); }}>
              <StatCard
                title="Dalam Proses Revisi"
                value={summary.revisionCount}
                description={`${summary.revisionCount} surat`}
                icon={<Users className="w-6 h-6 text-blue-500" />}
                color="blue"
              />
            </button>
            <button type="button" className="text-left" onClick={() => { setStatusFilter("COMPLETED"); scrollToTable(); }}>
              <StatCard
                title="Selesai (Bulan Ini)"
                value={summary.actedThisMonth}
                description={`${summary.actedThisMonth} surat selesai`}
                icon={<CheckCircle className="w-6 h-6 text-green-500" />}
                color="green"
              />
            </button>
            <button type="button" className="text-left" onClick={() => { setStatusFilter("ALL"); scrollToTable(); }}>
              <StatCard
                title="Total Surat (Bulan Ini)"
                value={summary.totalThisMonth}
                description={`${summary.totalThisMonth} surat bulan ini`}
                color="blue"
              />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
            <Card className="border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/70">
              <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">
                <span>Tren Volume 30 Hari</span>
                <LineChart className="h-4 w-4 text-slate-400 dark:text-slate-300" />
              </div>
              <div className="h-48 rounded-lg bg-gradient-to-r from-blue-50 to-slate-50 p-4 dark:from-slate-900 dark:to-slate-800">
                <div className="flex h-full items-end justify-between gap-2">
                  {trendData.map((item) => {
                    const maxCount = Math.max(1, ...trendData.map((d) => d.count));
                    const heightPx = Math.max(6, (item.count / maxCount) * 120);
                    return (
                      <div key={item.label} className="flex flex-1 flex-col items-center gap-2">
                        <div className="w-full rounded-md bg-blue-500/80" style={{ height: `${heightPx}px` }} />
                        <span className="text-[10px] text-slate-500 dark:text-slate-300">{item.count}</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-300">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
            <Card className="border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/70">
              <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">
                <span>Distribusi Status</span>
                <BarChart2 className="h-4 w-4 text-slate-400 dark:text-slate-300" />
              </div>
              <div className="h-48 rounded-lg bg-gradient-to-r from-slate-50 to-blue-50 p-4 dark:from-slate-900 dark:to-slate-800">
                <div className="flex h-full flex-col justify-between gap-3">
                  {statusDistribution.map((item) => (
                    <div key={item.label} className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <span className="w-16">{item.label}</span>
                      <div className="flex-1 rounded-full bg-slate-200 dark:bg-slate-800">
                        <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${Math.max(5, (item.value / Math.max(1, ...statusDistribution.map((d) => d.value))) * 100)}%` }} />
                      </div>
                      <span className="w-8 text-right font-semibold text-slate-700 dark:text-slate-100">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          <div ref={tableRef}>
            <Card className="border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/70">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Semua Surat</h2>
                <div className="flex h-9 w-full max-w-xs items-center gap-2 rounded-md border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-900">
                  <Search className="h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Cari surat..."
                    className="h-8 border-0 p-0 text-sm focus-visible:ring-0 dark:bg-transparent dark:text-slate-100 dark:placeholder:text-slate-400"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Dari Tanggal</label>
                  <Input
                    type="date"
                    className="w-full dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    value={dateFrom}
                    max={dateTo || new Date().toISOString().slice(0, 10)}
                    onChange={(e) => { setDateFrom(e.target.value); if (dateTo && e.target.value > dateTo) setDateTo(""); }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Hingga Tanggal</label>
                  <Input
                    type="date"
                    className="w-full dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    value={dateTo}
                    min={dateFrom || undefined}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Status</label>
                  <select
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0A77C8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as LetterStatus | "ALL")}
                  >
                    <option value="ALL">Semua Status</option>
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>{statusLabel[s]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  className="text-xs font-semibold text-[#0A77C8] hover:underline disabled:opacity-40 disabled:cursor-not-allowed"
                  disabled={!hasFilter}
                  onClick={() => { setStatusFilter("ALL"); setSearchText(""); setDateFrom(""); setDateTo(""); }}
                >
                  Reset Filter
                </button>
              </div>

              <Separator className="my-4 dark:bg-slate-700" />

              <div className="grid grid-cols-[1.2fr_1fr_1.4fr_1.2fr_1fr_1fr_0.8fr_0.5fr] items-center gap-3 border-b border-slate-200 pb-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                <span>Keperluan Surat</span>
                <span>Program Studi</span>
                <span>Pengirim/Pemohon</span>
                <span>Perihal</span>
                <span>Tanggal Diterima</span>
                <span>Tujuan Saat Ini</span>
                <span className="text-right">Status</span>
                <span className="text-right">Aksi</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {isLoading ? (
                  <div className="py-6 text-sm text-slate-500 dark:text-slate-400">Memuat surat...</div>
                ) : pagedLetters.length === 0 ? (
                  <div className="py-6 text-sm text-slate-500 dark:text-slate-400">
                    {hasFilter ? "Tidak ada surat yang sesuai filter." : "Belum ada surat."}
                  </div>
                ) : (
                  pagedLetters.map((letter) => (
                    <div
                      key={letter.id}
                      className="grid grid-cols-[1.2fr_1fr_1.4fr_1.2fr_1fr_1fr_0.8fr_0.5fr] items-center gap-3 py-3 text-sm text-slate-800 dark:text-slate-100"
                    >
                      <span className="font-semibold truncate">{letter.keperluan || "-"}</span>
                      <span className="truncate text-slate-600 dark:text-slate-300">{letter.prodi}</span>
                      <span className="truncate text-slate-700 dark:text-slate-100">{letter.pemohon}</span>
                      <span className="truncate">{letter.perihal || "Surat Keterangan"}</span>
                      <span className="truncate text-slate-600 dark:text-slate-300">{letter.tanggal}</span>
                      <span className="truncate text-slate-700 dark:text-slate-100">{tujuanLabel[letter.status]}</span>
                      <span className={`text-right text-xs font-semibold ${statusBadge[letter.status]}`}>{statusLabel[letter.status]}</span>
                      <div className="flex justify-end">
                        <Button variant="ghost" size="icon" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" asChild>
                          <Link href={`/supervisor/penerima/detail?letterId=${letter.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Showing {filteredLetters.length} of {letters.length}</span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="h-7 px-2 text-xs dark:border-slate-700 dark:text-slate-200" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>{"<"}</Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <Button key={p} variant="outline" className={`h-7 px-3 text-xs dark:border-slate-700 dark:text-slate-200 ${p === currentPage ? "bg-slate-100 text-slate-900 dark:bg-slate-700" : ""}`} onClick={() => setCurrentPage(p)}>{p}</Button>
                  ))}
                  <Button variant="outline" className="h-7 px-2 text-xs dark:border-slate-700 dark:text-slate-200" disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>{">"}</Button>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
