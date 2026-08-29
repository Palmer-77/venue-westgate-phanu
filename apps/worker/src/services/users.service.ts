import {
  nowIso,
  requireSuperAdmin,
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

export async function listUsers(env: Env): Promise<UserDto[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, name, username, role, active FROM users ORDER BY role ASC, name ASC`,
  ).all<Omit<UserRow, "password_hash">>();
  return (results ?? []).map(mapUser);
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
  requireSuperAdmin(input.actorRole);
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
  const role = input.role ?? existing.role;
  const active = input.active === undefined ? existing.active : input.active ? 1 : 0;
  const ts = nowIso();
  await env.DB.prepare(
    `UPDATE users SET name = ?, role = ?, active = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(name, role, active, ts, id)
    .run();
  return {
    id,
    name,
    username: existing.username,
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
  requireSuperAdmin(actorRole);
  if (password.length < 4) throw new AppError("รหัสผ่านอย่างน้อย 4 ตัวอักษร");
  const passwordHash = await hashPassword(password);
  await env.DB.prepare(
    `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(passwordHash, nowIso(), id)
    .run();
}
