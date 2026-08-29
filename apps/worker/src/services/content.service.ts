import { assertPermission, nowIso, type AnnouncementDto, type ContactDto, type PaymentInfoDto } from "@vwg/shared";
import { AppError, newId, type Env } from "../lib/env";
import { broadcastAnnouncement, type LineBroadcastResult } from "./line.service";

export type AnnouncementResult = {
  announcement: AnnouncementDto;
  lineBroadcast?: LineBroadcastResult;
};

export async function listAnnouncements(env: Env, publicOnly = false): Promise<AnnouncementDto[]> {
  const sql = publicOnly
    ? `SELECT * FROM announcements WHERE published_at IS NOT NULL ORDER BY pinned DESC, published_at DESC`
    : `SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC`;
  const { results } = await env.DB.prepare(sql).all();
  return (results ?? []).map(mapAnnouncement);
}

function mapAnnouncement(row: Record<string, unknown>): AnnouncementDto {
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body),
    pinned: !!row.pinned,
    publishedAt: row.published_at ? String(row.published_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function createAnnouncement(
  env: Env,
  input: { title: string; body: string; pinned?: boolean; publish?: boolean; lineBroadcast?: boolean },
  actorRole: string,
): Promise<AnnouncementResult> {
  assertPermission(actorRole, "announcements", "create");
  const id = newId("ann");
  const ts = nowIso();
  const publishedAt = input.publish ? ts : null;
  await env.DB.prepare(
    `INSERT INTO announcements (id, title, body, pinned, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, input.title.trim(), input.body.trim(), input.pinned ? 1 : 0, publishedAt, ts, ts)
    .run();
  const announcement = mapAnnouncement({
    id,
    title: input.title,
    body: input.body,
    pinned: input.pinned ? 1 : 0,
    published_at: publishedAt,
    created_at: ts,
    updated_at: ts,
  });

  let lineBroadcast: LineBroadcastResult | undefined;
  if (input.publish && input.lineBroadcast !== false) {
    lineBroadcast = await broadcastAnnouncement(env, {
      title: announcement.title,
      body: announcement.body,
    });
  }

  return { announcement, lineBroadcast };
}

export async function updateAnnouncement(
  env: Env,
  id: string,
  input: { title?: string; body?: string; pinned?: boolean; publish?: boolean; lineBroadcast?: boolean },
  actorRole: string,
): Promise<AnnouncementResult> {
  assertPermission(actorRole, "announcements", "update");
  const existing = await env.DB.prepare(`SELECT * FROM announcements WHERE id = ?`).bind(id).first();
  if (!existing) throw new AppError("ไม่พบประกาศ", 404);
  const ts = nowIso();
  const title = input.title?.trim() ?? String(existing.title);
  const body = input.body?.trim() ?? String(existing.body);
  const pinned = input.pinned === undefined ? existing.pinned : input.pinned ? 1 : 0;
  const wasPublished = !!existing.published_at;
  let publishedAt = existing.published_at;
  if (input.publish) publishedAt = ts;
  await env.DB.prepare(
    `UPDATE announcements SET title = ?, body = ?, pinned = ?, published_at = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(title, body, pinned, publishedAt, ts, id)
    .run();
  const announcement = mapAnnouncement({
    ...existing,
    title,
    body,
    pinned,
    published_at: publishedAt,
    updated_at: ts,
  });

  let lineBroadcast: LineBroadcastResult | undefined;
  const newlyPublished = input.publish && !wasPublished;
  const rebroadcast = input.publish && input.lineBroadcast === true;
  if ((newlyPublished || rebroadcast) && input.lineBroadcast !== false) {
    lineBroadcast = await broadcastAnnouncement(env, { title, body });
  }

  return { announcement, lineBroadcast };
}

export async function deleteAnnouncement(env: Env, id: string, actorRole: string): Promise<void> {
  assertPermission(actorRole, "announcements", "delete");
  await env.DB.prepare(`DELETE FROM announcements WHERE id = ?`).bind(id).run();
}

export async function listPaymentInfo(env: Env, publicOnly = false): Promise<PaymentInfoDto[]> {
  const sql = publicOnly
    ? `SELECT * FROM payment_info WHERE active = 1 ORDER BY sort_order ASC`
    : `SELECT * FROM payment_info ORDER BY sort_order ASC`;
  const { results } = await env.DB.prepare(sql).all();
  return (results ?? []).map(mapPayment);
}

function mapPayment(row: Record<string, unknown>): PaymentInfoDto {
  return {
    id: String(row.id),
    bankName: String(row.bank_name),
    accountName: String(row.account_name),
    accountNumber: String(row.account_number),
    qrImageKey: row.qr_image_key ? String(row.qr_image_key) : null,
    instructions: row.instructions ? String(row.instructions) : null,
    sortOrder: Number(row.sort_order),
    active: !!row.active,
  };
}

export async function upsertPaymentInfo(
  env: Env,
  input: Omit<PaymentInfoDto, "id"> & { id?: string },
  actorRole: string,
): Promise<PaymentInfoDto> {
  assertPermission(actorRole, "payment", input.id ? "update" : "create");
  const ts = nowIso();
  const id = input.id ?? newId("pay");
  await env.DB.prepare(
    `INSERT INTO payment_info (id, bank_name, account_name, account_number, qr_image_key, instructions, sort_order, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       bank_name = excluded.bank_name,
       account_name = excluded.account_name,
       account_number = excluded.account_number,
       qr_image_key = excluded.qr_image_key,
       instructions = excluded.instructions,
       sort_order = excluded.sort_order,
       active = excluded.active,
       updated_at = excluded.updated_at`,
  )
    .bind(
      id,
      input.bankName,
      input.accountName,
      input.accountNumber,
      input.qrImageKey ?? null,
      input.instructions ?? null,
      input.sortOrder,
      input.active ? 1 : 0,
      ts,
      ts,
    )
    .run();
  return { ...input, id };
}

export async function listContacts(env: Env, publicOnly = false): Promise<ContactDto[]> {
  const sql = publicOnly
    ? `SELECT * FROM contacts WHERE active = 1 ORDER BY sort_order ASC`
    : `SELECT * FROM contacts ORDER BY sort_order ASC`;
  const { results } = await env.DB.prepare(sql).all();
  return (results ?? []).map(mapContact);
}

function mapContact(row: Record<string, unknown>): ContactDto {
  return {
    id: String(row.id),
    name: String(row.name),
    roleLabel: String(row.role_label),
    phone: row.phone ? String(row.phone) : null,
    lineUrl: row.line_url ? String(row.line_url) : null,
    sortOrder: Number(row.sort_order),
    active: !!row.active,
  };
}

export async function upsertContact(
  env: Env,
  input: Omit<ContactDto, "id"> & { id?: string },
  actorRole: string,
): Promise<ContactDto> {
  assertPermission(actorRole, "contacts", input.id ? "update" : "create");
  const ts = nowIso();
  const id = input.id ?? newId("ct");
  await env.DB.prepare(
    `INSERT INTO contacts (id, name, role_label, phone, line_url, sort_order, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       role_label = excluded.role_label,
       phone = excluded.phone,
       line_url = excluded.line_url,
       sort_order = excluded.sort_order,
       active = excluded.active,
       updated_at = excluded.updated_at`,
  )
    .bind(
      id,
      input.name,
      input.roleLabel,
      input.phone ?? null,
      input.lineUrl ?? null,
      input.sortOrder,
      input.active ? 1 : 0,
      ts,
      ts,
    )
    .run();
  return { ...input, id };
}

export async function deleteContact(env: Env, id: string, actorRole: string): Promise<void> {
  assertPermission(actorRole, "contacts", "delete");
  await env.DB.prepare(`DELETE FROM contacts WHERE id = ?`).bind(id).run();
}
