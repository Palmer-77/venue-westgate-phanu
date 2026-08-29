export type CmsRole =
  | "super_admin"
  | "committee"
  | "finance_officer"
  | "editor"
  | "maintenance";

export type ModuleKey =
  | "finance"
  | "payment"
  | "announcements"
  | "repairs"
  | "booking"
  | "contacts"
  | "residents"
  | "users";

export type PermissionAction =
  | "read"
  | "create"
  | "update"
  | "delete"
  | "publish";

export const CMS_ROLE_LABELS: Record<CmsRole, string> = {
  super_admin: "Super Admin",
  committee: "กรรมการ",
  finance_officer: "ฝ่ายการเงิน",
  editor: "ผู้แก้ไขข่าว",
  maintenance: "ฝ่ายซ่อมบำรุง",
};

const PERMISSIONS: Record<CmsRole, Partial<Record<ModuleKey, PermissionAction[]>>> = {
  super_admin: {
    finance: ["read", "create", "update", "delete", "publish"],
    payment: ["read", "create", "update", "delete"],
    announcements: ["read", "create", "update", "delete", "publish"],
    repairs: ["read", "create", "update", "delete"],
    booking: ["read", "create", "update", "delete"],
    contacts: ["read", "create", "update", "delete"],
    residents: ["read", "create", "update", "delete"],
    users: ["read", "create", "update", "delete"],
  },
  committee: {
    finance: ["read"],
    payment: ["read", "create", "update"],
    announcements: ["read", "create", "update", "publish"],
    repairs: ["read", "update"],
    booking: ["read", "create", "update", "delete"],
    contacts: ["read", "create", "update"],
    residents: ["read", "update"],
    users: ["read"],
  },
  finance_officer: {
    finance: ["read", "create", "update", "publish"],
    payment: ["read"],
    announcements: ["read"],
    repairs: ["read"],
    booking: ["read"],
    contacts: ["read"],
    residents: ["read"],
    users: [],
  },
  editor: {
    finance: ["read"],
    payment: ["read"],
    announcements: ["read", "create", "update", "publish"],
    repairs: ["read"],
    booking: ["read"],
    contacts: ["read", "create", "update"],
    residents: ["read"],
    users: [],
  },
  maintenance: {
    finance: ["read"],
    payment: ["read"],
    announcements: ["read"],
    repairs: ["read", "update"],
    booking: ["read", "update"],
    contacts: ["read"],
    residents: ["read"],
    users: [],
  },
};

export function can(
  role: CmsRole | string,
  module: ModuleKey,
  action: PermissionAction,
): boolean {
  const matrix = PERMISSIONS[role as CmsRole];
  if (!matrix) return false;
  const actions = matrix[module];
  return actions?.includes(action) ?? false;
}

export function requireSuperAdmin(role: string): void {
  if (role !== "super_admin") {
    throw new Error("FORBIDDEN");
  }
}

export function assertPermission(
  role: string,
  module: ModuleKey,
  action: PermissionAction,
): void {
  if (!can(role as CmsRole, module, action)) {
    throw new Error("FORBIDDEN");
  }
}
