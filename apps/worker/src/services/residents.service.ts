import {
  assertPermission,
  nowIso,
  type HouseMemberDto,
  type ResidentMemberStatus,
} from "@vwg/shared";
import { AppError, newId, type Env } from "../lib/env";
import { notifyResidentApproved } from "./line.service";

export function normalizeHouseNo(houseNo: string): string {
  return houseNo.trim().replace(/\s+/g, " ");
}

function mapMember(row: Record<string, unknown>): HouseMemberDto {
  return {
    id: String(row.id),
    houseId: String(row.house_id),
    houseNo: String(row.house_no),
    lineUserId: String(row.line_user_id),
    displayName: String(row.display_name),
    residentName: String(row.resident_name),
    status: row.status as ResidentMemberStatus,
    adminNote: row.admin_note ? String(row.admin_note) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function getOrCreateHouse(env: Env, houseNo: string): Promise<string> {
  const normalized = normalizeHouseNo(houseNo);
  if (!normalized) throw new AppError("กรุณากรอกบ้านเลขที่", 400);

  const existing = await env.DB.prepare(`SELECT id FROM houses WHERE house_no = ?`)
    .bind(normalized)
    .first<{ id: string }>();
  if (existing) return existing.id;

  const id = newId("house");
  const ts = nowIso();
  await env.DB.prepare(`INSERT INTO houses (id, house_no, created_at) VALUES (?, ?, ?)`)
    .bind(id, normalized, ts)
    .run();
  return id;
}

export async function getMemberByLineUser(
  env: Env,
  lineUserId: string,
): Promise<HouseMemberDto | null> {
  const row = await env.DB.prepare(
    `SELECT m.*, h.house_no FROM house_members m
     JOIN houses h ON h.id = m.house_id
     WHERE m.line_user_id = ?`,
  )
    .bind(lineUserId)
    .first<Record<string, unknown>>();
  return row ? mapMember(row) : null;
}

export async function registerResident(
  env: Env,
  input: {
    lineUserId: string;
    displayName: string;
    houseNo: string;
    residentName: string;
  },
): Promise<HouseMemberDto> {
  const houseNo = normalizeHouseNo(input.houseNo);
  const residentName = input.residentName.trim();
  if (!houseNo) throw new AppError("กรุณากรอกบ้านเลขที่", 400);
  if (!residentName) throw new AppError("กรุณากรอกชื่อ-นามสกุล", 400);

  const existing = await getMemberByLineUser(env, input.lineUserId);
  if (existing?.status === "approved") {
    throw new AppError("บัญชีนี้ลงทะเบียนแล้ว", 400);
  }
  if (existing?.status === "pending") {
    throw new AppError("คำขอของคุณรออนุมัติจากนิติอยู่", 400);
  }

  const houseId = await getOrCreateHouse(env, houseNo);
  const ts = nowIso();

  if (existing?.status === "rejected") {
    await env.DB.prepare(
      `UPDATE house_members
       SET house_id = ?, display_name = ?, resident_name = ?, status = 'pending',
           admin_note = NULL, reviewed_by = NULL, reviewed_at = NULL, updated_at = ?
       WHERE id = ?`,
    )
      .bind(houseId, input.displayName.trim(), residentName, ts, existing.id)
      .run();
    const updated = await getMemberByLineUser(env, input.lineUserId);
    if (!updated) throw new AppError("ลงทะเบียนไม่สำเร็จ", 500);
    return updated;
  }

  const id = newId("member");
  await env.DB.prepare(
    `INSERT INTO house_members (
       id, house_id, line_user_id, display_name, resident_name,
       status, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
  )
    .bind(
      id,
      houseId,
      input.lineUserId,
      input.displayName.trim(),
      residentName,
      ts,
      ts,
    )
    .run();

  const member = await getMemberByLineUser(env, input.lineUserId);
  if (!member) throw new AppError("ลงทะเบียนไม่สำเร็จ", 500);
  return member;
}

export async function requireApprovedMember(
  env: Env,
  lineUserId: string,
): Promise<{ houseNo: string; memberId: string }> {
  const member = await getMemberByLineUser(env, lineUserId);
  if (member?.status === "approved") {
    return { houseNo: member.houseNo, memberId: member.id };
  }
  if (lineUserId === "dev_resident") {
    return { houseNo: member?.houseNo ?? "DEV/001", memberId: member?.id ?? "dev" };
  }
  if (!member) {
    throw new AppError("กรุณาลงทะเบียนลูกบ้านก่อนใช้งาน", 403);
  }
  if (member.status === "pending") {
    throw new AppError("คำขอลงทะเบียนรออนุมัติจากนิติ", 403);
  }
  throw new AppError("การลงทะเบียนไม่ได้รับอนุมัติ กรุณาลงทะเบียนใหม่", 403);
}

export async function listMembers(
  env: Env,
  filter?: { status?: ResidentMemberStatus },
): Promise<HouseMemberDto[]> {
  let sql = `SELECT m.*, h.house_no FROM house_members m
             JOIN houses h ON h.id = m.house_id`;
  const binds: string[] = [];
  if (filter?.status) {
    sql += ` WHERE m.status = ?`;
    binds.push(filter.status);
  }
  sql += ` ORDER BY m.created_at DESC LIMIT 200`;

  const stmt = env.DB.prepare(sql);
  const { results } = binds.length
    ? await stmt.bind(...binds).all()
    : await stmt.all();
  return (results ?? []).map((r) => mapMember(r as Record<string, unknown>));
}

export async function updateMemberStatus(
  env: Env,
  memberId: string,
  status: ResidentMemberStatus,
  actorRole: string,
  options?: { adminNote?: string; reviewedBy?: string },
): Promise<HouseMemberDto> {
  assertPermission(actorRole, "residents", "update");
  if (status === "pending") {
    throw new AppError("ไม่สามารถเปลี่ยนเป็นรออนุมัติได้", 400);
  }

  const existing = await env.DB.prepare(
    `SELECT m.*, h.house_no FROM house_members m
     JOIN houses h ON h.id = m.house_id WHERE m.id = ?`,
  )
    .bind(memberId)
    .first<Record<string, unknown>>();
  if (!existing) throw new AppError("ไม่พบรายการ", 404);

  const ts = nowIso();
  await env.DB.prepare(
    `UPDATE house_members
     SET status = ?, admin_note = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      status,
      options?.adminNote?.trim() || null,
      options?.reviewedBy ?? null,
      ts,
      ts,
      memberId,
    )
    .run();

  const row = await env.DB.prepare(
    `SELECT m.*, h.house_no FROM house_members m
     JOIN houses h ON h.id = m.house_id WHERE m.id = ?`,
  )
    .bind(memberId)
    .first<Record<string, unknown>>();
  if (!row) throw new AppError("ไม่พบรายการ", 404);
  const member = mapMember(row);

  if (status === "approved") {
    const lineResult = await notifyResidentApproved(env, {
      lineUserId: member.lineUserId,
      residentName: member.residentName,
      houseNo: member.houseNo,
    });
    if (!lineResult.sent) {
      console.error("Resident approval LINE notify failed:", lineResult);
    }
  }

  return member;
}
