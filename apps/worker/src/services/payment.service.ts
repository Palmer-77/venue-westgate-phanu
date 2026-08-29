import {
  assertPermission,
  businessDate,
  nowIso,
  type PaymentPeriodDto,
  type PaymentPeriodStatus,
  type PaymentSlipDto,
  type PaymentSlipStatus,
  type PublicPaymentDto,
} from "@vwg/shared";
import { AppError, newId, type Env } from "../lib/env";
import { listPaymentInfo } from "./content.service";

const MAX_SLIP_BYTES = 5 * 1024 * 1024;

export function computePeriodStatus(
  uploadStart: string,
  uploadEnd: string,
  today = businessDate(),
): PaymentPeriodStatus {
  if (today < uploadStart) return "upcoming";
  if (today > uploadEnd) return "closed";
  return "open";
}

function mapPeriod(row: Record<string, unknown>): PaymentPeriodDto {
  const uploadStart = String(row.upload_start);
  const uploadEnd = String(row.upload_end);
  return {
    id: String(row.id),
    label: String(row.label),
    amount: Number(row.amount),
    uploadStart,
    uploadEnd,
    status: computePeriodStatus(uploadStart, uploadEnd),
    instructions: row.instructions ? String(row.instructions) : null,
    active: !!row.active,
  };
}

