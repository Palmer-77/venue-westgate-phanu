import {
  assertPermission,
  nowIso,
  type RepairCategoryDto,
  type RepairTicketDto,
  type RepairTicketStatus,
} from "@vwg/shared";
import { AppError, newId, parseJson, type Env } from "../lib/env";

export async function listRepairCategories(env: Env, publicOnly = false): Promise<RepairCategoryDto[]> {
  const sql = publicOnly
    ? `SELECT * FROM repair_categories WHERE active = 1 ORDER BY sort_order ASC`
    : `SELECT * FROM repair_categories ORDER BY sort_order ASC`;
  const { results } = await env.DB.prepare(sql).all();
  return (results ?? []).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    active: !!r.active,
  }));
}

export async function listRepairTickets(env: Env): Promise<RepairTicketDto[]> {
  const { results } = await env.DB.prepare(
    `SELECT t.*, c.name as category_name FROM repair_tickets t
     JOIN repair_categories c ON c.id = t.category_id
     ORDER BY t.created_at DESC LIMIT 100`,
  ).all();
  return (results ?? []).map(mapTicket);
}

function mapTicket(row: Record<string, unknown>): RepairTicketDto {
  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    categoryName: String(row.category_name),
    houseNo: String(row.house_no),
    description: String(row.description),
    imageKeys: parseJson(String(row.image_keys_json ?? "[]"), []),
    status: row.status as RepairTicketStatus,
    lineUserId: row.line_user_id ? String(row.line_user_id) : null,
    lineDisplayName: row.line_display_name ? String(row.line_display_name) : null,
    adminNote: row.admin_note ? String(row.admin_note) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function createRepairTicket(
  env: Env,
  input: {
    categoryId: string;
    houseNo: string;
    description: string;
    imageKeys?: string[];
    lineUserId?: string;
    lineDisplayName?: string;
  },
): Promise<RepairTicketDto> {
  const id = newId("tk");
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO repair_tickets (
      id, category_id, house_no, description, image_keys_json, status,
      line_user_id, line_display_name, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`,
  )
    .bind(
      id,
      input.categoryId,
      input.houseNo.trim(),
      input.description.trim(),
      JSON.stringify(input.imageKeys ?? []),
      input.lineUserId ?? null,
      input.lineDisplayName ?? null,
      ts,
      ts,
    )
    .run();
  const cat = await env.DB.prepare(`SELECT name FROM repair_categories WHERE id = ?`)
    .bind(input.categoryId)
    .first<{ name: string }>();
  return mapTicket({
    id,
    category_id: input.categoryId,
    category_name: cat?.name ?? "",
    house_no: input.houseNo,
    description: input.description,
    image_keys_json: JSON.stringify(input.imageKeys ?? []),
    status: "open",
    line_user_id: input.lineUserId ?? null,
    line_display_name: input.lineDisplayName ?? null,
    admin_note: null,
    created_at: ts,
    updated_at: ts,
  });
}

export async function updateRepairTicket(
  env: Env,
  id: string,
  input: { status?: RepairTicketStatus; adminNote?: string },
  actorRole: string,
): Promise<RepairTicketDto> {
  assertPermission(actorRole, "repairs", "update");
  const existing = await env.DB.prepare(
    `SELECT t.*, c.name as category_name FROM repair_tickets t
     JOIN repair_categories c ON c.id = t.category_id WHERE t.id = ?`,
  )
    .bind(id)
    .first();
  if (!existing) throw new AppError("ไม่พบเรื่องแจ้งซ่อม", 404);
  const ts = nowIso();
  const status = input.status ?? existing.status;
  const adminNote = input.adminNote ?? existing.admin_note;
  await env.DB.prepare(
    `UPDATE repair_tickets SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(status, adminNote, ts, id)
    .run();
  return mapTicket({ ...existing, status, admin_note: adminNote, updated_at: ts });
}
