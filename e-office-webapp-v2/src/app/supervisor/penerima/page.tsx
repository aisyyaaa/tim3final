"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Search } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { StudentNavbar } from "@/components/student/StudentNavbar";
import { SupervisorSidebar } from "@/components/supervisor/SupervisorSidebar";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type LetterStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "UPA_REVIEW"
  | "DONE"
  | "MANAGER_REJECTED"
  | "REJECTED";

type LetterApi = {
  id: string;
  status: LetterStatus;
  createdAt: string;
  letterType?: { name?: string } | null;
  values?: { keperluan?: string; programStudi?: string } | null;
  createdBy?: { name?: string | null } | null;
};

type LetterRow = {
  id: string;
  keperluan: string;
  prodi: string;
  pemohon: string;
  perihal: string;
  tanggal: string;
  tujuan: string;
  status: LetterStatus;
  createdAt: string;
};

const statusLabel: Record<LetterStatus, string> = {
  PENDING: "Menunggu Review",
  IN_PROGRESS: "Revisi",
  COMPLETED: "Disetujui",
  UPA_REVIEW: "Menunggu Penomoran",
  DONE: "Selesai",
  MANAGER_REJECTED: "Ditolak Manajer",
  REJECTED: "Ditolak",
};

const statusBadge: Record<LetterStatus, string> = {
  PENDING: "text-blue-700 dark:text-blue-300",
  IN_PROGRESS: "text-orange-700 dark:text-orange-300",
  COMPLETED: "text-green-700 dark:text-green-300",
  UPA_REVIEW: "text-indigo-700 dark:text-indigo-300",
  DONE: "text-emerald-700 dark:text-emerald-300",
  MANAGER_REJECTED: "text-rose-700 dark:text-rose-300",
  REJECTED: "text-red-700 dark:text-red-300",
};

const tujuanLabel: Record<LetterStatus, string> = {
  PENDING: "Supervisor Akademik",
  IN_PROGRESS: "Mahasiswa",
  COMPLETED: "Manajer TU",
  UPA_REVIEW: "UPA",
  DONE: "Mahasiswa",
  MANAGER_REJECTED: "Mahasiswa",
  REJECTED: "Mahasiswa",
};

const SUPERVISOR_STATUSES: LetterStatus[] = ["PENDING"];

export default function SupervisorPenerimaPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [letters, setLetters] = useState<LetterRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<LetterStatus | "ALL">("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const load = async () => {
      try {
        const query = new URLSearchParams({ scope: "all", status: "PENDING" });
        const res = await fetch(`${API_BASE}/letters?${query}`, { credentials: "include" });
        if (!res.ok) { setLetters([]); return; }
        const data = (await res.json()) as { items: LetterApi[] } | LetterApi[];
        const items: LetterApi[] = Array.isArray(data) ? data : data.items;
        setLetters(items.map((item) => ({
          id: item.id,
          keperluan: item.values?.keperluan ?? "-",
          prodi: item.values?.programStudi ?? "-",
          pemohon: item.createdBy?.name ?? "-",
          perihal: item.letterType?.name ?? "-",
          tanggal: new Date(item.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
          tujuan: tujuanLabel[item.status],
          status: item.status,
          createdAt: item.createdAt,
        })));
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    return letters.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        if (!`${l.keperluan} ${l.perihal} ${l.pemohon} ${l.prodi}`.toLowerCase().includes(q)) return false;
      }
      if (dateFrom && l.createdAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && l.createdAt.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [letters, statusFilter, searchText, dateFrom, dateTo]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setCurrentPage(1); }, [statusFilter, searchText, dateFrom, dateTo]);

  const hasFilter = statusFilter !== "ALL" || !!searchText || !!dateFrom || !!dateTo;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] dark:bg-slate-950">
      <StudentNavbar
        dashboardHref="/supervisor/dashboard"
        onMenuClick={() => setSidebarOpen((prev) => !prev)}
      />
      <div className="flex flex-1">
        {sidebarOpen ? <SupervisorSidebar active="surat-masuk" /> : null}

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8">
          {/* Header */}
          <div className="flex justify-between items-start">
            <div>
              <div className="text-sm text-slate-500 mb-1">
                <Link href="/supervisor/dashboard" className="hover:text-blue-600">Dashboard</Link>
                {" / "}Surat Masuk
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Surat Masuk</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Kelola dan tindak lanjuti surat yang masuk untuk ditinjau.</p>
            </div>
            <Link
              href="/supervisor/dashboard"
              className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm dark:border-slate-700 dark:hover:bg-slate-800 dark:text-slate-200"
            >
              ← Dashboard
            </Link>
          </div>

          {/* Table Card */}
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
                  {SUPERVISOR_STATUSES.map((s) => (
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

            <div className="grid grid-cols-[1.2fr_1fr_1.4fr_1.2fr_1fr_1fr_1fr_0.5fr] items-center gap-3 border-b border-slate-200 pb-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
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
              ) : paged.length === 0 ? (
                <div className="py-6 text-sm text-slate-500 dark:text-slate-400">
                  {hasFilter ? "Tidak ada surat yang sesuai filter." : "Belum ada surat."}
                </div>
              ) : (
                paged.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-[1.2fr_1fr_1.4fr_1.2fr_1fr_1fr_1fr_0.5fr] items-center gap-3 py-3 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <span className="font-semibold truncate">{row.keperluan}</span>
                    <span className="truncate text-slate-600 dark:text-slate-300">{row.prodi}</span>
                    <span className="truncate text-slate-700 dark:text-slate-100">{row.pemohon}</span>
                    <span className="truncate">{row.perihal}</span>
                    <span className="truncate text-slate-600 dark:text-slate-300">{row.tanggal}</span>
                    <span className="truncate text-slate-700 dark:text-slate-100">{row.tujuan}</span>
                    <span className={`text-right text-xs font-semibold ${statusBadge[row.status]}`}>{statusLabel[row.status]}</span>
                    <div className="flex justify-end">
                      <Button variant="ghost" size="icon" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" asChild>
                        <Link href={`/supervisor/penerima/detail?letterId=${row.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Showing {filtered.length} of {letters.length}</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" className="h-7 px-2 text-xs dark:border-slate-700 dark:text-slate-200" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>{"<"}</Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Button key={p} variant="outline" className={`h-7 px-3 text-xs dark:border-slate-700 dark:text-slate-200 ${p === currentPage ? "bg-slate-100 text-slate-900 dark:bg-slate-700" : ""}`} onClick={() => setCurrentPage(p)}>{p}</Button>
                ))}
                <Button variant="outline" className="h-7 px-2 text-xs dark:border-slate-700 dark:text-slate-200" disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>{">"}</Button>
              </div>
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}
