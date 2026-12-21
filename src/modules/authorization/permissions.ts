// One capability per string. Add a line here whenever a module needs a new check.
export const PERMISSIONS = [
  "admin.access", // enter the back-office workspace
  "pos.use", // enter the till workspace
  "product.manage",
  "team.manage", // invite, change and disable staff
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL = PERMISSIONS;

// Built-in roles. Custom roles will later come from a database table and be merged in permissionsFor(
const ROLE_PERMISSIONS: Record<string, readonly Permission[]> = {
  OWNER: ALL,
  MANAGER: ALL,
  CASHIER: ["pos.use"],
};

export function permissionFor(roleKeys: string[]): Set<Permission> {
  const out = new Set<Permission>();
  for (const key of roleKeys)
    for (const p of ROLE_PERMISSIONS[key] ?? []) out.add(p);
  return out;
}

export function can(roleKeys: string[], permission: Permission) {
  return permissionFor(roleKeys).has(permission);
}
