"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, XCircle, Loader2, FileText } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type VerifyResult = {
  valid: boolean;
  letter: {
    id: string;
    nomorSurat: string | null;
    status: string;
    letterType: string | null;
    applicantName: string | null;
    createdAt: string;
  };
};

export default function VerifyPage() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<"not_found" | "network" | null>(null);

  useEffect(() => {
    const token = searchParams?.get("token");
    if (!token) {
      setError("not_found");
      setLoading(false);
      return;
    }
    const verify = async () => {
      try {
        const res = await fetch(`${API_BASE}/public/verify?token=${encodeURIComponent(token)}`);
        if (res.status === 404) {
          setError("not_found");
          return;
        }
        if (!res.ok) {
          setError("network");
          return;
        }
        const data = (await res.json()) as VerifyResult;
        setResult(data);
      } catch {
        setError("network");
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [searchParams]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6" />
            <div>
              <h1 className="text-lg font-semibold">Verifikasi Keaslian Surat</h1>
              <p className="text-sm text-blue-100">FSM Universitas Diponegoro</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-8 text-slate-500">
              <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
              <p className="text-sm">Memverifikasi surat...</p>
            </div>
          )}

          {!loading && error === "not_found" && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <XCircle className="h-14 w-14 text-red-500" />
              <h2 className="text-lg font-semibold text-slate-800">Surat Tidak Ditemukan</h2>
              <p className="text-sm text-slate-500">
                Kode verifikasi tidak valid atau surat belum diterbitkan secara resmi.
              </p>
            </div>
          )}

          {!loading && error === "network" && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <XCircle className="h-14 w-14 text-orange-500" />
              <h2 className="text-lg font-semibold text-slate-800">Gagal Memverifikasi</h2>
              <p className="text-sm text-slate-500">Tidak dapat terhubung ke server. Coba lagi nanti.</p>
            </div>
          )}

          {!loading && result && (
            <div className="flex flex-col items-center gap-4">
              <CheckCircle className="h-14 w-14 text-green-500" />
              <div className="text-center">
                <h2 className="text-lg font-semibold text-slate-800">Surat Asli dan Terverifikasi</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Surat ini diterbitkan secara resmi oleh FSM Universitas Diponegoro.
                </p>
              </div>

              <div className="w-full rounded-xl bg-green-50 border border-green-200 p-4 space-y-3 text-sm">
                <DetailRow label="Nomor Surat" value={result.letter.nomorSurat ?? "-"} />
                <DetailRow label="Jenis Surat" value={result.letter.letterType ?? "-"} />
                <DetailRow label="Pemohon" value={result.letter.applicantName ?? "-"} />
                <DetailRow label="Diterbitkan" value={formatDate(result.letter.createdAt)} />
                <DetailRow label="Status" value="Diterbitkan Resmi" highlight />
              </div>
            </div>
          )}
        </div>

        <div className="border-t px-6 py-3 text-center text-xs text-slate-400">
          Sistem E-Office · Fakultas Sains dan Matematika UNDIP
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className={`font-medium text-right ${highlight ? "text-green-700" : "text-slate-800"}`}>
        {value}
      </span>
    </div>
  );
}
