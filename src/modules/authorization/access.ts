// Phase 1 gate: role keys -> areas. The attribute-based engine replaces this later.
import { can, Permission } from "@/modules/authorization/permissions";

export type Area = "admin" | "pos";

const AREA_PERMISSION: Record<Area, Permission> = {
  admin: "admin.access",
  pos: "pos.use",
};

export function canAccess(roleKeys: string[], area: Area) {
  return can(roleKeys, AREA_PERMISSION[area]);
}

// Where a person lands first. Null means nop known role, so no access at all.
export function homeAreaFor(roleKeys: string[]): Area | null {
  if (canAccess(roleKeys, "admin")) return "admin";
  if (canAccess(roleKeys, "pos")) return "pos";
  return null;
}
