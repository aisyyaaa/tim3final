"use client";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { StudentNavbar } from "@/components/student/StudentNavbar";
import { StudentSidebar } from "@/components/student/StudentSidebar";
import { StudentLetterPreview } from "@/components/letter/StudentLetterPreview";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type HistoryApi = {
  id: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "UPA_REVIEW" | "DONE" | "MANAGER_REJECTED" | "REJECTED";
  note?: string | null;
  createdAt: string;
  actor?: {
    name?: string | null;
  } | null;
};

type HistoryItem = {
  role: string;
  status: string;
  date: string;
  note: string;
  dotClass: string;
  pillClass: string;
};

type LetterApi = {
  id: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "UPA_REVIEW" | "DONE" | "MANAGER_REJECTED" | "REJECTED";
  createdAt: string;
  values?: {
    attachments?: AttachmentItem[];
    nomorSurat?: string;
    signatureImage?: string | null;
    signedAt?: string;
    verificationToken?: string | null;
  } & Record<string, unknown> | null;
  letterType?: {
    name: string;
    description?: string | null;
  } | null;
  createdBy?: {
    name?: string | null;
    email?: string | null;
    mahasiswa?: { tahunMasuk?: string | null } | null;
  } | null;
};

const statusLabel: Record<HistoryApi["status"], string> = {
  PENDING: "Surat diajukan ke Supervisor Akademik",
  IN_PROGRESS: "Surat perlu revisi",
  COMPLETED: "Surat diajukan ke Manajer TU",
  UPA_REVIEW: "Surat diajukan ke UPA",
  DONE: "Surat sudah selesai",
  MANAGER_REJECTED: "Surat ditolak oleh Manajer TU",
  REJECTED: "Surat ditolak oleh Supervisor",
};

const statusDot: Record<HistoryApi["status"], string> = {
  PENDING: "bg-blue-400",
  IN_PROGRESS: "bg-orange-400",
  COMPLETED: "bg-teal-500",
  UPA_REVIEW: "bg-amber-500",
  DONE: "bg-violet-500",
  MANAGER_REJECTED: "bg-rose-500",
  REJECTED: "bg-red-500",
};

const statusPill: Record<HistoryApi["status"], string> = {
  PENDING: "bg-blue-50 text-blue-700",
  IN_PROGRESS: "bg-orange-50 text-orange-700",
  COMPLETED: "bg-teal-50 text-teal-700",
  UPA_REVIEW: "bg-amber-50 text-amber-700",
  DONE: "bg-violet-50 text-violet-700",
  MANAGER_REJECTED: "bg-rose-50 text-rose-700",
  REJECTED: "bg-red-50 text-red-700",
};

const getStatusText = (status: HistoryApi["status"], note?: string | null) => {
  return statusLabel[status];
};

const getRoleLabel = (status: HistoryApi["status"]) => {
  if (status === "PENDING") {
    return "Mahasiswa";
  }
  if (status === "IN_PROGRESS" || status === "COMPLETED" || status === "REJECTED") {
    return "Supervisor Akademik";
  }
  if (status === "UPA_REVIEW" || status === "MANAGER_REJECTED") {
    return "Manajer TU";
  }
  if (status === "DONE") {
    return "UPA";
  }
  return "Mahasiswa";
};

const splitStatusText = (text?: string | null) => {
  const trimmed = text?.trim() ?? "";
  if (!trimmed) return [];
  if (trimmed.length <= 20) return [trimmed];
  const words = trimmed.split(/\s+/);
  if (words.length <= 2) return [trimmed];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
};

const readValue = (values: Record<string, unknown> | null | undefined, key: string) => {
  const value = values?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
};

const parseEntryYear = (value?: string | null) => {
  if (!value) return null;
  const trimmed = value.trim();
  return /^\d{4}$/.test(trimmed) ? Number(trimmed) : null;
};

const getSemesterNumber = (entryYear: number | null, date: Date) => {
  if (!entryYear) return null;
  const diffYears = date.getFullYear() - entryYear;
  if (diffYears < 0) return null;
  const month = date.getMonth() + 1;
  const raw = month <= 6 ? diffYears * 2 : diffYears * 2 + 1;
  return raw < 1 ? null : Math.min(raw, 14);
};

