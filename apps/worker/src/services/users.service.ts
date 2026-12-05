import {
  nowIso,
  type CmsRole,
  type UserDto,
} from "@vwg/shared";
import { AppError, newId, type Env } from "../lib/env";
import { hashPassword } from "../lib/password";

type UserRow = {
  id: string;
  name: string;
  username: string;
  password_hash: string;
  role: CmsRole;
  active: number;
};

function mapUser(row: Omit<UserRow, "password_hash">): UserDto {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    active: !!row.active,
  };
}

export async function listUsers(env: Env, viewerRole: string): Promise<UserDto[]> {
  const visibilityFilter = viewerRole === "super_admin" ? "" : "WHERE role <> 'super_admin'";
  const { results } = await env.DB.prepare(
    `SELECT id, name, username, role, active FROM users ${visibilityFilter} ORDER BY role ASC, name ASC`,
  ).all<Omit<UserRow, "password_hash">>();
  return (results ?? []).map(mapUser);
}

export async function getUserById(env: Env, id: string): Promise<UserDto | null> {
  const row = await env.DB.prepare(
    `SELECT id, name, username, role, active FROM users WHERE id = ?`,
  )
    .bind(id)
    .first<Omit<UserRow, "password_hash">>();
  return row ? mapUser(row) : null;
}

export async function createUser(
  env: Env,
  input: {
    name: string;
    username: string;
    password: string;
    role: CmsRole;
    actorRole: string;
  },
): Promise<UserDto> {
  if (input.actorRole !== "super_admin") {
    throw new AppError("เฉพาะ Super Admin เท่านั้น", 403);
  }
  const name = input.name.trim();
  const username = input.username.trim().toLowerCase();
  if (!name) throw new AppError("กรุณาระบุชื่อ");
  if (!username) throw new AppError("กรุณาระบุชื่อผู้ใช้");
  if (input.password.length < 4) {
    throw new AppError("รหัสผ่านอย่างน้อย 4 ตัวอักษร");
  }
  const existing = await env.DB.prepare(
    `SELECT id FROM users WHERE username = ?`,
  )
    .bind(username)
    .first();
  if (existing) throw new AppError("ชื่อผู้ใช้นี้ถูกใช้แล้ว");

  const id = newId("usr");
  const ts = nowIso();
  const passwordHash = await hashPassword(input.password);
  await env.DB.prepare(
    `INSERT INTO users (id, name, username, password_hash, role, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
  )
    .bind(id, name, username, passwordHash, input.role, ts, ts)
    .run();

  return { id, name, username, role: input.role, active: true };
}

export async function updateUser(
  env: Env,
  id: string,
  input: {
    name?: string;
    username?: string;
    role?: CmsRole;
    active?: boolean;
    actorId: string;
    actorRole: string;
  },
): Promise<UserDto> {
  if (input.actorRole !== "super_admin") {
    throw new AppError("เฉพาะ Super Admin เท่านั้น", 403);
  }
  const existing = await env.DB.prepare(
    `SELECT id, name, username, role, active FROM users WHERE id = ?`,
  )
    .bind(id)
    .first<Omit<UserRow, "password_hash">>();
  if (!existing) throw new AppError("ไม่พบผู้ใช้", 404);
  if (input.actorId === id && input.active === false) {
    throw new AppError("ไม่สามารถปิดการใช้งานตัวเองได้");
  }

  const name = input.name?.trim() ?? existing.name;
  if (!name) throw new AppError("กรุณาระบุชื่อ");
  const username = input.username?.trim().toLowerCase() ?? existing.username;
  if (!username) throw new AppError("กรุณาระบุชื่อผู้ใช้");
  if (username !== existing.username) {
    const usernameOwner = await env.DB.prepare(
      `SELECT id FROM users WHERE username = ? AND id <> ?`,
    )
      .bind(username, id)
      .first();
    if (usernameOwner) throw new AppError("ชื่อผู้ใช้นี้ถูกใช้แล้ว");
  }
  const role = input.role ?? existing.role;
  const active = input.active === undefined ? existing.active : input.active ? 1 : 0;
  const ts = nowIso();
  await env.DB.prepare(
    `UPDATE users SET name = ?, username = ?, role = ?, active = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(name, username, role, active, ts, id)
    .run();
  return {
    id,
    name,
    username,
    role,
    active: !!active,
  };
}

export async function resetUserPassword(
  env: Env,
  id: string,
  password: string,
  actorRole: string,
): Promise<void> {
  if (actorRole !== "super_admin") {
    throw new AppError("เฉพาะ Super Admin เท่านั้น", 403);
  }
  if (password.length < 4) throw new AppError("รหัสผ่านอย่างน้อย 4 ตัวอักษร");
  const passwordHash = await hashPassword(password);
  await env.DB.prepare(
    `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(passwordHash, nowIso(), id)
    .run();
}

export async function deleteUser(
  env: Env,
  id: string,
  actorId: string,
  actorRole: string,
): Promise<void> {
  if (actorRole !== "super_admin") {
    throw new AppError("เฉพาะ Super Admin เท่านั้น", 403);
  }
  if (actorId === id) {
    throw new AppError("ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้", 409);
  }

  const user = await env.DB.prepare(
    `SELECT id, role, active FROM users WHERE id = ?`,
  )
    .bind(id)
    .first<{ id: string; role: CmsRole; active: number }>();
  if (!user) throw new AppError("ไม่พบผู้ใช้", 404);

  if (user.role === "super_admin" && user.active) {
    const activeAdmins = await env.DB.prepare(
      `SELECT COUNT(*) AS count FROM users WHERE role = 'super_admin' AND active = 1`,
    ).first<{ count: number }>();
    if ((activeAdmins?.count ?? 0) <= 1) {
      throw new AppError("ไม่สามารถลบ Super Admin คนสุดท้ายที่ใช้งานอยู่ได้", 409);
    }
  }

  const [financeImport, financeDocument, residentReview] = await Promise.all([
    env.DB.prepare(
      `SELECT id FROM finance_snapshots WHERE imported_by = ? LIMIT 1`,
    )
      .bind(id)
      .first(),
    env.DB.prepare(
      `SELECT id FROM finance_documents WHERE uploaded_by = ? LIMIT 1`,
    )
      .bind(id)
      .first(),
    env.DB.prepare(
      `SELECT id FROM house_members WHERE reviewed_by = ? LIMIT 1`,
    )
      .bind(id)
      .first(),
  ]);
  if (financeImport || financeDocument || residentReview) {
    throw new AppError(
      "บัญชีนี้มีประวัติการเงินหรือการอนุมัติลูกบ้านอ้างถึง จึงลบไม่ได้ แต่ปิดการใช้งานบัญชีได้",
      409,
    );
  }

  try {
    await env.DB.prepare(`DELETE FROM users WHERE id = ?`).bind(id).run();
  } catch (error) {
    if (String(error).includes("FOREIGN KEY constraint failed")) {
      throw new AppError(
        "บัญชีนี้มีประวัติอ้างถึง จึงลบไม่ได้ แต่ปิดการใช้งานบัญชีได้",
        409,
      );
    }
    throw error;
  }
}
