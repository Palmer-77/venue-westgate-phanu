import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { can, formatThaiDate, type FinanceDocumentDto } from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useAuth } from "../../lib/auth";

const MAX_PDF_SIZE = 25 * 1024 * 1024;

export function CmsFinancePage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const canUpload = !!user && can(user.role, "finance", "create");

  const { data, isLoading } = useQuery({
    queryKey: ["finance-documents"],
    queryFn: () => api.get<{ documents: FinanceDocumentDto[] }>("/finance/documents"),
  });

  const upload = useMutation({
    mutationFn: (form: FormData) => api.postForm<{ document: FinanceDocumentDto }>("/finance/documents", form),
    onSuccess: () => {
      setError(null);
      setFile(null);
      setTitle("");
      setPeriodLabel("");
      formRef.current?.reset();
      void qc.invalidateQueries({ queryKey: ["finance-documents"] });
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "อัปโหลด PDF ไม่สำเร็จ"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setError("กรุณาเลือกไฟล์ PDF");
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      setError("ไฟล์ PDF ต้องมีขนาดไม่เกิน 25 MB");
      return;
    }
    const form = new FormData();
    form.set("file", file);
    form.set("title", title);
    form.set("periodLabel", periodLabel);
    setError(null);
    upload.mutate(form);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-extrabold">งบการเงิน</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        อัปโหลดเอกสาร PDF ให้ลูกบ้านเลือกดูใน LIFF ไฟล์เก็บใน R2
      </p>

      <Card className="mt-6 space-y-4">
        {canUpload ? (
          <form ref={formRef} className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit}>
            <label className="text-sm font-semibold">
              ชื่อเอกสาร (ไม่บังคับ)
              <input
                className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                placeholder="ใช้ชื่อไฟล์หากเว้นว่าง"
              />
            </label>
            <label className="text-sm font-semibold">
              รอบบัญชี (ไม่บังคับ)
              <input
                className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                maxLength={80}
                placeholder="เช่น มกราคม 2570"
              />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              ไฟล์ PDF (ไม่เกิน 25 MB)
              <input
                className="mt-1 block w-full text-sm"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {error ? <p className="text-sm text-[var(--color-deficit)] sm:col-span-2">{error}</p> : null}
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" disabled={!file || upload.isPending}>
                {upload.isPending ? "กำลังอัปโหลด…" : "อัปโหลด PDF ให้ลูกบ้าน"}
              </Button>
            </div>
          </form>
        ) : null}

        <div className="divide-y divide-[var(--color-rule)]">
          {(data?.documents ?? []).map((doc) => (
            <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="font-semibold">{doc.title}</div>
                <div className="text-xs text-[var(--color-muted)]">
                  {[doc.periodLabel, doc.fileName, `${Math.ceil(doc.fileSize / 1024)} KB`, formatThaiDate(doc.uploadedAt)].filter(Boolean).join(" · ")}
                </div>
              </div>
              <a className="shrink-0 font-semibold" href={`/api/public/finance/documents/${doc.id}/file`} target="_blank" rel="noreferrer">
                Preview PDF
              </a>
            </div>
          ))}
          {isLoading ? <p className="py-3 text-sm text-[var(--color-muted)]">กำลังโหลดเอกสาร…</p> : null}
          {data && data.documents.length === 0 ? (
            <p className="py-3 text-sm text-[var(--color-muted)]">ยังไม่มีเอกสาร PDF</p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
