import { assertPermission, nowIso, type FinanceDocumentDto } from "@vwg/shared";
import { AppError, newId, type Env } from "../lib/env";

export const MAX_FINANCE_PDF_BYTES = 25 * 1024 * 1024;

type FinanceDocumentRow = {
  id: string;
  title: string;
  period_label: string | null;
  file_name: string;
  object_key: string;
  file_size: number;
  uploaded_by: string;
  uploaded_at: string;
};

function mapDocument(row: FinanceDocumentRow): FinanceDocumentDto {
  return {
    id: row.id,
    title: row.title,
    periodLabel: row.period_label,
    fileName: row.file_name,
    fileSize: row.file_size,
    uploadedAt: row.uploaded_at,
    uploadedBy: row.uploaded_by,
  };
}

export async function listFinanceDocuments(
  env: Env,
  includeUploader = false,
): Promise<FinanceDocumentDto[]> {
  const columns = includeUploader
    ? "id, title, period_label, file_name, file_size, uploaded_by, uploaded_at"
    : "id, title, period_label, file_name, file_size, uploaded_at";
  const { results } = await env.DB.prepare(
    `SELECT ${columns} FROM finance_documents ORDER BY uploaded_at DESC LIMIT 100`,
  ).all<FinanceDocumentRow>();
  return (results ?? []).map((row) => mapDocument(row));
}

export async function uploadFinanceDocument(
  env: Env,
  input: { file: File; title?: string; periodLabel?: string },
  userId: string,
  actorRole: string,
): Promise<FinanceDocumentDto> {
  assertPermission(actorRole, "finance", "create");

  const { file } = input;
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new AppError("กรุณาเลือกไฟล์ PDF", 400);
  }
  if (file.size <= 0 || file.size > MAX_FINANCE_PDF_BYTES) {
    throw new AppError("ไฟล์ PDF ต้องมีขนาดไม่เกิน 25 MB", 400);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = new TextDecoder().decode(bytes.subarray(0, 5));
  if (signature !== "%PDF-") {
    throw new AppError("ไฟล์ที่เลือกไม่ใช่ PDF ที่ถูกต้อง", 400);
  }

  const originalName = file.name.split(/[\\/]/).pop() ?? "document.pdf";
  const fileName = originalName.replace(/[\u0000-\u001f\u007f]/g, "_").slice(0, 180);
  const title = (input.title?.trim() || fileName.replace(/\.pdf$/i, "")).slice(0, 160);
  const periodLabel = input.periodLabel?.trim().slice(0, 80) || null;
  if (!title) throw new AppError("กรุณาระบุชื่อเอกสาร", 400);

  const id = newId("fdoc");
  const objectKey = `${id}.pdf`;
  const uploadedAt = nowIso();
  await env.FINANCE_PDFS.put(objectKey, bytes, {
    httpMetadata: {
      contentType: "application/pdf",
      cacheControl: "public, max-age=300",
    },
  });

  try {
    await env.DB.prepare(
      `INSERT INTO finance_documents
       (id, title, period_label, file_name, object_key, file_size, uploaded_by, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, title, periodLabel, fileName, objectKey, file.size, userId, uploadedAt)
      .run();
  } catch (error) {
    await env.FINANCE_PDFS.delete(objectKey);
    throw error;
  }

  return {
    id,
    title,
    periodLabel,
    fileName,
    fileSize: file.size,
    uploadedAt,
    uploadedBy: userId,
  };
}

export async function getFinanceDocumentFile(
  env: Env,
  id: string,
): Promise<{ object: R2ObjectBody; fileName: string } | null> {
  const row = await env.DB.prepare(
    "SELECT object_key, file_name FROM finance_documents WHERE id = ?",
  )
    .bind(id)
    .first<{ object_key: string; file_name: string }>();
  if (!row) return null;
  const object = await env.FINANCE_PDFS.get(row.object_key);
  return object ? { object, fileName: row.file_name } : null;
}
