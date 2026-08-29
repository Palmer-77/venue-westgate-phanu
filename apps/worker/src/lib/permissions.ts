import { assertPermission, type ModuleKey, type PermissionAction } from "@vwg/shared";
import { AppError } from "./env";

export function requirePermission(
  role: string,
  module: ModuleKey,
  action: PermissionAction,
): void {
  try {
    assertPermission(role, module, action);
  } catch {
    throw new AppError("ไม่มีสิทธิ์เข้าถึง", 403);
  }
}

export async function verifyLineIdToken(
  idToken: string,
  channelId: string,
): Promise<{ sub: string; name: string; picture?: string }> {
  const res = await fetch("https://api.line.me/oauth2/v2.1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ id_token: idToken, client_id: channelId }),
  });
  if (!res.ok) {
    throw new AppError("LINE token ไม่ถูกต้อง", 401);
  }
  const data = (await res.json()) as {
    sub?: string;
    name?: string;
    picture?: string;
  };
  if (!data.sub || !data.name) {
    throw new AppError("LINE token ไม่สมบูรณ์", 401);
  }
  return { sub: data.sub, name: data.name, picture: data.picture };
}
