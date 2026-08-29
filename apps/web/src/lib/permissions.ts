import { can, type CmsRole, type ModuleKey, type PermissionAction } from "@vwg/shared";

export function useCan(
  role: CmsRole | null | undefined,
  module: ModuleKey,
  action: PermissionAction,
): boolean {
  if (!role) return false;
  return can(role, module, action);
}
