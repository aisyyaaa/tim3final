"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState, useRef, ChangeEvent } from "react";
import { ChevronDown, Eye, FileText, Trash2, UploadCloud } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { StudentNavbar } from "@/components/student/StudentNavbar";
import { PageHeader } from "@/components/PageHeader";
import { FormStepper } from "@/components/FormStepper";

const steps = [
  { label: "Info Pengajuan" },
  { label: "Detail Pengajuan" },
  { label: "Lampiran" },
  { label: "Review & Ajukan" }
];

const breadcrumbItems = [
  { label: "Form Pengajuan Surat", href: "/mahasiswa/identitas-pemohon" },
  { label: "Lampiran" }
];

type Attachment = {
  id: string;
  name: string;
  url?: string;
  size: string;
  fileSize: number;
  type: string;
  typeLabel: string;
  badgeColor: string;
  isMain?: boolean;
  file?: File;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export default function LampiranPage() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [, setSidebarOpen] = useState(false);
  const draftId = searchParams?.get("draftId");
  const isResubmit = searchParams?.get("resubmit") === "1";
  const revision = searchParams?.get("revision") === "1";
  const letterId = searchParams?.get("letterId");
  const queryParts = [
    ...(revision ? ["revision=1"] : []),
    ...(isResubmit ? ["resubmit=1"] : []),
    ...(letterId ? [`letterId=${letterId}`] : []),
  ];
  const query = queryParts.length ? `?${queryParts.join("&")}` : "";
  const backHref = draftId
    ? `/mahasiswa/detail-pengajuan?draftId=${draftId}${query ? `&${query.slice(1)}` : ""}`
    : `/mahasiswa/detail-pengajuan${query}`;
  const nextHref = draftId
    ? `/mahasiswa/review-ajukan?draftId=${draftId}${query ? `&${query.slice(1)}` : ""}`
    : `/mahasiswa/review-ajukan${query}`;
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const isSavingRef = useRef(false);
  const isUploadingRef = useRef(false);

  useEffect(() => {
    if (!draftId) return;
    const loadDraft = async () => {
      try {
        const response = await fetch(`${API_BASE}/drafts/${draftId}`, {
          credentials: "include",
        });
        if (!response.ok) return;
        const draft = (await response.json()) as {
          data?: { attachments?: Attachment[] };
        };
        setAttachments((draft.data?.attachments ?? []).filter((item) => item.isMain));
      } catch (error) {
        console.warn("Failed to load draft attachments", error);
      }
    };
    loadDraft();
  }, [draftId]);

  useEffect(() => {
    const revisionParam = searchParams?.get("revision");
    const letterParam = searchParams?.get("letterId");
    if (letterParam) {
      sessionStorage.setItem("revisionLetterId", letterParam);
      return;
    }
    if (!revisionParam) return;
    const stored = sessionStorage.getItem("revisionLetterId");
    if (!stored) return;
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("letterId", stored);
    router.replace(`${pathname}?${params.toString()}`);
  }, [pathname, router, searchParams]);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const uploadAttachment = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("jenis_file", "lampiran");
    const response = await fetch(`${API_BASE}/minio/upload-file`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    if (!response.ok) throw new Error("Upload failed");
    const result = (await response.json()) as { url?: string };
    return result.url ?? "";
  };

  const handleSaveDraft = async () => {
    if (!draftId || isSavingRef.current) return;
    isSavingRef.current = true;
    const payload = attachments.map(({ id, name, url, type, typeLabel, size, fileSize }) => ({
      id,
      name,
      url: url ?? "",
      type,
      typeLabel,
      isMain: true,
      size,
      fileSize,
    }));
    try {
      await fetch(`${API_BASE}/drafts/${draftId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { attachments: payload } }),
      });
    } finally {
      isSavingRef.current = false;
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files) return;
    const newAttachments: Attachment[] = [];
    for (const file of Array.from(files)) {
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
      if (!validTypes.includes(file.type)) {
        alert("Format file harus PDF, JPG, atau PNG");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran file maksimal 5MB");
        continue;
      }
      const fileType = file.type.includes("image") ? "image" : "pdf";
      const typeLabel = fileType === "image" ? "Foto" : "KTM";
      const badgeColor = fileType === "image" ? "bg-blue-100 text-blue-600" : "bg-red-100 text-red-600";
      try {
        isUploadingRef.current = true;
        const url = await uploadAttachment(file);
        newAttachments.push({
          id: `${Date.now()}-${Math.random()}`,
          name: file.name,
          url,
          size: formatFileSize(file.size),
          fileSize: file.size,
          type: fileType,
          typeLabel,
          badgeColor,
          file,
          isMain: true,
        });
      } catch (error) {
        console.warn("Upload failed", error);
        alert("Gagal mengunggah lampiran.");
      } finally {
        isUploadingRef.current = false;
      }
    }
    setAttachments((prev) => [...prev, ...newAttachments]);
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleViewAttachment = (attachment: Attachment) => {
    if (attachment.url) {
      window.open(attachment.url, "_blank");
      return;
    }
    if (attachment.file) {
      window.open(URL.createObjectURL(attachment.file), "_blank");
    }
  };

  useEffect(() => {
    if (!draftId || isUploadingRef.current) return;
    const timer = setTimeout(() => { void handleSaveDraft(); }, 800);
    return () => clearTimeout(timer);
  }, [draftId, attachments]);

  return (
    <div className="min-h-screen bg-[#F3F3F3]">
      <StudentNavbar onMenuClick={() => setSidebarOpen((prev) => !prev)} />

      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-16 pt-10 sm:px-6">
        <PageHeader
          title="Lampiran"
          breadcrumbItems={breadcrumbItems}
          description=""
        />

        <FormStepper steps={steps} currentStep={3} />

        <AttachmentSection
          attachments={attachments}
          onFileUpload={handleFileUpload}
          onRemoveAttachment={handleRemoveAttachment}
          onViewAttachment={handleViewAttachment}
          dragOver={dragOver}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFileUpload(e.dataTransfer.files); }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
        />

        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            onClick={async () => {
              await handleSaveDraft();
              router.push(backHref);
            }}
          >
            Kembali
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-full border border-[#0A77C8] px-5 py-2 text-sm font-semibold text-[#0A77C8] transition hover:bg-[#0A77C8]/10"
              onClick={handleSaveDraft}
            >
              Simpan Draft
            </button>
            <Link
              href={nextHref}
              className="rounded-full bg-[#0A77C8] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#085ea0]"
              onClick={async (e) => {
                if (attachments.length === 0) {
                  e.preventDefault();
                  alert("Harap unggah minimal 1 lampiran utama");
                  return;
                }
                await handleSaveDraft();
              }}
            >
              Lanjut
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

interface AttachmentSectionProps {
  attachments: Attachment[];
  onFileUpload: (files: FileList | null) => void;
  onRemoveAttachment: (id: string) => void;
  onViewAttachment: (attachment: Attachment) => void;
  dragOver: boolean;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
}

function AttachmentSection({
  attachments,
  onFileUpload,
  onRemoveAttachment,
  onViewAttachment,
  dragOver,
  onDrop,
  onDragOver,
  onDragLeave,
}: AttachmentSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 sm:p-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-gray-900">
          Lampiran Utama <span className="text-red-500">*</span>
        </h2>
        <p className="text-sm text-gray-600">Unggah KTM. Format: PDF, JPG, PNG. Maks: 5MB/file.</p>
      </div>

      <div
        className={`mt-4 rounded-xl border-2 border-dashed ${dragOver ? "border-[#0A77C8] bg-[#0A77C8]/5" : "border-gray-300"} bg-gray-50 px-6 py-8 text-center text-sm text-gray-600 transition-colors`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            onFileUpload(e.target.files);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
          className="hidden"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
        />
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0A77C8]/10 text-[#0A77C8]">
          <UploadCloud size={22} />
        </div>
        <p className="mt-3 text-base font-semibold text-gray-800">
          Seret & lepas atau{" "}
          <button
            type="button"
            className="text-[#0A77C8] underline underline-offset-4"
            onClick={() => fileInputRef.current?.click()}
          >
            pilih file
          </button>
        </p>
        <p className="text-xs text-gray-500">untuk diunggah</p>
      </div>

      {attachments.length > 0 ? (
        <div className="mt-4 space-y-3">
          {attachments.map((item) => (
            <AttachmentRow
              key={item.id}
              attachment={item}
              onRemove={() => onRemoveAttachment(item.id)}
              onView={() => onViewAttachment(item)}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 text-sm text-gray-500">Belum ada lampiran.</div>
      )}
    </section>
  );
}

function AttachmentRow({ attachment, onRemove, onView }: { attachment: Attachment; onRemove: () => void; onView: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 shadow-sm">
      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${attachment.badgeColor}`}>
        <FileText size={18} />
      </div>
      <div className="flex flex-1 flex-col text-sm">
        <span className="font-semibold text-gray-900">{attachment.name}</span>
        <span className="text-xs text-gray-500">{attachment.size}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm font-medium text-gray-800">
          <span>{attachment.typeLabel}</span>
          <ChevronDown size={16} className="text-gray-500" />
        </div>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100"
          aria-label="Lihat lampiran"
          onClick={onView}
        >
          <Eye size={18} />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-red-600"
          aria-label="Hapus lampiran"
          onClick={onRemove}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
}
