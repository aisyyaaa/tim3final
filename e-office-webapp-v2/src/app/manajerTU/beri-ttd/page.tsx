"use client";
export const dynamic = "force-dynamic";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ZoomIn, ZoomOut, ChevronLeft, FileText, RotateCcw, Save, X } from "lucide-react";

import { StudentLetterPreview } from "@/components/letter/StudentLetterPreview";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type LetterValues = {
  nama?: string;
  namaLengkap?: string;
  nim?: string;
  programStudi?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  alamat?: string;
  semester?: string;
  keperluan?: string;
  tahunMulai?: string;
  tahunSelesai?: string;
  nomorSurat?: string;
  nomor?: string;
  tahunMasuk?: string;
  angkatan?: string;
  sumber?: string;
};

type LetterApi = {
  id: string;
  status: string;
  createdAt: string;
  letterType?: { name: string } | null;
  createdBy?: {
    name?: string | null;
    mahasiswa?: { tahunMasuk?: string | number | null; angkatan?: string | number | null } | null;
  } | null;
  values?: LetterValues | null;
};

type SignatureMode = "saved" | "scratch" | "upload";

const getAcademicYearStart = (date: Date) => (date.getMonth() + 1 <= 6 ? date.getFullYear() - 1 : date.getFullYear());
const parseEntryYear = (value?: string | number | null) => {
  if (value == null) return null;
  const t = String(value).trim();
  return /^\d{4}$/.test(t) ? Number(t) : null;
};
const getSemesterNumber = (entryYear: number | null, date: Date) => {
  if (!entryYear) return null;
  const diff = date.getFullYear() - entryYear;
  if (diff < 0) return null;
  return Math.min(diff * 2 + (date.getMonth() + 1 <= 6 ? 2 : 1), 14);
};
const spellNumberId = (v: number) => {
  const m: Record<number, string> = { 1:"Satu",2:"Dua",3:"Tiga",4:"Empat",5:"Lima",6:"Enam",7:"Tujuh",8:"Delapan",9:"Sembilan",10:"Sepuluh",11:"Sebelas",12:"Dua Belas",13:"Tiga Belas",14:"Empat Belas" };
  return m[v] ?? `${v}`;
};