function mapSlip(row: Record<string, unknown>): PaymentSlipDto {
  return {
    id: String(row.id),
    periodId: String(row.period_id),
    periodLabel: String(row.period_label ?? ""),
    houseNo: String(row.house_no),
    amount: Number(row.amount),
    status: row.status as PaymentSlipStatus,
    lineUserId: row.line_user_id ? String(row.line_user_id) : null,
    lineDisplayName: row.line_display_name ? String(row.line_display_name) : null,
    adminNote: row.admin_note ? String(row.admin_note) : null,
    hasImage: !!(row.slip_image_key || row.slip_data),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listPaymentPeriods(env: Env): Promise<PaymentPeriodDto[]> {
  const { results } = await env.DB.prepare(
    `SELECT * FROM payment_periods ORDER BY upload_start DESC LIMIT 24`,
  ).all();
  return (results ?? []).map(mapPeriod);
}

export async function getCurrentPaymentPeriod(env: Env): Promise<PaymentPeriodDto | null> {
  const today = businessDate();
  const { results } = await env.DB.prepare(
    `SELECT * FROM payment_periods WHERE active = 1 ORDER BY upload_start DESC`,
  ).all();

  const periods = (results ?? []).map(mapPeriod);
  const open = periods.find((p) => p.status === "open");
  if (open) return open;

  const upcoming = periods
    .filter((p) => p.status === "upcoming")
    .sort((a, b) => a.uploadStart.localeCompare(b.uploadStart))[0];
  if (upcoming) return upcoming;

  return periods.find((p) => p.uploadEnd <= today) ?? periods[0] ?? null;
}

export async function getPublicPayment(env: Env): Promise<PublicPaymentDto> {
  return {
    accounts: await listPaymentInfo(env, true),
    currentPeriod: await getCurrentPaymentPeriod(env),
  };
}

export async function createPaymentPeriod(
  env: Env,
  input: {
    label: string;
    amount: number;
    uploadStart: string;
    uploadEnd: string;
    instructions?: string;
  },
  actorRole: string,
): Promise<PaymentPeriodDto> {
  assertPermission(actorRole, "payment", "create");
  if (input.uploadEnd < input.uploadStart) {
    throw new AppError("วันสิ้นสุดต้องไม่ก่อนวันเริ่ม", 400);
  }

  const id = newId("pperiod");
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO payment_periods (id, label, amount, upload_start, upload_end, instructions, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
  )
    .bind(
      id,
      input.label.trim(),
      input.amount,
      input.uploadStart,
      input.uploadEnd,
      input.instructions?.trim() || null,
      ts,
      ts,
    )
    .run();

  const row = await env.DB.prepare(`SELECT * FROM payment_periods WHERE id = ?`).bind(id).first();
  return mapPeriod(row!);
}

export async function updatePaymentPeriod(
  env: Env,
  id: string,
  input: Partial<{
    label: string;
    amount: number;
    uploadStart: string;
    uploadEnd: string;
    instructions: string | null;
    active: boolean;
  }>,
  actorRole: string,
): Promise<PaymentPeriodDto> {
  assertPermission(actorRole, "payment", "update");
  const existing = await env.DB.prepare(`SELECT * FROM payment_periods WHERE id = ?`)
    .bind(id)
    .first();
  if (!existing) throw new AppError("ไม่พบรอบชำระ", 404);

  const ts = nowIso();
  await env.DB.prepare(
    `UPDATE payment_periods SET
      label = COALESCE(?, label),
      amount = COALESCE(?, amount),
      upload_start = COALESCE(?, upload_start),
      upload_end = COALESCE(?, upload_end),
      instructions = COALESCE(?, instructions),
      active = COALESCE(?, active),
      updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      input.label?.trim() ?? null,
      input.amount ?? null,
      input.uploadStart ?? null,
      input.uploadEnd ?? null,
      input.instructions === undefined ? null : input.instructions,
      input.active === undefined ? null : input.active ? 1 : 0,
      ts,
      id,
    )
    .run();

  const row = await env.DB.prepare(`SELECT * FROM payment_periods WHERE id = ?`).bind(id).first();
  return mapPeriod(row!);
}

export async function listPaymentSlips(
  env: Env,
  query: { periodId?: string; status?: PaymentSlipStatus } = {},
): Promise<PaymentSlipDto[]> {
  const conditions: string[] = [];
  const binds: string[] = [];

  if (query.periodId) {
    conditions.push("s.period_id = ?");
    binds.push(query.periodId);
  }
  if (query.status) {
    conditions.push("s.status = ?");
    binds.push(query.status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `
    SELECT s.*, p.label as period_label
    FROM payment_slips s
    JOIN payment_periods p ON p.id = s.period_id
    ${where}
    ORDER BY s.created_at DESC
    LIMIT 100`;

  const stmt = env.DB.prepare(sql);
  const { results } =
    binds.length > 0 ? await stmt.bind(...binds).all() : await stmt.all();
  return (results ?? []).map(mapSlip);
}

export async function listSlipsByLineUser(
  env: Env,
  lineUserId: string,
): Promise<PaymentSlipDto[]> {
  const { results } = await env.DB.prepare(
    `SELECT s.*, p.label as period_label
     FROM payment_slips s
     JOIN payment_periods p ON p.id = s.period_id
     WHERE s.line_user_id = ?
     ORDER BY s.created_at DESC
     LIMIT 20`,
  )
    .bind(lineUserId)
    .all();
  return (results ?? []).map(mapSlip);
}

async function storeSlipImage(
  env: Env,
  slipId: string,
  imageBase64: string,
  contentType: string,
): Promise<{ slipImageKey: string | null; slipData: string | null }> {
  const bytes = Uint8Array.from(atob(imageBase64), (c) => c.charCodeAt(0));
  if (bytes.byteLength > MAX_SLIP_BYTES) {
    throw new AppError("ไฟล์ใหญ่เกิน 5 MB", 400);
  }

  const ext =
    contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const key = `slips/${slipId}.${ext}`;

  if (env.MEDIA) {
    await env.MEDIA.put(key, bytes, { httpMetadata: { contentType } });
    return { slipImageKey: key, slipData: null };
  }

  return { slipImageKey: null, slipData: imageBase64 };
}

export async function createPaymentSlip(
  env: Env,
  input: {
    periodId: string;
    houseNo: string;
    amount: number;
    imageBase64: string;
    contentType?: string;
    lineUserId?: string;
    lineDisplayName?: string;
  },
): Promise<PaymentSlipDto> {
  const periodRow = await env.DB.prepare(`SELECT * FROM payment_periods WHERE id = ? AND active = 1`)
    .bind(input.periodId)
    .first();
  if (!periodRow) throw new AppError("ไม่พบรอบชำระ", 404);

  const period = mapPeriod(periodRow);
  if (period.status !== "open") {
    throw new AppError("ยังไม่เปิดรับสลิปในรอบนี้", 409);
  }

  const id = newId("pslip");
  const ts = nowIso();
  const contentType = input.contentType ?? "image/jpeg";
  const stored = await storeSlipImage(env, id, input.imageBase64, contentType);

  await env.DB.prepare(
    `INSERT INTO payment_slips (
      id, period_id, house_no, amount, slip_image_key, slip_data,
      line_user_id, line_display_name, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
  )
    .bind(
      id,
      input.periodId,
      input.houseNo.trim(),
      input.amount,
      stored.slipImageKey,
      stored.slipData,
      input.lineUserId ?? null,
      input.lineDisplayName ?? null,
      ts,
      ts,
    )
    .run();

  const row = await env.DB.prepare(
    `SELECT s.*, p.label as period_label FROM payment_slips s
     JOIN payment_periods p ON p.id = s.period_id WHERE s.id = ?`,
  )
    .bind(id)
    .first();
  return mapSlip(row!);
}

export async function updatePaymentSlipStatus(
  env: Env,
  id: string,
  status: PaymentSlipStatus,
  adminNote: string | undefined,
  actorRole: string,
): Promise<PaymentSlipDto> {
  assertPermission(actorRole, "payment", "update");
  const existing = await env.DB.prepare(`SELECT id FROM payment_slips WHERE id = ?`)
    .bind(id)
    .first();
  if (!existing) throw new AppError("ไม่พบสลิป", 404);

  const ts = nowIso();
  await env.DB.prepare(
    `UPDATE payment_slips SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(status, adminNote?.trim() || null, ts, id)
    .run();

  const row = await env.DB.prepare(
    `SELECT s.*, p.label as period_label FROM payment_slips s
     JOIN payment_periods p ON p.id = s.period_id WHERE s.id = ?`,
  )
    .bind(id)
    .first();
  return mapSlip(row!);
}

export async function getSlipImage(
  env: Env,
  id: string,
  requester: { lineUserId?: string; isCms: boolean },
): Promise<{ bytes: Uint8Array; contentType: string }> {
  const row = await env.DB.prepare(`SELECT * FROM payment_slips WHERE id = ?`)
    .bind(id)
    .first<Record<string, unknown>>();
  if (!row) throw new AppError("ไม่พบสลิป", 404);

  if (!requester.isCms && row.line_user_id !== requester.lineUserId) {
    throw new AppError("ไม่มีสิทธิ์ดูสลิปนี้", 403);
  }

  if (row.slip_image_key && env.MEDIA) {
    const obj = await env.MEDIA.get(String(row.slip_image_key));
    if (!obj) throw new AppError("ไม่พบไฟล์สลิป", 404);
    const bytes = new Uint8Array(await obj.arrayBuffer());
    return {
      bytes,
      contentType: obj.httpMetadata?.contentType ?? "image/jpeg",
    };
  }

  if (row.slip_data) {
    const bytes = Uint8Array.from(atob(String(row.slip_data)), (c) => c.charCodeAt(0));
    return { bytes, contentType: "image/jpeg" };
  }

  throw new AppError("ไม่มีรูปสลิป", 404);
}