const spellNumberId = (n: number) => {
  const map: Record<number, string> = { 1:"Satu",2:"Dua",3:"Tiga",4:"Empat",5:"Lima",6:"Enam",7:"Tujuh",8:"Delapan",9:"Sembilan",10:"Sepuluh",11:"Sebelas",12:"Dua Belas",13:"Tiga Belas",14:"Empat Belas" };
  return map[n] ?? String(n);
};

type AttachmentItem = {
  id: string;
  name: string;
  url: string;
  type?: string;
  typeLabel?: string;
  isMain?: boolean;
  size?: string;
  fileSize?: number;
};

export default function SuratSayaDetailPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const letterId = searchParams?.get("letterId");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [letter, setLetter] = useState<LetterApi | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!letterId) {
      setIsLoading(false);
      return;
    }

    const loadHistory = async () => {
      try {
        const [letterResponse, historyResponse] = await Promise.all([
          fetch(`${API_BASE}/letters/${letterId}`, { credentials: "include" }),
          fetch(`${API_BASE}/letters/${letterId}/history`, { credentials: "include" }),
        ]);

        if (letterResponse.ok) {
          const letterData = (await letterResponse.json()) as LetterApi;
          setLetter(letterData);
        }

        if (historyResponse.ok) {
          const data = (await historyResponse.json()) as HistoryApi[];
          const mapped = data.map((item) => ({
            role: getRoleLabel(item.status),
            status: getStatusText(item.status, item.note),
            date: new Date(item.createdAt).toLocaleString("id-ID", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
            note: item.note ?? "Tidak ada catatan",
            dotClass: statusDot[item.status],
            pillClass: statusPill[item.status],
          }));
          setHistory(mapped);
        } else {
          setHistory([]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, [searchParams]);

  const showRevision = letter?.status === "IN_PROGRESS";
  const showResubmit = letter?.status === "REJECTED";
  const handleRevision = () => {
    if (!letterId) return;
    sessionStorage.setItem("revisionLetterId", letterId);
    router.push(`/mahasiswa/identitas-pemohon?letterId=${letterId}&revision=1`);
  };
  const handleResubmit = () => {
    if (!letterId) return;
    sessionStorage.setItem("resubmitLetterId", letterId);
    router.push(`/mahasiswa/identitas-pemohon?letterId=${letterId}&resubmit=1`);
  };

  const values = letter?.values ?? null;
  const namaLengkap = readValue(values, "namaLengkap") ?? readValue(values, "nama");
  const nim = readValue(values, "nim");
  const programStudi = readValue(values, "programStudi");
  const alamat = readValue(values, "alamat");
  const semesterStored = readValue(values, "semester");
  const keperluan = readValue(values, "keperluan");
  const tanggalLahir = readValue(values, "tanggalLahir");
  const tempatLahir = readValue(values, "tempatLahir");
  const tahunMasuk = readValue(values, "tahunMasuk") ?? letter?.createdBy?.mahasiswa?.tahunMasuk ?? null;
  const nomorSurat = readValue(values, "nomorSurat");
  const signedAt = readValue(values, "signedAt");
  const verificationToken = values?.verificationToken ?? null;
  const verificationUrl = verificationToken
    ? (typeof window !== "undefined" ? window.location.origin : "") + `/verify?token=${verificationToken}`
    : null;
  const signatureImage = (values?.signatureImage as string | null) ?? null;
  const attachments = values?.attachments ?? [];

  const referenceDate = letter?.createdAt ? new Date(letter.createdAt) : new Date();
  const entryYear = parseEntryYear(tahunMasuk);
  const computedSemesterNum = getSemesterNumber(entryYear, referenceDate);
  const semesterLabel = semesterStored ?? (computedSemesterNum ? `${computedSemesterNum} (${spellNumberId(computedSemesterNum)})` : "-");
  const academicYearStart = referenceDate.getMonth() + 1 <= 6 ? referenceDate.getFullYear() - 1 : referenceDate.getFullYear();
  const academicYear = { start: String(academicYearStart), end: String(academicYearStart + 1) };
  const formattedTanggalLahir = tanggalLahir
    ? new Date(tanggalLahir).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })
    : "-";
  const signatureDate = signedAt
    ? new Date(signedAt).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })
    : undefined;


  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA]">
      <StudentNavbar onMenuClick={() => setSidebarOpen((prev) => !prev)} />
      <div className="flex flex-1">
        {sidebarOpen ? <StudentSidebar active="surat-saya" /> : null}

        <main className="mx-auto flex max-w-6xl flex-1 flex-col gap-4 px-6 py-6">
          <h1 className="text-lg font-semibold text-slate-900">Detail Surat</h1>

          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <section className="space-y-4">
              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                <div className="space-y-3">
                  <h2 className="text-base font-semibold text-gray-900">Identitas Pengaju</h2>
                  <InfoRow label="Nama Lengkap" value={namaLengkap ?? letter?.createdBy?.name ?? "Ahmad Douglas"} />
                  <InfoRow label="Role" value="Mahasiswa" />
                  <InfoRow label="NIM" value={nim ?? "24060131130063"} />
                  <InfoRow label="Program Studi" value={programStudi ?? "S1 - Informatika"} />
                  <InfoRow label="Email" value={letter?.createdBy?.email ?? "ahmaddouglas@students.undip.ac.id"} />
                  <InfoRow label="No. HP" value="091239102390123" />
                  <InfoRow label="Tanggal Lahir" value={tanggalLahir ?? "-"} />
                </div>

                <div className="mt-6 space-y-3">
                  <h2 className="text-base font-semibold text-gray-900">Detail Surat</h2>
                  <InfoRow
                    label="Jenis & Kategori"
                    value={`Surat Keterangan / ${letter?.letterType?.name ?? "Surat Keterangan Mahasiswa"}`}
                  />
                  <InfoRow label="Tujuan" value="Mahasiswa" />
                  <InfoRow label="No Surat" value="INV/2024/X/102" />
                  <InfoRow label="Perihal" value={letter?.letterType?.name ?? "Surat Keterangan Mahasiswa"} />
                  <InfoRow
                    label="Diterima"
                    value={
                      letter
                        ? new Date(letter.createdAt).toISOString().slice(0, 10)
                        : "2024-10-26"
                    }
                  />
                  <InfoRow label="Tahun Akademik" value={`${academicYear.start} / ${academicYear.end}`} />
                  <InfoRow label="Semester" value={semesterLabel} />
                  <InfoRow label="Alamat" value={alamat ?? "Semarang, Jawa Tengah"} />
                  <InfoRow
                    label="Keperluan"
                    value={keperluan ?? "Sebagai syarat administratif untuk pencairan tunjangan orang tua."}
                    multiline
                  />
                </div>
              </section>

              <SectionCard title="Lampiran">
                {attachments.length === 0 ? (
                  <div className="text-sm text-slate-500">Belum ada lampiran.</div>
                ) : (
                  <div className="space-y-4">
                    {attachments.map((item) => {
                      const isImage = item.type?.includes("image") || /\.(png|jpe?g)$/i.test(item.url ?? "");
                      const isPdf = item.type?.includes("pdf") || /\.pdf$/i.test(item.url ?? "");
                      const badgeColor = isImage ? "bg-blue-100 text-blue-600" : "bg-red-100 text-red-600";
                      return (
                        <div key={item.id} className="space-y-2">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 shadow-sm hover:bg-gray-100"
                          >
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${badgeColor}`}>
                              <FileText size={18} />
                            </div>
                            <div className="flex flex-1 flex-col text-sm">
                              <span className="font-semibold text-gray-900">{item.name}</span>
                              {item.size && <span className="text-xs text-gray-500">{item.size}</span>}
                            </div>
                          </a>
                          {isImage ? (
                            <div className="overflow-hidden rounded-lg border border-slate-200">
                              <img src={item.url} alt={item.name} className="h-auto w-full object-cover" />
                            </div>
                          ) : isPdf ? (
                            <div className="overflow-hidden rounded-lg border border-slate-200">
                              <iframe title={item.name} src={item.url} className="h-72 w-full" />
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </SectionCard>
            </section>

            <section className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">Aksi</h3>
                <div className="mt-3 space-y-2">
                  <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => setShowPreview(true)}>
                    Preview
                  </Button>
                  <Button
                    className="w-full bg-[#0A77C8] hover:bg-[#085ea0]"
                    onClick={() => {
                      if (!letterId) return;
                      window.open(`/mahasiswa/pratinjau-surat?letterId=${letterId}&download=1`, "_blank");
                    }}
                  >
                    Download
                  </Button>
                  {showRevision ? (
                    <Button className="w-full bg-orange-500 hover:bg-orange-600" onClick={handleRevision}>
                      Revisi
                    </Button>
                  ) : null}
                  {showResubmit ? (
                    <Button className="w-full bg-[#0A77C8] hover:bg-[#085ea0]" onClick={handleResubmit}>
                      Ajukan Lagi
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 pb-3">
                  <div className="rounded-md bg-blue-50 p-2 text-blue-600">📅</div>
                  <h3 className="text-sm font-semibold text-slate-900">Riwayat Surat ({history.length})</h3>
                </div>
                <Separator className="bg-slate-200" />
                <div className="mt-4 space-y-4">
                  {isLoading ? (
                    <div className="text-sm text-slate-500">Memuat riwayat...</div>
                  ) : history.length === 0 ? (
                    <div className="text-sm text-slate-500">Belum ada riwayat.</div>
                  ) : (
                    history.map((item) => (
                      <div key={`${item.role}-${item.date}`} className="flex items-start gap-3 text-sm">
                        <div className={`mt-1 h-2 w-2 rounded-full ${item.dotClass}`} />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <div className="font-semibold text-slate-700">{item.role}</div>
                            <div className="text-xs text-slate-400">{item.date}</div>
                          </div>
                          <div className="mt-1 flex flex-col items-start gap-1">
                            {splitStatusText(item.status).map((part, partIndex) => (
                              <span
                                key={partIndex}
                                className={`inline-flex rounded-full px-2 py-0.5 text-xs ${item.pillClass}`}
                              >
                                {part}
                              </span>
                            ))}
                          </div>
                          <div className="mt-2 text-xs text-slate-500">Catatan: {item.note}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>

          <footer className="mt-6 flex items-center justify-between text-xs text-slate-500">
            <span>© 2025 UPTI FSM UNDIP. All Rights Reserved.</span>
            <a className="font-semibold text-[#0A77C8]" href="mailto:support@fsm.undip.ac.id">
              Support
            </a>
          </footer>
        </main>
      </div>

      {showPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-base font-semibold text-gray-900">Preview Surat</h2>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-full p-1 text-gray-500 transition hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="overflow-auto p-6">
              <StudentLetterPreview
                nomor={nomorSurat ?? ".../UN7.F8.4/AK/2025/..."}
                applicant={{
                  name: namaLengkap ?? letter?.createdBy?.name ?? "-",
                  nim: nim ?? "-",
                  program: programStudi ?? "-",
                  birthPlace: tempatLahir ?? "-",
                  birthDate: formattedTanggalLahir,
                  address: alamat ?? "-",
                  semester: semesterLabel,
                }}
                academicYear={academicYear}
                keperluan={keperluan ?? ""}
                signatureDate={signatureDate}
                signatureImage={signatureImage}
                verificationUrl={verificationUrl}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        <button
          type="button"
          className="text-xs text-slate-500 transition-transform"
          style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)" }}
          onClick={() => setOpen((v) => !v)}
        >
          ▼
        </button>
      </div>
      {open && <div className="mt-4">{children}</div>}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 text-sm text-gray-800 sm:grid-cols-2">{children}</div>;
}

function Row({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <div className="flex w-full items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
        <span className="text-gray-600">{label}</span>
        <span className="text-right font-semibold text-gray-900">{value}</span>
      </div>
    </div>
  );
}

function InfoRow({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <div className="border-b border-gray-200 pb-3 last:border-b-0">
      <div className="flex items-start justify-between gap-4 text-sm">
        <span className="text-gray-600">{label}</span>
        <span className={`text-right font-semibold text-gray-900 ${multiline ? "max-w-xl" : ""}`}>{value}</span>
      </div>
    </div>
  );
}