export default function PenandatangananSuratPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [zoom, setZoom] = useState(1);
  const [signature, setSignature] = useState<string | null>(null); // currently applied to letter
  const [signatureMode, setSignatureMode] = useState<SignatureMode>("saved");
  const [savedSig, setSavedSig] = useState<string | null>(null); // TTD Tersimpan
  const [pendingUpload, setPendingUpload] = useState<string | null>(null); // uploaded but not yet applied
  const [signatureDate, setSignatureDate] = useState<string | null>(null);
  const [letter, setLetter] = useState<LetterApi | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasStrokeRef = useRef(false);
  const letterWrapRef = useRef<HTMLDivElement | null>(null);

  // Drag/resize overlay state (coords in unscaled letter px)
  const [sigPos, setSigPos] = useState<{ x: number; y: number } | null>(null);
  const [sigSize, setSigSize] = useState({ w: 0, h: 0 });
  const dragRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const resizeRef = useRef<{ px: number; ow: number; oh: number } | null>(null);

  const letterId = searchParams?.get("letterId");

  // Load saved signature and letter
  useEffect(() => {
    // Migrate old keys if needed
    const legacyScratch = localStorage.getItem("managerSignatureScratch");
    const legacyUpload = localStorage.getItem("managerSignatureUpload");
    let saved = localStorage.getItem("managerSignatureSaved");
    if (!saved && (legacyScratch || legacyUpload)) {
      saved = legacyScratch ?? legacyUpload;
      if (saved) localStorage.setItem("managerSignatureSaved", saved);
    }
    if (saved) {
      setSavedSig(saved);
      setSignatureMode("saved");
    } else {
      setSignatureMode("scratch");
    }
  }, []);

  useEffect(() => {
    if (!letterId) return;
    const load = async () => {
      const res = await fetch(`${API_BASE}/letters/${letterId}?scope=all`, { credentials: "include" });
      if (!res.ok) return;
      setLetter((await res.json()) as LetterApi);
    };
    load();
  }, [letterId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = (window.devicePixelRatio || 1) * 2;
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.lineWidth = 2 * ratio;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = document.documentElement.classList.contains("dark") ? "#ffffff" : "#0f172a";
      ctx.imageSmoothingEnabled = true;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [signatureMode]);

  const formatTanggal = (value?: string) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  };

  const snapToSigArea = () => {
    const wrap = letterWrapRef.current;
    if (!wrap) return;
    const area = wrap.querySelector<HTMLElement>("[data-sig-area]");
    if (!area) return;
    const wrapRect = wrap.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();
    setSigPos({
      x: (areaRect.left - wrapRect.left) / zoom,
      y: (areaRect.top - wrapRect.top) / zoom,
    });
    setSigSize({
      w: areaRect.width / zoom,
      h: areaRect.height / zoom,
    });
  };

  const applySignature = (value: string | null) => {
    setSignature(value);
    setSignatureDate(null);
    if (value) setTimeout(snapToSigArea, 30);
    else setSigPos(null);
  };

  const onDragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!sigPos) return;
    dragRef.current = { px: e.clientX, py: e.clientY, ox: sigPos.x, oy: sigPos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setSigPos({
      x: dragRef.current.ox + (e.clientX - dragRef.current.px) / zoom,
      y: dragRef.current.oy + (e.clientY - dragRef.current.py) / zoom,
    });
  };
  const onDragUp = () => { dragRef.current = null; };

  const onResizeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    resizeRef.current = { px: e.clientX, ow: sigSize.w, oh: sigSize.h };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    const delta = (e.clientX - resizeRef.current.px) / zoom;
    const ratio = resizeRef.current.oh / resizeRef.current.ow;
    const newW = Math.max(40, resizeRef.current.ow + delta);
    setSigSize({ w: newW, h: newW * ratio });
  };
  const onResizeUp = () => { resizeRef.current = null; };

  const normalizeSignature = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const { width, height } = canvas;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    let minX = width, minY = height, maxX = 0, maxY = 0, found = false;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 0) {
          found = true;
          if (x < minX) minX = x; if (y < minY) minY = y;
          if (x > maxX) maxX = x; if (y > maxY) maxY = y;
        }
      }
    }
    if (!found) return null;
    const pad = 6;
    minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad); maxY = Math.min(height - 1, maxY + pad);
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    const out = document.createElement("canvas");
    out.width = width; out.height = height;
    const octx = out.getContext("2d")!;
    octx.clearRect(0, 0, width, height);
    const ox = (width - cw) / 2, oy = (height - ch) / 2;
    octx.drawImage(canvas, minX, minY, cw, ch, ox, oy, cw, ch);
    const recolor = octx.getImageData(0, 0, width, height);
    for (let i = 0; i < recolor.data.length; i += 4) {
      if (recolor.data[i + 3] > 0) { recolor.data[i] = 0; recolor.data[i+1] = 0; recolor.data[i+2] = 0; }
    }
    octx.putImageData(recolor, 0, 0);
    return out.toDataURL("image/png");
  };

  const getCanvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const pt = getCanvasPoint(event);
    if (!canvas || !ctx || !pt) return;
    canvas.setPointerCapture(event.pointerId);
    ctx.beginPath(); ctx.moveTo(pt.x, pt.y);
    hasStrokeRef.current = false;
    setIsDrawing(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const pt = getCanvasPoint(event);
    if (!canvas || !ctx || !pt) return;
    ctx.lineTo(pt.x, pt.y); ctx.stroke();
    hasStrokeRef.current = true;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    canvasRef.current?.releasePointerCapture(event.pointerId);
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const saveToSaved = (dataUrl: string) => {
    if (dataUrl) {
      localStorage.setItem("managerSignatureSaved", dataUrl);
      setSavedSig(dataUrl);
    }
  };

  // "Simpan TTD" in scratchpad: ONLY saves to TTD Tersimpan, does NOT apply to letter
  const handleSaveScratch = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = normalizeSignature(canvas) ?? canvas.toDataURL("image/png");
    saveToSaved(dataUrl);
    // switch to saved tab to show it was saved
    setSignatureMode("saved");
  };

  // "Pakai TTD" bottom button: apply to letter without saving to TTD Tersimpan
  const handleApply = () => {
    if (signatureMode === "scratch") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // just apply, don't save
      applySignature(normalizeSignature(canvas) ?? canvas.toDataURL("image/png"));
    } else if (signatureMode === "upload") {
      if (pendingUpload) applySignature(pendingUpload);
    } else if (signatureMode === "saved") {
      if (savedSig) applySignature(savedSig);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (result) setPendingUpload(result);
    };
    reader.readAsDataURL(file);
    event.target.value = ""; // allow re-selecting same file
  };

  const handleSaveAndNext = async () => {
    if (!letterId) { alert("ID surat tidak ditemukan."); return; }
    if (!signature) { alert("Silakan simpan tanda tangan terlebih dahulu."); return; }
    const res = await fetch(`${API_BASE}/letters/${letterId}/actions/manager`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "APPROVE", signatureImage: signature, signedAt: new Date().toISOString() }),
    });
    if (!res.ok) { alert("Gagal menyimpan tanda tangan. Silakan coba lagi."); return; }
    alert("Surat berhasil ditandatangani!");
    router.push("/manajerTU/penerima");
  };

  const values = letter?.values ?? null;
  const referenceDate = useMemo(() => new Date(), []);
  const academicYearStart = getAcademicYearStart(referenceDate);
  const academicYear = values?.tahunMulai || values?.tahunSelesai
    ? { start: values?.tahunMulai ?? "-", end: values?.tahunSelesai ?? "-" }
    : { start: `${academicYearStart}`, end: `${academicYearStart + 1}` };
  const entryYear = parseEntryYear(values?.tahunMasuk) ?? parseEntryYear(values?.angkatan) ?? parseEntryYear(letter?.createdBy?.mahasiswa?.tahunMasuk) ?? parseEntryYear(letter?.createdBy?.mahasiswa?.angkatan);
  const computedSemNum = getSemesterNumber(entryYear, referenceDate);
  const semesterLabel = values?.semester
    ? `${Number(values.semester)} (${spellNumberId(Number(values.semester))})`
    : computedSemNum ? `${computedSemNum} (${spellNumberId(computedSemNum)})` : "-";

  const statusLabel = useMemo(() => {
    const s = letter?.status ?? "";
    if (s === "PENDING") return "Menunggu TTD";
    if (s === "IN_PROGRESS") return "Perlu Revisi";
    if (s === "COMPLETED") return "Selesai";
    if (s === "REJECTED" || s === "MANAGER_REJECTED") return "Ditolak";
    return s || "-";
  }, [letter?.status]);

  const tabClass = (mode: SignatureMode) =>
    `flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
      signatureMode === mode
        ? "border-blue-600 bg-blue-50 text-blue-700"
        : "border-slate-200 text-slate-700 hover:bg-slate-50"
    }`;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER */}
      <header className="bg-white border-b px-6 py-4 shadow-sm">
        <div className="flex items-center text-sm text-gray-500 mb-2">
          <Link href="/manajerTU/dashboard" className="hover:text-blue-600">Dashboard</Link>
          <span className="mx-2">/</span>
          <Link href="/manajerTU/penerima" className="hover:text-blue-600">Surat Masuk</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-700 font-medium">Penandatanganan</span>
        </div>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Penandatanganan Surat</h1>
            <p className="text-sm text-gray-600">Tandatangani surat sebelum diterbitkan</p>
          </div>
          <Link
            href={letterId ? `/manajerTU/identitas-pemohon?letterId=${letterId}` : "/manajerTU/identitas-pemohon"}
            className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            Kembali
          </Link>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-6 p-6">
        {/* LEFT PANEL */}
        <div className="lg:w-80 space-y-6">
          {/* Detail Surat */}
          <div className="bg-white rounded-xl border shadow-sm p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Detail Surat
            </h3>
            <div className="space-y-3">
              <DetailItem label="No. Surat" value={values?.nomorSurat ?? values?.nomor ?? "-"} />
              <DetailItem label="Pengaju" value={letter?.createdBy?.name ?? "-"} />
              <DetailItem label="Perihal" value={letter?.letterType?.name ?? "-"} />
              <DetailItem label="Tanggal" value={formatTanggal(letter?.createdAt)} />
              <DetailItem label="Status" value={statusLabel} />
            </div>
          </div>

          {/* Signature Panel */}
          <div className="bg-white rounded-xl border shadow-sm p-5">
            <h3 className="font-semibold mb-3">Tanda Tangan Digital</h3>

            {/* 3 Tabs */}
            <div className="mb-4 flex gap-1.5 text-sm">
              <button type="button" onClick={() => setSignatureMode("saved")} className={tabClass("saved")}>TTD Tersimpan</button>
              <button type="button" onClick={() => setSignatureMode("scratch")} className={tabClass("scratch")}>Scratchpad</button>
              <button type="button" onClick={() => setSignatureMode("upload")} className={tabClass("upload")}>Upload</button>
            </div>

            {/* Current applied signature preview */}
            {signature && (
              <div className="mb-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-center">
                <img src={signature} alt="Tanda Tangan" className="max-h-16 w-auto mx-auto object-contain dark:invert" />
                <p className="mt-1 text-xs text-gray-500">Tanda tangan siap digunakan</p>
              </div>
            )}

            {/* Tab: TTD Tersimpan */}
            {signatureMode === "saved" && (
              <div className="space-y-3">
                {savedSig ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="mb-2 text-xs font-semibold text-slate-600">TTD Tersimpan</p>
                    <img src={savedSig} alt="TTD Tersimpan" className="max-h-20 w-auto mx-auto object-contain dark:invert" />
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
                    Belum ada TTD tersimpan. Buat dari Scratchpad atau Upload.
                  </div>
                )}
                {savedSig && (
                  <button
                    type="button"
                    onClick={() => { localStorage.removeItem("managerSignatureSaved"); setSavedSig(null); }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Hapus TTD Tersimpan
                  </button>
                )}
              </div>
            )}

            {/* Tab: Scratchpad */}
            {signatureMode === "scratch" && (
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-xs font-semibold text-slate-600 mb-2">Gambar tanda tangan</div>
                <canvas
                  ref={canvasRef}
                  className="h-72 w-full rounded-md border border-slate-200 bg-white"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                />
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveScratch}
                    className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
                  >
                    Simpan TTD
                  </button>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Bersihkan
                  </button>
                </div>
              </div>
            )}

            {/* Tab: Upload */}
            {signatureMode === "upload" && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg text-sm hover:bg-blue-700 transition"
                >
                  {pendingUpload ? "Ganti File" : "Pilih File TTD"}
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                {pendingUpload && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-3">
                    <img src={pendingUpload} alt="Preview upload" className="max-h-24 w-auto mx-auto object-contain" />
                    <button
                      type="button"
                      onClick={() => saveToSaved(pendingUpload)}
                      className="w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700 hover:bg-blue-100"
                    >
                      Simpan sebagai TTD Tersimpan
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Bottom row: Pakai + Hapus */}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={handleApply}
                disabled={(signatureMode === "saved" && !savedSig) || (signatureMode === "upload" && !pendingUpload)}
                className="flex-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Pakai TTD
              </button>
              <button
                type="button"
                onClick={() => applySignature(null)}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Hapus TTD
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl border shadow-sm p-5">
            <h3 className="font-semibold mb-4">Aksi Cepat</h3>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="block w-full text-center border border-gray-300 text-gray-700 py-3 rounded-lg text-sm hover:bg-gray-50 transition"
              >
                Lihat Pratinjau
              </button>
            </div>
          </div>
        </div>

        {/* MAIN PREVIEW */}
        <div className="flex-1 flex flex-col">
          <div className="bg-white rounded-xl border shadow-sm p-4 mb-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">Pratinjau Surat</span>
                {signature
                  ? <span className="text-xs text-blue-600 px-2 py-1 bg-blue-50 rounded">Geser TTD · Tarik sudut biru untuk resize</span>
                  : <span className="text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded">Halaman 1 dari 1</span>
                }
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setZoom(z => Math.max(z - 0.1, 0.5))} className="p-2 border rounded-lg hover:bg-gray-50">
                  <ZoomOut className="w-5 h-5" />
                </button>
                <span className="w-16 text-center text-sm font-medium">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom(z => Math.min(z + 0.1, 2))} className="p-2 border rounded-lg hover:bg-gray-50">
                  <ZoomIn className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-xl border shadow-sm p-8 overflow-auto">
            <div className="flex justify-center">
              <div className="transition-transform duration-200 origin-top" style={{ transform: `scale(${zoom})` }}>
                <div ref={letterWrapRef} className="relative border border-slate-300 bg-white shadow-sm">
                  <StudentLetterPreview
                    nomor={values?.nomorSurat ?? values?.nomor ?? "-"}
                    applicant={{
                      name: values?.namaLengkap ?? values?.nama ?? "-",
                      nim: values?.nim ?? "-",
                      program: values?.programStudi ?? "-",
                      birthPlace: values?.tempatLahir ?? "-",
                      birthDate: formatTanggal(values?.tanggalLahir),
                      address: values?.alamat ?? "-",
                      semester: semesterLabel,
                    }}
                    academicYear={academicYear}
                    keperluan={values?.keperluan ?? "-"}
                    signatureImage={null}
                    signatureDate={signatureDate ?? undefined}
                  />
                  {signature && sigPos && sigSize.w > 0 && (
                    <div
                      style={{ position: "absolute", left: sigPos.x, top: sigPos.y, width: sigSize.w, height: sigSize.h, cursor: "grab", userSelect: "none", touchAction: "none", overflow: "hidden" }}
                      onPointerDown={onDragDown}
                      onPointerMove={onDragMove}
                      onPointerUp={onDragUp}
                    >
                      <img src={signature} alt="TTD" style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "center", display: "block", pointerEvents: "none" }} draggable={false} />
                      {/* resize handle */}
                      <div
                        style={{ position: "absolute", bottom: -5, right: -5, width: 12, height: 12, background: "#3b82f6", borderRadius: 2, cursor: "se-resize", border: "2px solid white", touchAction: "none" }}
                        onPointerDown={onResizeDown}
                        onPointerMove={onResizeMove}
                        onPointerUp={onResizeUp}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER ACTIONS */}
      <footer className="bg-white border-t px-6 py-4 mt-6">
        <div className="flex justify-between items-center">
          <Link
            href={letterId ? `/manajerTU/identitas-pemohon?letterId=${letterId}` : "/manajerTU/identitas-pemohon"}
            className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm hover:bg-gray-50 transition"
          >
            <ChevronLeft className="w-4 h-4" />
            Kembali ke Detail
          </Link>
          <div className="flex gap-3">
            <button
              onClick={() => applySignature(null)}
              className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            <button
              onClick={handleSaveAndNext}
              className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition"
            >
              <Save className="w-4 h-4" />
              Simpan & Tandatangani
            </button>
          </div>
        </div>
      </footer>

      {/* Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowPreviewModal(false)}>
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Pratinjau Surat</h2>
              <button type="button" onClick={() => setShowPreviewModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <StudentLetterPreview
                nomor={values?.nomorSurat ?? values?.nomor ?? "-"}
                applicant={{
                  name: values?.namaLengkap ?? values?.nama ?? "-",
                  nim: values?.nim ?? "-",
                  program: values?.programStudi ?? "-",
                  birthPlace: values?.tempatLahir ?? "-",
                  birthDate: formatTanggal(values?.tanggalLahir),
                  address: values?.alamat ?? "-",
                  semester: semesterLabel,
                }}
                academicYear={academicYear}
                keperluan={values?.keperluan ?? "-"}
                signatureImage={signature}
                signatureDate={signatureDate ?? undefined}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-600">{label}</span>
      <span className="font-medium text-gray-800">{value}</span>
    </div>
  );
}
